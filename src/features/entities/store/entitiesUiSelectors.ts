import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '../../../app/store'
import type { LayerCategory } from '../../../shared/types/entities'

export const selectEntitiesUiState = (state: RootState) => state.entitiesUi
export const selectActiveCategory = (state: RootState) =>
  state.entitiesUi.activeCategory
export const selectCategoryEnabled = (state: RootState) =>
  state.entitiesUi.categoryEnabled
export const selectCategoryDefaultVisible = (state: RootState) =>
  state.entitiesUi.categoryDefaultVisible
export const selectItemVisibility = (state: RootState) =>
  state.entitiesUi.itemVisibility
export const selectEntitySearchQueryMap = (state: RootState) =>
  state.entitiesUi.searchQuery
export const selectSelectedEntity = (state: RootState) =>
  state.entitiesUi.selectedEntity
export const selectFocusRequest = (state: RootState) =>
  state.entitiesUi.focusRequest
export const selectViewportBbox = (state: RootState) =>
  state.entitiesUi.viewportBbox

export const selectActiveCategoryCount = createSelector(
  [selectCategoryEnabled],
  (categoryEnabled) => Object.values(categoryEnabled).filter(Boolean).length
)

export const selectIsEntityVisibleFn = createSelector(
  [selectCategoryEnabled, selectCategoryDefaultVisible, selectItemVisibility],
  (categoryEnabled, categoryDefaultVisible, itemVisibility) =>
    (category: LayerCategory, id: string): boolean => {
      if (!categoryEnabled[category]) return false
      const override = itemVisibility[category]?.[id]
      return override !== undefined
        ? override
        : categoryDefaultVisible[category]
    }
)
