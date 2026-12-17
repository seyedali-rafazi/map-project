import { useCallback, useMemo } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/store/hooks'
import type { LayerCategory } from '../../../shared/types/entities'
import { useAdvancedEntityQuery } from '../api/filter.queries'
import {
  selectActiveRuleCount,
  selectCommittedFilterQuery,
  selectFilterQueryPayload,
} from '../store/filterSelectors'
import {
  clearCommittedFilter,
  commitFilterQuery,
  resetAllFilters,
} from '../store/filterSlice'

/**
 * Composes Redux filter criteria with TanStack Query's server query result.
 */
export function useActiveFilter() {
  const dispatch = useAppDispatch()
  const queryPayload = useAppSelector(selectFilterQueryPayload)
  const committedQuery = useAppSelector(selectCommittedFilterQuery)
  const activeRuleCount = useAppSelector(selectActiveRuleCount)

  const queryResult = useAdvancedEntityQuery(committedQuery)
  const activeResult = committedQuery ? (queryResult.data ?? null) : null
  const isFilterActive = activeResult !== null
  const isExecuting = Boolean(committedQuery) && queryResult.isFetching
  const queryError = committedQuery ? (queryResult.error ?? null) : null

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

  const runQuery = useCallback(() => {
    dispatch(commitFilterQuery(queryPayload))
  }, [dispatch, queryPayload])

  const clearFilter = useCallback(() => {
    dispatch(clearCommittedFilter())
  }, [dispatch])

  const resetAll = useCallback(() => {
    dispatch(resetAllFilters())
  }, [dispatch])

  return {
    queryPayload,
    activeResult,
    isFilterActive,
    isExecuting,
    queryError,
    activeRuleCount,
    runQuery,
    clearFilter,
    resetAll,
    isCategoryAllowedByFilter,
    isEntityMatchingFilter,
  }
}
