import type { ThemeId } from '../core/mapTypes'

export type LocalizedText =
  | string
  | {
      en?: string
      fa?: string
      [lang: string]: string | undefined
    }

export type SingleSourceWeatherPresetId =
  | 'weather_current'
  | 'weather_clouds'
  | 'weather_icing'
  | 'weather_turbulence'

export type WeatherOverlayPresetId =
  | SingleSourceWeatherPresetId
  | 'weather_wind'

export interface RemoteTileSourceSpec {
  tiles: string[]
  sourceLayer?: string
  minzoom?: number
  maxzoom?: number
}

export interface RemoteOverlayLegendItem {
  color: string
  label: LocalizedText
}

export interface RemoteBasemapBase {
  id: string
  name: LocalizedText
  description?: LocalizedText
  previewBg?: string
  thumbnail?: string
  default?: boolean
  enabled?: boolean
  /** Controls UI/label contrast theme when this basemap is active. Defaults to 'osm'. */
  uiTheme?: ThemeId
  /** Whether the OSM vector sub-layer toggle tab applies to this basemap. */
  supportsOsmLayers?: boolean
}

export interface RemoteRasterBasemapDescriptor extends RemoteBasemapBase {
  kind: 'raster'
  tiles: string[]
  tileSize?: number
  minzoom?: number
  maxzoom?: number
  attribution?: string
}

export interface RemoteStyleBasemapDescriptor extends RemoteBasemapBase {
  kind: 'style'
  styleUrl: string
}

export interface RemoteVectorBasemapDescriptor extends RemoteBasemapBase {
  kind: 'vector'
  tiles: string[]
  layers: Array<Record<string, unknown> & { id: string; type: string }>
  glyphs?: string
  sprite?: string
  minzoom?: number
  maxzoom?: number
}

export interface RemoteBuiltinVectorBasemapDescriptor extends RemoteBasemapBase {
  kind: 'builtin-vector'
  themeKey: ThemeId
  /** Explicit tile sources provided by the API (frontend never guesses tile paths). */
  sources: {
    world: RemoteTileSourceSpec
    countries: RemoteTileSourceSpec
  }
  glyphs: string
  sprite: string
}

export type RemoteBasemapDescriptor =
  | RemoteRasterBasemapDescriptor
  | RemoteStyleBasemapDescriptor
  | RemoteVectorBasemapDescriptor
  | RemoteBuiltinVectorBasemapDescriptor

export interface RemoteOverlayBase {
  id: string
  name: LocalizedText
  description?: LocalizedText
  opacity?: number
  default?: boolean
  enabled?: boolean
  legend?: RemoteOverlayLegendItem[]
}

export interface RemoteRasterOverlayDescriptor extends RemoteOverlayBase {
  kind: 'raster'
  tiles: string[]
  tileSize?: number
  minzoom?: number
  maxzoom?: number
}

export interface RemoteVectorOverlayDescriptor extends RemoteOverlayBase {
  kind: 'vector'
  tiles: string[]
  sourceLayer?: string
  layers?: Array<Record<string, unknown> & { id: string; type: string }>
  minzoom?: number
  maxzoom?: number
  /** Fallback fill/line color when `layers` is omitted and `sourceLayer` is provided. */
  color?: string
}

export interface RemoteStyleOverlayDescriptor extends RemoteOverlayBase {
  kind: 'style'
  styleUrl: string
}

export interface RemoteSingleWeatherOverlayDescriptor extends RemoteOverlayBase {
  kind: 'weather-preset'
  preset: SingleSourceWeatherPresetId
  /** Explicit vector tile URLs returned by the API. */
  tiles: string[]
  sourceLayer?: string
  minzoom?: number
  maxzoom?: number
}

export interface RemoteWindWeatherOverlayDescriptor extends RemoteOverlayBase {
  kind: 'weather-preset'
  preset: 'weather_wind'
  /**
   * Explicit dual tile sources for wind:
   * - `bands`: speed polygon bands (`level`: 1..5)
   * - `vectors`: point vectors (`speed_kt`, `bearing_deg`, `u_kt`, `v_kt`) for arrows + particle animation
   * Either source may be omitted if unavailable on the backend.
   */
  sources: {
    bands?: RemoteTileSourceSpec
    vectors?: RemoteTileSourceSpec
  }
}

export type RemoteWeatherPresetOverlayDescriptor =
  | RemoteSingleWeatherOverlayDescriptor
  | RemoteWindWeatherOverlayDescriptor

export type RemoteOverlayDescriptor =
  | RemoteRasterOverlayDescriptor
  | RemoteVectorOverlayDescriptor
  | RemoteStyleOverlayDescriptor
  | RemoteWeatherPresetOverlayDescriptor

/**
 * Contract returned by GET /api/v1/map/catalog.
 * Every tile/style URL is explicitly provided by the backend;
 * the frontend never hardcodes or guesses tile paths.
 */
export interface MapCatalogResponse {
  /** Optional base URL used only when a tile/style URL in this payload is relative (e.g. "/tiles/..."). */
  tileServerUrl?: string
  /** Optional default basemap ID. Falls back to `default: true` or the first basemap. */
  defaultBasemapId?: string
  basemaps: RemoteBasemapDescriptor[]
  overlays: RemoteOverlayDescriptor[]
}
