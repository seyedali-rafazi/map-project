import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useAllMapEntities, type CategoryQueryStatus } from '../api'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { toggleLayerLabels as toggleLayerLabelsAction } from '../store/settingsSlice'
import type {
  AircraftEntity,
  AirportEntity,
  FocusRequest,
  LayerCategory,
  MapEntity,
  MaritimeTowerEntity,
  SelectedEntity,
  ShipEntity,
} from '../types/entities'

type ItemVisibilityMap = Record<LayerCategory, Record<string, boolean>>

interface MapLayersContextValue {
  activeCategory: LayerCategory
  setActiveCategory: (category: LayerCategory) => void
  categoryEnabled: Record<LayerCategory, boolean>
  toggleCategory: (category: LayerCategory) => void
  categoryLabels: Record<LayerCategory, boolean>
  toggleCategoryLabels: (category: LayerCategory) => void
  itemVisibility: ItemVisibilityMap
  toggleItemVisibility: (category: LayerCategory, id: string) => void
  isItemVisible: (category: LayerCategory, id: string) => boolean
  setCategoryItemsVisibility: (category: LayerCategory, visible: boolean) => void
  searchQuery: Record<LayerCategory, string>
  setSearchQuery: (category: LayerCategory, query: string) => void
  selectedEntity: SelectedEntity | null
  selectEntity: (category: LayerCategory, id: string | null) => void
  focusRequest: FocusRequest | null
  focusEntity: (category: LayerCategory, id: string) => void
  getEntityData: (category: LayerCategory, id: string) => MapEntity | null
  getSelectedEntityData: () => MapEntity | null
  aircrafts: AircraftEntity[]
  airports: AirportEntity[]
  ships: ShipEntity[]
  maritimeTowers: MaritimeTowerEntity[]
  categoryStatus: Record<LayerCategory, CategoryQueryStatus>
  isLoadingEntities: boolean
  isFetchingEntities: boolean
  entitiesError: Error | null
  refetchEntities: (category?: LayerCategory) => Promise<void>
}

const MapLayersContext = createContext<MapLayersContextValue | null>(null)

export function MapLayersProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch()
  const reduxLayersSettings = useAppSelector((state) => state.settings.layers)

  const {
    aircrafts,
    airports,
    ships,
    maritimeTowers,
    categoryStatus,
    isLoading: isLoadingEntities,
    isFetching: isFetchingEntities,
    error: entitiesError,
    refetchEntities,
  } = useAllMapEntities()

  // O(1) lookup maps matching asemanha-main's MapLayersContext pattern
  const aircraftsById = useMemo(
    () => new Map(aircrafts.map((a) => [a.id, a])),
    [aircrafts]
  )
  const airportsById = useMemo(
    () => new Map(airports.map((a) => [a.id, a])),
    [airports]
  )
  const shipsById = useMemo(
    () => new Map(ships.map((s) => [s.id, s])),
    [ships]
  )
  const towersById = useMemo(
    () => new Map(maritimeTowers.map((t) => [t.id, t])),
    [maritimeTowers]
  )

  const [activeCategory, setActiveCategory] =
    useState<LayerCategory>('aircrafts')

  const [categoryEnabled, setCategoryEnabled] = useState<
    Record<LayerCategory, boolean>
  >({
    aircrafts: true,
    airports: true,
    ships: true,
    maritimeTowers: true,
  })

  const categoryLabels = useMemo<Record<LayerCategory, boolean>>(
    () => ({
      aircrafts: reduxLayersSettings.aircrafts.showLabels,
      airports: reduxLayersSettings.airports.showLabels,
      ships: reduxLayersSettings.ships.showLabels,
      maritimeTowers: reduxLayersSettings.maritimeTowers.showLabels,
    }),
    [reduxLayersSettings]
  )

  const [categoryDefaultVisible, setCategoryDefaultVisible] = useState<
    Record<LayerCategory, boolean>
  >({
    aircrafts: true,
    airports: true,
    ships: true,
    maritimeTowers: true,
  })

  const [itemVisibility, setItemVisibility] = useState<ItemVisibilityMap>({
    aircrafts: {},
    airports: {},
    ships: {},
    maritimeTowers: {},
  })

  const [searchQuery, setSearchQueryState] = useState<
    Record<LayerCategory, string>
  >({
    aircrafts: '',
    airports: '',
    ships: '',
    maritimeTowers: '',
  })

  const [selectedEntity, setSelectedEntity] = useState<SelectedEntity | null>(
    null
  )
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null)
  const focusNonceRef = useRef(0)

  const toggleCategory = useCallback((category: LayerCategory) => {
    setCategoryEnabled((prev) => ({
      ...prev,
      [category]: !prev[category],
    }))
  }, [])

  const toggleCategoryLabels = useCallback(
    (category: LayerCategory) => {
      dispatch(toggleLayerLabelsAction(category))
    },
    [dispatch]
  )

  const toggleItemVisibility = useCallback(
    (category: LayerCategory, id: string) => {
      setItemVisibility((prev) => {
        const current =
          prev[category]?.[id] ?? categoryDefaultVisible[category]
        return {
          ...prev,
          [category]: {
            ...prev[category],
            [id]: !current,
          },
        }
      })
    },
    [categoryDefaultVisible]
  )

  const isItemVisible = useCallback(
    (category: LayerCategory, id: string) => {
      if (!categoryEnabled[category]) return false
      const override = itemVisibility[category]?.[id]
      return override !== undefined
        ? override
        : categoryDefaultVisible[category]
    },
    [categoryEnabled, itemVisibility, categoryDefaultVisible]
  )

  const setCategoryItemsVisibility = useCallback(
    (category: LayerCategory, visible: boolean) => {
      setCategoryDefaultVisible((prev) => ({
        ...prev,
        [category]: visible,
      }))
      setItemVisibility((prev) => ({
        ...prev,
        [category]: {},
      }))
    },
    []
  )

  const setSearchQuery = useCallback(
    (category: LayerCategory, query: string) => {
      setSearchQueryState((prev) => ({ ...prev, [category]: query }))
    },
    []
  )

  const getEntityData = useCallback(
    (category: LayerCategory, id: string): MapEntity | null => {
      switch (category) {
        case 'aircrafts':
          return aircraftsById.get(id) ?? null
        case 'airports':
          return airportsById.get(id) ?? null
        case 'ships':
          return shipsById.get(id) ?? null
        case 'maritimeTowers':
          return towersById.get(id) ?? null
      }
    },
    [aircraftsById, airportsById, shipsById, towersById]
  )

  const selectEntity = useCallback(
    (category: LayerCategory, id: string | null) => {
      setSelectedEntity(id ? { category, id } : null)
      if (id) {
        setActiveCategory(category)
      }
    },
    []
  )

  const focusEntity = useCallback((category: LayerCategory, id: string) => {
    setCategoryEnabled((prev) => ({ ...prev, [category]: true }))
    setItemVisibility((prev) => ({
      ...prev,
      [category]: { ...prev[category], [id]: true },
    }))
    setSelectedEntity({ category, id })
    setActiveCategory(category)
    focusNonceRef.current += 1
    setFocusRequest({ category, id, nonce: focusNonceRef.current })
  }, [])

  const getSelectedEntityData = useCallback((): MapEntity | null => {
    if (!selectedEntity) return null
    return getEntityData(selectedEntity.category, selectedEntity.id)
  }, [selectedEntity, getEntityData])

  const value = useMemo<MapLayersContextValue>(
    () => ({
      activeCategory,
      setActiveCategory,
      categoryEnabled,
      toggleCategory,
      categoryLabels,
      toggleCategoryLabels,
      itemVisibility,
      toggleItemVisibility,
      isItemVisible,
      setCategoryItemsVisibility,
      searchQuery,
      setSearchQuery,
      selectedEntity,
      selectEntity,
      focusRequest,
      focusEntity,
      getEntityData,
      getSelectedEntityData,
      aircrafts,
      airports,
      ships,
      maritimeTowers,
      categoryStatus,
      isLoadingEntities,
      isFetchingEntities,
      entitiesError,
      refetchEntities,
    }),
    [
      activeCategory,
      categoryEnabled,
      toggleCategory,
      categoryLabels,
      toggleCategoryLabels,
      itemVisibility,
      toggleItemVisibility,
      isItemVisible,
      setCategoryItemsVisibility,
      searchQuery,
      setSearchQuery,
      selectedEntity,
      selectEntity,
      focusRequest,
      focusEntity,
      getEntityData,
      getSelectedEntityData,
      aircrafts,
      airports,
      ships,
      maritimeTowers,
      categoryStatus,
      isLoadingEntities,
      isFetchingEntities,
      entitiesError,
      refetchEntities,
    ]
  )

  return (
    <MapLayersContext.Provider value={value}>
      {children}
    </MapLayersContext.Provider>
  )
}

export function useMapLayers(): MapLayersContextValue {
  const context = useContext(MapLayersContext)
  if (!context) {
    throw new Error('useMapLayers must be used within a MapLayersProvider')
  }
  return context
}
