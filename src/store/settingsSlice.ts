import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { LayerCategory } from '../types/entities'
import type { ThemeId } from '../style/mapStyle'

export interface LayerDisplaySettings {
  iconSize: number
  showLabels: boolean
}

export interface SettingsState {
  mapTheme: ThemeId
  layers: Record<LayerCategory, LayerDisplaySettings>
}

const initialState: SettingsState = {
  mapTheme: 'osm',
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
      showLabels: false,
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
  setLayerIconSize,
  setLayerLabels,
  toggleLayerLabels,
} = settingsSlice.actions

export default settingsSlice.reducer
