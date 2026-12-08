import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useMapLayers } from './MapLayersContext'
import {
  buildFormQueryPayload,
  executeMockAdvancedQuery,
} from '../query/mockQueryService'
import type { LayerCategory } from '../types/entities'
import type {
  AdvancedQueryPayload,
  AdvancedQueryResponse,
  DrawnShapeItem,
  QueryTarget,
  SpatialOperator,
  SpatialShapeType,
} from '../query/queryTypes'

export interface RangeValue {
  min: string
  max: string
}

interface QueryFilterContextValue {
  // Filter Form State
  target: QueryTarget
  setTarget: (target: QueryTarget) => void
  keyword: string
  setKeyword: (keyword: string) => void
  selectValues: Record<string, string>
  setSelectValue: (fieldKey: string, value: string) => void
  rangeValues: Record<string, RangeValue>
  setRangeValue: (fieldKey: string, part: 'min' | 'max', value: string) => void

  // Dedicated Filter Shape State (completely independent of MapTools annotations)
  filterShape: DrawnShapeItem | null
  setFilterShape: (shape: DrawnShapeItem | null) => void
  clearFilterShape: () => void
  shapeOperator: SpatialOperator
  setShapeOperator: (operator: SpatialOperator) => void
  filterDrawMode: SpatialShapeType | null
  setFilterDrawMode: (mode: SpatialShapeType | null) => void

  // Query Execution & Active Filter State
  queryPayload: AdvancedQueryPayload
  isExecuting: boolean
  activeResult: AdvancedQueryResponse | null
  isFilterActive: boolean
  activeRuleCount: number
  runQuery: () => Promise<void>
  clearFilter: () => void
  resetAll: () => void
  isEntityMatchingFilter: (category: LayerCategory, id: string) => boolean
  isCategoryAllowedByFilter: (category: LayerCategory) => boolean
}

const QueryFilterContext = createContext<QueryFilterContextValue | null>(null)

export function QueryFilterProvider({ children }: { children: ReactNode }) {
  const { aircrafts, airports, ships, maritimeTowers } = useMapLayers()

  const datasets = useMemo(
    () => ({ aircrafts, airports, ships, maritimeTowers }),
    [aircrafts, airports, ships, maritimeTowers]
  )

  const [target, setTargetState] = useState<QueryTarget>('all')
  const [keyword, setKeyword] = useState('')
  const [selectValues, setSelectValues] = useState<Record<string, string>>({})
  const [rangeValues, setRangeValues] = useState<Record<string, RangeValue>>({})

  const [filterShape, setFilterShape] = useState<DrawnShapeItem | null>(null)
  const [shapeOperator, setShapeOperator] =
    useState<SpatialOperator>('within')
  const [filterDrawMode, setFilterDrawMode] =
    useState<SpatialShapeType | null>(null)

  const [isExecuting, setIsExecuting] = useState(false)
  const [activeResult, setActiveResult] =
    useState<AdvancedQueryResponse | null>(null)

  const shapesById = useMemo(() => {
    const map = new Map<string, DrawnShapeItem>()
    if (filterShape) {
      map.set(filterShape.id, filterShape)
    }
    return map
  }, [filterShape])

  const setTarget = useCallback((nextTarget: QueryTarget) => {
    setTargetState(nextTarget)
    setSelectValues({})
    setRangeValues({})
  }, [])

  const setSelectValue = useCallback((fieldKey: string, value: string) => {
    setSelectValues((prev) => ({ ...prev, [fieldKey]: value }))
  }, [])

  const setRangeValue = useCallback(
    (fieldKey: string, part: 'min' | 'max', value: string) => {
      setRangeValues((prev) => ({
        ...prev,
        [fieldKey]: {
          min: prev[fieldKey]?.min ?? '',
          max: prev[fieldKey]?.max ?? '',
          [part]: value,
        },
      }))
    },
    []
  )

  const clearFilterShape = useCallback(() => {
    setFilterShape(null)
    setFilterDrawMode(null)
  }, [])

  const queryPayload = useMemo(
    () =>
      buildFormQueryPayload({
        target,
        keyword,
        selectValues,
        rangeValues,
        selectedShapeId: filterShape?.id ?? '',
        shapeOperator,
        shapesById,
      }),
    [
      target,
      keyword,
      selectValues,
      rangeValues,
      filterShape,
      shapeOperator,
      shapesById,
    ]
  )

  const runQuery = useCallback(async () => {
    setIsExecuting(true)
    try {
      const response = await executeMockAdvancedQuery(
        queryPayload,
        datasets,
        shapesById
      )
      setActiveResult(response)
    } finally {
      setIsExecuting(false)
    }
  }, [queryPayload, datasets, shapesById])

  const clearFilter = useCallback(() => {
    setActiveResult(null)
  }, [])

  const resetAll = useCallback(() => {
    setTargetState('all')
    setKeyword('')
    setSelectValues({})
    setRangeValues({})
    setFilterShape(null)
    setShapeOperator('within')
    setFilterDrawMode(null)
    setActiveResult(null)
  }, [])

  const isFilterActive = activeResult !== null

  const activeRuleCount = useMemo(() => {
    let count = queryPayload.conditions.length + queryPayload.spatial.length
    if (queryPayload.keyword) count += 1
    if (queryPayload.target !== 'all') count += 1
    return count
  }, [queryPayload])

  const matchedIdSets = useMemo(() => {
    if (!activeResult) return null
    return {
      aircrafts: new Set(activeResult.matchedIds.aircrafts),
      airports: new Set(activeResult.matchedIds.airports),
      ships: new Set(activeResult.matchedIds.ships),
      maritimeTowers: new Set(activeResult.matchedIds.maritimeTowers),
    }
  }, [activeResult])

  const isCategoryAllowedByFilter = useCallback(
    (category: LayerCategory): boolean => {
      if (!activeResult) return true
      if (activeResult.query.target === 'all') return true
      return activeResult.query.target === category
    },
    [activeResult]
  )

  const isEntityMatchingFilter = useCallback(
    (category: LayerCategory, id: string): boolean => {
      if (!activeResult || !matchedIdSets) return true
      const queriedTarget = activeResult.query.target
      if (queriedTarget === 'all' || queriedTarget === category) {
        return matchedIdSets[category].has(id)
      }
      return false
    },
    [activeResult, matchedIdSets]
  )

  const value = useMemo<QueryFilterContextValue>(
    () => ({
      target,
      setTarget,
      keyword,
      setKeyword,
      selectValues,
      setSelectValue,
      rangeValues,
      setRangeValue,
      filterShape,
      setFilterShape,
      clearFilterShape,
      shapeOperator,
      setShapeOperator,
      filterDrawMode,
      setFilterDrawMode,
      queryPayload,
      isExecuting,
      activeResult,
      isFilterActive,
      activeRuleCount,
      runQuery,
      clearFilter,
      resetAll,
      isEntityMatchingFilter,
      isCategoryAllowedByFilter,
    }),
    [
      target,
      setTarget,
      keyword,
      selectValues,
      setSelectValue,
      rangeValues,
      setRangeValue,
      filterShape,
      clearFilterShape,
      shapeOperator,
      filterDrawMode,
      queryPayload,
      isExecuting,
      activeResult,
      isFilterActive,
      activeRuleCount,
      runQuery,
      clearFilter,
      resetAll,
      isEntityMatchingFilter,
      isCategoryAllowedByFilter,
    ]
  )

  return (
    <QueryFilterContext.Provider value={value}>
      {children}
    </QueryFilterContext.Provider>
  )
}

export function useQueryFilter(): QueryFilterContextValue {
  const ctx = useContext(QueryFilterContext)
  if (!ctx) {
    throw new Error('useQueryFilter must be used within a QueryFilterProvider')
  }
  return ctx
}
