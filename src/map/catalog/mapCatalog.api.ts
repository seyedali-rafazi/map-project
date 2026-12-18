import {
  IS_MOCK_API,
  MARTIN_SERVER_URL,
  MOCK_LATENCY_MS,
} from '../../app/config/env'
import { httpClient } from '../../services/api/client'
import type { MapCatalogResponse } from './mapCatalog.types'

export const MAP_CATALOG_ENDPOINT = '/map/catalog'

export const MAP_CATALOG_STALE_TIME_MS = 5 * 60_000

function createAbortError(): Error {
  const err = new Error('The operation was aborted.')
  err.name = 'AbortError'
  return err
}

function delayWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError())
  }
  if (ms <= 0) {
    return Promise.resolve()
  }
  return new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      window.clearTimeout(timerId)
      reject(createAbortError())
    }
    const timerId = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * Default mock catalog used when VITE_DATA_SOURCE=mock.
 * Every tile/font/sprite URL is explicitly listed here — identical to the real backend contract.
 */
export function buildMockMapCatalog(
  tileServerUrl: string = MARTIN_SERVER_URL
): MapCatalogResponse {
  const sharedVectorSources = {
    world: {
      tiles: [`${tileServerUrl}/world/{z}/{x}/{y}`],
      minzoom: 0,
      maxzoom: 6,
    },
    countries: {
      tiles: [`${tileServerUrl}/countries/{z}/{x}/{y}`],
      minzoom: 0,
      maxzoom: 14,
    },
  }
  const sharedGlyphs = `${tileServerUrl}/font/{fontstack}/{range}`
  const sharedSprite = `${tileServerUrl}/sprite/sprites`

  return {
    tileServerUrl,
    defaultBasemapId: 'osm',
    basemaps: [
      {
        id: 'osm',
        kind: 'builtin-vector',
        themeKey: 'osm',
        uiTheme: 'osm',
        supportsOsmLayers: true,
        default: true,
        name: { en: 'OpenStreetMap', fa: 'نقشه استاندارد (OSM)' },
        description: {
          en: 'Classic vector basemap',
          fa: 'نقشه برداری کلاسیک آفلاین',
        },
        previewBg:
          'linear-gradient(135deg, #a5bfdd 0%, #f2efe9 60%, #cdebb0 100%)',
        sources: sharedVectorSources,
        glyphs: sharedGlyphs,
        sprite: sharedSprite,
      },
      {
        id: 'dark',
        kind: 'builtin-vector',
        themeKey: 'dark',
        uiTheme: 'dark',
        supportsOsmLayers: true,
        name: { en: 'Dark Mode', fa: 'حالت تیره' },
        description: {
          en: 'Low-light tactical vector map',
          fa: 'نقشه برداری تیره مخصوص پایش',
        },
        previewBg:
          'linear-gradient(135deg, #080c14 0%, #141d2e 70%, #38bdf8 100%)',
        sources: sharedVectorSources,
        glyphs: sharedGlyphs,
        sprite: sharedSprite,
      },
      {
        id: 'blueprint',
        kind: 'builtin-vector',
        themeKey: 'blueprint',
        uiTheme: 'blueprint',
        supportsOsmLayers: true,
        name: { en: 'Cyber Blueprint', fa: 'بلوپرینت' },
        description: {
          en: 'High-contrast blueprint grid',
          fa: 'نقشه مهندسی با کنتراست بالا',
        },
        previewBg:
          'linear-gradient(135deg, #04101e 0%, #09213d 70%, #00f2fe 100%)',
        sources: sharedVectorSources,
        glyphs: sharedGlyphs,
        sprite: sharedSprite,
      },
    ],
    overlays: [
      {
        id: 'weather-current',
        kind: 'weather-preset',
        preset: 'weather_current',
        name: { en: 'Precipitation Radar', fa: 'رادار بارش' },
        description: {
          en: 'Rain & storm intensity bands',
          fa: 'شدت بارندگی و طوفان',
        },
        opacity: 0.85,
        tiles: [`${tileServerUrl}/weather_current/{z}/{x}/{y}`],
        sourceLayer: 'weather_current',
        minzoom: 0,
        maxzoom: 12,
      },
      {
        id: 'weather-clouds',
        kind: 'weather-preset',
        preset: 'weather_clouds',
        name: { en: 'Cloud Cover', fa: 'پوشش ابر' },
        description: {
          en: 'Satellite cloud density',
          fa: 'تراکم پوشش ابر',
        },
        opacity: 0.75,
        tiles: [`${tileServerUrl}/weather_clouds/{z}/{x}/{y}`],
        sourceLayer: 'weather_clouds',
        minzoom: 0,
        maxzoom: 12,
      },
      {
        id: 'weather-wind',
        kind: 'weather-preset',
        preset: 'weather_wind',
        name: { en: 'Wind & Jet Stream', fa: 'باد و جریان جت' },
        description: {
          en: 'Animated wind particles & speed bands',
          fa: 'انیمیشن ذرات باد و سرعت جریان',
        },
        opacity: 0.85,
        sources: {
          bands: {
            tiles: [`${tileServerUrl}/weather_wind_bands/{z}/{x}/{y}`],
            sourceLayer: 'weather_wind_bands',
            minzoom: 0,
            maxzoom: 12,
          },
          vectors: {
            tiles: [`${tileServerUrl}/weather_winds/{z}/{x}/{y}`],
            sourceLayer: 'weather_winds',
            minzoom: 0,
            maxzoom: 10,
          },
        },
      },
      {
        id: 'weather-icing',
        kind: 'weather-preset',
        preset: 'weather_icing',
        name: { en: 'Icing Risk', fa: 'خطر یخ‌زدگی' },
        description: {
          en: 'Aviation icing zones',
          fa: 'مناطق مستعد یخ‌زدگی پروازی',
        },
        opacity: 0.75,
        tiles: [`${tileServerUrl}/weather_icing/{z}/{x}/{y}`],
        sourceLayer: 'weather_icing',
        minzoom: 0,
        maxzoom: 12,
      },
      {
        id: 'weather-turbulence',
        kind: 'weather-preset',
        preset: 'weather_turbulence',
        name: { en: 'Turbulence', fa: 'تلاطم هوایی' },
        description: {
          en: 'Clear-air turbulence bands',
          fa: 'مناطق تلاطم و ناپایداری هوایی',
        },
        opacity: 0.75,
        tiles: [`${tileServerUrl}/weather_turbulence/{z}/{x}/{y}`],
        sourceLayer: 'weather_turbulence',
        minzoom: 0,
        maxzoom: 12,
      },
      {
        id: 'postgis-countries',
        kind: 'vector',
        name: { en: 'Country Borders (PostGIS)', fa: 'مرز کشورها (PostGIS)' },
        description: {
          en: 'Vector polygon borders from tile server',
          fa: 'مرزهای برداری کشورها از سرور تایل',
        },
        opacity: 1,
        tiles: [`${tileServerUrl}/countries/{z}/{x}/{y}`],
        sourceLayer: 'countries',
        minzoom: 0,
        maxzoom: 14,
        layers: [
          {
            id: 'fill',
            type: 'fill',
            'source-layer': 'countries',
            paint: {
              'fill-color': '#38bdf8',
              'fill-opacity': 0.35,
            },
          },
          {
            id: 'outline',
            type: 'line',
            'source-layer': 'countries',
            paint: {
              'line-color': '#0284c7',
              'line-width': 1.4,
              'line-opacity': 0.85,
            },
          },
        ],
      },
    ],
  }
}

type RawCatalogApiPayload =
  | MapCatalogResponse
  | { data: MapCatalogResponse }

function normalizeCatalogPayload(
  payload: RawCatalogApiPayload
): MapCatalogResponse {
  const raw =
    payload && typeof payload === 'object' && 'data' in payload && payload.data
      ? payload.data
      : (payload as MapCatalogResponse)

  return {
    tileServerUrl: raw?.tileServerUrl,
    defaultBasemapId: raw?.defaultBasemapId,
    basemaps: Array.isArray(raw?.basemaps) ? raw.basemaps : [],
    overlays: Array.isArray(raw?.overlays) ? raw.overlays : [],
  }
}

export async function fetchMapCatalog(
  signal?: AbortSignal
): Promise<MapCatalogResponse> {
  if (IS_MOCK_API) {
    await delayWithSignal(MOCK_LATENCY_MS, signal)
    return buildMockMapCatalog(MARTIN_SERVER_URL)
  }

  const payload = await httpClient.get<RawCatalogApiPayload>(
    MAP_CATALOG_ENDPOINT,
    { signal }
  )
  return normalizeCatalogPayload(payload)
}
