import type { AppLanguage } from '../../../i18n'
import type {
  LayerDisplaySettings,
  MapProjectionMode,
  OsmLayersState,
  ThemeId,
} from '../../../map/core/mapTypes'
import type { CoordinateFormat } from '../../../map/utils/coordinateFormats'
import type { LayerCategory } from '../../../shared/types/entities'

export type {
  AppLanguage,
  CoordinateFormat,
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
  coordinateFormat: CoordinateFormat
  showScaleBar: boolean
  showGraticule: boolean
  enableClustering: boolean
  viewportLoading: boolean
  osmLayers: OsmLayersState
  layers: Record<LayerCategory, LayerDisplaySettings>
}
