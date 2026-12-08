import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { LayerCategory } from '../types/entities'
import type { ThemeId } from '../style/mapStyle'

export type MapProjectionMode = 'mercator' | 'globe'

export interface LayerDisplaySettings {
  iconSize: number
  showLabels: boolean
}

export interface SettingsState {
  mapTheme: ThemeId
  mapBrightness: number
  showDayNightLine: boolean
  mapProjection: MapProjectionMode
  layers: Record<LayerCategory, LayerDisplaySettings>
}

const initialState: SettingsState = {
  mapTheme: 'osm',
  mapBrightness: 100,
  showDayNightLine: false,
  mapProjection: 'mercator',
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
    setMapTheme(state, action: PayloadAction<ThemeId>) {
      state.mapTheme = action.payload
    },
    setMapBrightness(state, action: PayloadAction<number>) {
      state.mapBrightness = Math.max(15, Math.min(100, Math.round(action.payload)))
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
  setMapTheme,
  setMapBrightness,
  setShowDayNightLine,
  toggleDayNightLine,
  setMapProjection,
  toggleMapProjection,
  setLayerIconSize,
  setLayerLabels,
  toggleLayerLabels,
} = settingsSlice.actions

export default settingsSlice.reducer
