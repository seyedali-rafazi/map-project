import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { LayerCategory } from '../../../shared/types/entities'
import type { BboxTuple, EntitiesUiState } from './entitiesUi.types'

const initialState: EntitiesUiState = {
  activeCategory: 'aircrafts',
  categoryEnabled: {
    aircrafts: true,
    airports: true,
    ships: true,
    maritimeTowers: true,
  },
  categoryDefaultVisible: {
    aircrafts: true,
    airports: true,
    ships: true,
    maritimeTowers: true,
  },
  itemVisibility: {
    aircrafts: {},
    airports: {},
    ships: {},
    maritimeTowers: {},
  },
  searchQuery: {
    aircrafts: '',
    airports: '',
    ships: '',
    maritimeTowers: '',
  },
  selectedEntity: null,
  focusRequest: null,
  focusNonce: 0,
  viewportBbox: null,
}

const entitiesUiSlice = createSlice({
  name: 'entitiesUi',
  initialState,
  reducers: {
    setActiveCategory(state, action: PayloadAction<LayerCategory>) {
      state.activeCategory = action.payload
    },
    toggleCategory(state, action: PayloadAction<LayerCategory>) {
      const cat = action.payload
      state.categoryEnabled[cat] = !state.categoryEnabled[cat]
    },
    toggleItemVisibility(
      state,
      action: PayloadAction<{ category: LayerCategory; id: string }>
    ) {
      const { category, id } = action.payload
      const current =
        state.itemVisibility[category][id] ??
        state.categoryDefaultVisible[category]
      state.itemVisibility[category][id] = !current
    },
    setCategoryItemsVisibility(
      state,
      action: PayloadAction<{ category: LayerCategory; visible: boolean }>
    ) {
      const { category, visible } = action.payload
      state.categoryDefaultVisible[category] = visible
      state.itemVisibility[category] = {}
    },
    setEntitySearchQuery(
      state,
      action: PayloadAction<{ category: LayerCategory; query: string }>
    ) {
      const { category, query } = action.payload
      state.searchQuery[category] = query
    },
    selectEntity(
      state,
      action: PayloadAction<{ category: LayerCategory; id: string | null }>
    ) {
      const { category, id } = action.payload
      state.selectedEntity = id ? { category, id } : null
      if (id) {
        state.activeCategory = category
      }
    },
    clearSelectedEntity(state) {
      state.selectedEntity = null
    },
    focusEntity(
      state,
      action: PayloadAction<{ category: LayerCategory; id: string }>
    ) {
      const { category, id } = action.payload
      state.categoryEnabled[category] = true
      state.itemVisibility[category][id] = true
      state.selectedEntity = { category, id }
      state.activeCategory = category
      state.focusNonce += 1
      state.focusRequest = { category, id, nonce: state.focusNonce }
    },
    setViewportBbox(state, action: PayloadAction<BboxTuple | null>) {
      state.viewportBbox = action.payload
    },
  },
})

export const {
  setActiveCategory,
  toggleCategory,
  toggleItemVisibility,
  setCategoryItemsVisibility,
  setEntitySearchQuery,
  selectEntity,
  clearSelectedEntity,
  focusEntity,
  setViewportBbox,
} = entitiesUiSlice.actions

export default entitiesUiSlice.reducer
