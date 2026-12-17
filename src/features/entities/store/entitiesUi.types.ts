import type {
  FocusRequest,
  LayerCategory,
  SelectedEntity,
} from '../../../shared/types/entities'

export type ItemVisibilityMap = Record<LayerCategory, Record<string, boolean>>

export type BboxTuple = [number, number, number, number]

export interface EntitiesUiState {
  activeCategory: LayerCategory
  categoryEnabled: Record<LayerCategory, boolean>
  categoryDefaultVisible: Record<LayerCategory, boolean>
  itemVisibility: ItemVisibilityMap
  searchQuery: Record<LayerCategory, string>
  selectedEntity: SelectedEntity | null
  focusRequest: FocusRequest | null
  focusNonce: number
  viewportBbox: BboxTuple | null
}
