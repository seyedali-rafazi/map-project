import type {
  LayerDisplaySettings,
  MapProjectionMode,
  OsmLayersState,
  ThemeId,
} from '../../../map/core/mapTypes'
import type { LayerCategory } from '../../../shared/types/entities'

export type {
  LayerDisplaySettings,
  MapProjectionMode,
  OsmLayersState,
  ThemeId,
}

export interface SettingsState {
  mapTheme: ThemeId
  mapBrightness: number
  showDayNightLine: boolean
  mapProjection: MapProjectionMode
  osmLayers: OsmLayersState
  layers: Record<LayerCategory, LayerDisplaySettings>
}
