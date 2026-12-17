export { LayersPanel } from './components/LayersPanel'
export { MapItemPopup } from './components/MapItemPopup'
export { useEntityLookup } from './hooks/useEntityLookup'
export {
  useAircraftsQuery,
  useAirportsQuery,
  useShipsQuery,
  useMaritimeTowersQuery,
  useEntityDetailQuery,
  useAllMapEntities,
  type CategoryQueryStatus,
} from './api/entities.queries'
export {
  normalizeAircraftEntity,
  fetchEntitiesByCategory,
  fetchEntityById,
} from './api/entities.api'
export { entityQueryKeys, type EntityListParams } from './api/entities.keys'
export {
  setActiveCategory,
  toggleCategory,
  toggleItemVisibility,
  setCategoryItemsVisibility,
  setEntitySearchQuery,
  selectEntity,
  clearSelectedEntity,
  focusEntity,
  setViewportBbox,
} from './store/entitiesUiSlice'
export {
  selectActiveCategory,
  selectCategoryEnabled,
  selectItemVisibility,
  selectSelectedEntity,
  selectFocusRequest,
  selectViewportBbox,
  selectActiveCategoryCount,
  selectIsEntityVisibleFn,
} from './store/entitiesUiSelectors'
