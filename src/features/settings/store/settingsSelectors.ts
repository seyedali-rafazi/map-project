import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '../../../app/store'
import type { LayerCategory } from '../../../shared/types/entities'

export const selectSettingsState = (state: RootState) => state.settings
export const selectLanguage = (state: RootState) => state.settings.language
export const selectMapTheme = (state: RootState) => state.settings.mapTheme
export const selectMapBrightness = (state: RootState) =>
  state.settings.mapBrightness
export const selectShowDayNightLine = (state: RootState) =>
  state.settings.showDayNightLine
export const selectMapProjection = (state: RootState) =>
  state.settings.mapProjection
export const selectIsGlobeMode = (state: RootState) =>
  state.settings.mapProjection === 'globe'
export const selectCoordinateFormat = (state: RootState) =>
  state.settings.coordinateFormat ?? 'DD'
export const selectShowScaleBar = (state: RootState) =>
  state.settings.showScaleBar ?? true
export const selectShowGraticule = (state: RootState) =>
  state.settings.showGraticule ?? false
export const selectEnableClustering = (state: RootState) =>
  state.settings.enableClustering ?? true
export const selectViewportLoading = (state: RootState) =>
  state.settings.viewportLoading ?? true
export const selectOsmLayers = (state: RootState) => state.settings.osmLayers
export const selectLayerDisplaySettings = (state: RootState) =>
  state.settings.layers

export const selectCategoryLabelsMap = createSelector(
  [selectLayerDisplaySettings],
  (layers): Record<LayerCategory, boolean> => ({
    aircrafts: layers.aircrafts.showLabels,
    airports: layers.airports.showLabels,
    ships: layers.ships.showLabels,
    maritimeTowers: layers.maritimeTowers.showLabels,
  })
)
