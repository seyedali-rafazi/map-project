import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { LayerCategory } from '../../../shared/types/entities'
import type {
  AppLanguage,
  MapProjectionMode,
  OsmLayersState,
  SettingsState,
  ThemeId,
} from './settings.types'

const initialState: SettingsState = {
  language: 'en',
  mapTheme: 'osm',
  mapBrightness: 100,
  showDayNightLine: false,
  mapProjection: 'mercator',
  osmLayers: {
    earth: true,
    water: true,
    landuse: true,
    roads: true,
    borders: true,
    labels: true,
  },
  layers: {
    aircrafts: {
      iconSize: 32,
      showLabels: true,
    },
    airports: {
      iconSize: 24,
      showLabels: true,
    },
    ships: {
      iconSize: 22,
      showLabels: true,
    },
    maritimeTowers: {
      iconSize: 22,
      showLabels: false,
    },
  },
}

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setLanguage(state, action: PayloadAction<AppLanguage>) {
      state.language = action.payload
    },
    toggleLanguage(state) {
      state.language = state.language === 'fa' ? 'en' : 'fa'
    },
    setMapTheme(state, action: PayloadAction<ThemeId>) {
      state.mapTheme = action.payload
    },
    setMapBrightness(state, action: PayloadAction<number>) {
      state.mapBrightness = Math.max(
        15,
        Math.min(100, Math.round(action.payload))
      )
    },
    setShowDayNightLine(state, action: PayloadAction<boolean>) {
      state.showDayNightLine = action.payload
    },
    toggleDayNightLine(state) {
      state.showDayNightLine = !state.showDayNightLine
    },
    setMapProjection(state, action: PayloadAction<MapProjectionMode>) {
      state.mapProjection = action.payload
    },
    toggleMapProjection(state) {
      state.mapProjection =
        state.mapProjection === 'globe' ? 'mercator' : 'globe'
    },
    setOsmLayers(state, action: PayloadAction<OsmLayersState>) {
      state.osmLayers = action.payload
    },
    setLayerIconSize(
      state,
      action: PayloadAction<{ category: LayerCategory; iconSize: number }>
    ) {
      const { category, iconSize } = action.payload
      state.layers[category].iconSize = iconSize
    },
    setLayerLabels(
      state,
      action: PayloadAction<{ category: LayerCategory; showLabels: boolean }>
    ) {
      const { category, showLabels } = action.payload
      state.layers[category].showLabels = showLabels
    },
    toggleLayerLabels(state, action: PayloadAction<LayerCategory>) {
      const category = action.payload
      state.layers[category].showLabels = !state.layers[category].showLabels
    },
  },
})

export const {
  setLanguage,
  toggleLanguage,
  setMapTheme,
  setMapBrightness,
  setShowDayNightLine,
  toggleDayNightLine,
  setMapProjection,
  toggleMapProjection,
  setOsmLayers,
  setLayerIconSize,
  setLayerLabels,
  toggleLayerLabels,
} = settingsSlice.actions

export default settingsSlice.reducer
