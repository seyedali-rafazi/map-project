import type { AppLanguage } from '../../../i18n'
import type {
  LayerDisplaySettings,
  MapProjectionMode,
  OsmLayersState,
  ThemeId,
} from '../../../map/core/mapTypes'
import type { LayerCategory } from '../../../shared/types/entities'

export type {
  AppLanguage,
  LayerDisplaySettings,
  MapProjectionMode,
  OsmLayersState,
  ThemeId,
}

export interface SettingsState {
  language: AppLanguage
  mapTheme: ThemeId
  mapBrightness: number
  showDayNightLine: boolean
  mapProjection: MapProjectionMode
  osmLayers: OsmLayersState
  layers: Record<LayerCategory, LayerDisplaySettings>
}
