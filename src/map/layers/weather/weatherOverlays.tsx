import type { ReactNode } from 'react'
import type { LayerSpecification, Map as MapLibreMap, SourceSpecification } from 'maplibre-gl'
import { Activity, Cloud, CloudRain, Snowflake, Wind } from 'lucide-react'
import {
  WIND_ARROW_JET,
  WIND_ARROW_LIGHT,
  WIND_ARROW_MOD,
  WIND_ARROW_STRONG,
  ensureWindArrowSprites,
} from './windArrowSprites'
import {
  mountWindAnimation,
  type OverlayRuntimeController,
} from './windAnimationController'

export interface OverlayLegendItem {
  color: string
  label: string
}

export interface MapOverlayDefinition {
  id: string
  name: string
  description?: string
  opacity?: number
  default?: boolean
  icon?: ReactNode
  legend?: OverlayLegendItem[]
  prepare?: (map: MapLibreMap) => Promise<void> | void
  mountEffect?: (
    map: MapLibreMap,
    initialOpacity: number
  ) => OverlayRuntimeController
  source?: SourceSpecification
  layers?: Array<Record<string, unknown> & { id: string; type: string }>
  style?:
    | string
    | {
        sources?: Record<string, SourceSpecification>
        layers?: Array<LayerSpecification | (Record<string, unknown> & { id: string; type: string; source?: string })>
      }
}

function WeatherIconBadge({
  bg,
  color,
  children,
}: {
  bg: string
  color: string
  children: ReactNode
}) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 26,
        height: 26,
        borderRadius: 7,
        background: bg,
        color,
        flexShrink: 0,
      }}
    >
      {children}
    </span>
  )
}

/**
 * Pure Map-Server weather overlay definitions served as MVT vector tiles from Martin (PostGIS).
 */
export function createMapServerWeatherOverlays(
  serverUrl: string
): MapOverlayDefinition[] {
  return [
    {
      id: 'weather-current',
      name: 'Current weather',
      description: 'Map server precipitation radar contours (PostGIS / Martin)',
      opacity: 0.85,
      icon: (
        <WeatherIconBadge bg="rgba(34, 197, 94, 0.16)" color="#22c55e">
          <CloudRain size={15} />
        </WeatherIconBadge>
      ),
      legend: [
        { color: '#38bdf8', label: 'Drizzle' },
        { color: '#22c55e', label: 'Light' },
        { color: '#facc15', label: 'Mod' },
        { color: '#f97316', label: 'Heavy' },
        { color: '#ef4444', label: 'Storm' },
      ],
      style: {
        sources: {
          radar: {
            type: 'vector',
            tiles: [`${serverUrl}/weather_current/{z}/{x}/{y}`],
            minzoom: 0,
            maxzoom: 12,
          },
        },
        layers: [
          {
            id: 'radar-fill',
            type: 'fill',
            source: 'radar',
            'source-layer': 'weather_current',
            layout: { 'fill-sort-key': ['get', 'level'] },
            paint: {
              'fill-color': [
                'match',
                ['get', 'level'],
                1, 'rgba(56, 189, 248, 0.38)',
                2, 'rgba(34, 197, 94, 0.56)',
                3, 'rgba(250, 204, 21, 0.72)',
                4, 'rgba(249, 115, 22, 0.84)',
                5, 'rgba(239, 68, 68, 0.92)',
                'rgba(56, 189, 248, 0.35)',
              ],
              'fill-opacity': 0.88,
              'fill-antialias': true,
            },
          },
        ],
      },
    },
    {
      id: 'weather-cloud',
      name: 'Cloud',
      description: 'Map server satellite cloud cover decks (PostGIS / Martin)',
      opacity: 0.85,
      icon: (
        <WeatherIconBadge bg="rgba(226, 232, 240, 0.18)" color="#cbd5e1">
          <Cloud size={15} />
        </WeatherIconBadge>
      ),
      legend: [
        { color: 'rgba(226, 238, 250, 0.45)', label: 'Cirrus' },
        { color: 'rgba(241, 245, 249, 0.78)', label: 'Broken' },
        { color: '#ffffff', label: 'Overcast' },
      ],
      style: {
        sources: {
          clouds: {
            type: 'vector',
            tiles: [`${serverUrl}/weather_clouds/{z}/{x}/{y}`],
            minzoom: 0,
            maxzoom: 12,
          },
        },
        layers: [
          {
            id: 'clouds-fill',
            type: 'fill',
            source: 'clouds',
            'source-layer': 'weather_clouds',
            layout: { 'fill-sort-key': ['get', 'level'] },
            paint: {
              'fill-color': [
                'match',
                ['get', 'level'],
                1, 'rgba(226, 238, 250, 0.28)',
                2, 'rgba(238, 244, 252, 0.46)',
                3, 'rgba(248, 250, 253, 0.66)',
                4, 'rgba(255, 255, 255, 0.82)',
                'rgba(226, 238, 250, 0.28)',
              ],
              'fill-opacity': 0.88,
              'fill-antialias': true,
            },
          },
        ],
      },
    },
    {
      id: 'weather-winds',
      name: 'Winds',
      description: 'Map server wind vectors & Windy-style animated arrows',
      opacity: 0.85,
      icon: (
        <WeatherIconBadge bg="rgba(16, 185, 129, 0.16)" color="#10b981">
          <Wind size={15} />
        </WeatherIconBadge>
      ),
      legend: [
        { color: '#38bdf8', label: '20 kt' },
        { color: '#10b981', label: '40 kt' },
        { color: '#f59e0b', label: '65 kt' },
        { color: '#ef4444', label: '85 kt' },
        { color: '#a855f7', label: '105+ kt' },
      ],
      prepare: async (map: MapLibreMap) => {
        await ensureWindArrowSprites(map)
      },
      mountEffect: (map, initialOpacity) =>
        mountWindAnimation(
          map,
          'mlt-ovl-weather-winds-vectors',
          'weather_winds',
          initialOpacity
        ),
      style: {
        sources: {
          bands: {
            type: 'vector',
            tiles: [`${serverUrl}/weather_wind_bands/{z}/{x}/{y}`],
            minzoom: 0,
            maxzoom: 12,
          },
          vectors: {
            type: 'vector',
            tiles: [`${serverUrl}/weather_winds/{z}/{x}/{y}`],
            minzoom: 0,
            maxzoom: 10,
          },
        },
        layers: [
          {
            id: 'wind-bands-fill',
            type: 'fill',
            source: 'bands',
            'source-layer': 'weather_wind_bands',
            layout: { 'fill-sort-key': ['get', 'level'] },
            paint: {
              'fill-color': [
                'match',
                ['get', 'level'],
                1, 'rgba(56, 189, 248, 0.22)',
                2, 'rgba(16, 185, 129, 0.30)',
                3, 'rgba(245, 158, 11, 0.38)',
                4, 'rgba(239, 68, 68, 0.44)',
                5, 'rgba(168, 85, 247, 0.50)',
                'rgba(56, 189, 248, 0.20)',
              ],
              'fill-opacity': 0.85,
              'fill-antialias': true,
            },
          },
          {
            id: 'wind-arrows',
            type: 'symbol',
            source: 'vectors',
            'source-layer': 'weather_winds',
            filter: ['>=', ['get', 'speed_kt'], 8],
            layout: {
              'icon-image': [
                'step',
                ['get', 'speed_kt'],
                WIND_ARROW_LIGHT,
                35, WIND_ARROW_MOD,
                65, WIND_ARROW_STRONG,
                90, WIND_ARROW_JET,
              ],
              'icon-rotate': ['get', 'bearing_deg'],
              'icon-rotation-alignment': 'map',
              'icon-size': ['interpolate', ['linear'], ['zoom'], 1, 0.24, 4, 0.34, 8, 0.44],
              'icon-allow-overlap': false,
              'icon-padding': 26,
            },
            paint: { 'icon-opacity': 0.85 },
          },
        ],
      },
    },
    {
      id: 'weather-icing',
      name: 'Hi-res icing',
      description: 'Map server aviation icing severity contours (PostGIS / Martin)',
      opacity: 0.82,
      icon: (
        <WeatherIconBadge bg="rgba(56, 189, 248, 0.16)" color="#38bdf8">
          <Snowflake size={15} />
        </WeatherIconBadge>
      ),
      legend: [
        { color: '#38bdf8', label: 'Light' },
        { color: '#2563eb', label: 'Moderate' },
        { color: '#6d28d9', label: 'Severe' },
      ],
      style: {
        sources: {
          icing: {
            type: 'vector',
            tiles: [`${serverUrl}/weather_icing/{z}/{x}/{y}`],
            minzoom: 0,
            maxzoom: 12,
          },
        },
        layers: [
          {
            id: 'icing-fill',
            type: 'fill',
            source: 'icing',
            'source-layer': 'weather_icing',
            layout: { 'fill-sort-key': ['get', 'level'] },
            paint: {
              'fill-color': [
                'match',
                ['get', 'level'],
                1, 'rgba(56, 189, 248, 0.42)',
                2, 'rgba(37, 99, 235, 0.62)',
                3, 'rgba(109, 40, 217, 0.78)',
                'rgba(56, 189, 248, 0.42)',
              ],
              'fill-opacity': 0.85,
              'fill-antialias': true,
            },
          },
          {
            id: 'icing-outline',
            type: 'line',
            source: 'icing',
            'source-layer': 'weather_icing',
            paint: {
              'line-color': [
                'match',
                ['get', 'level'],
                1, 'rgba(14, 165, 233, 0.55)',
                2, 'rgba(29, 78, 216, 0.75)',
                3, 'rgba(91, 33, 182, 0.90)',
                'rgba(14, 165, 233, 0.55)',
              ],
              'line-width': 1.1,
              'line-opacity': 0.85,
            },
          },
        ],
      },
    },
    {
      id: 'weather-turbulence',
      name: 'Hi-res turbulence',
      description: 'Map server CAT & mountain-wave turbulence (PostGIS / Martin)',
      opacity: 0.82,
      icon: (
        <WeatherIconBadge bg="rgba(249, 115, 22, 0.16)" color="#f97316">
          <Activity size={15} />
        </WeatherIconBadge>
      ),
      legend: [
        { color: '#facc15', label: 'Light' },
        { color: '#f97316', label: 'Moderate' },
        { color: '#e11d48', label: 'Severe' },
      ],
      style: {
        sources: {
          turbulence: {
            type: 'vector',
            tiles: [`${serverUrl}/weather_turbulence/{z}/{x}/{y}`],
            minzoom: 0,
            maxzoom: 12,
          },
        },
        layers: [
          {
            id: 'turbulence-fill',
            type: 'fill',
            source: 'turbulence',
            'source-layer': 'weather_turbulence',
            layout: { 'fill-sort-key': ['get', 'level'] },
            paint: {
              'fill-color': [
                'match',
                ['get', 'level'],
                1, 'rgba(250, 204, 21, 0.44)',
                2, 'rgba(249, 115, 22, 0.64)',
                3, 'rgba(225, 29, 72, 0.80)',
                'rgba(250, 204, 21, 0.44)',
              ],
              'fill-opacity': 0.85,
              'fill-antialias': true,
            },
          },
          {
            id: 'turbulence-outline',
            type: 'line',
            source: 'turbulence',
            'source-layer': 'weather_turbulence',
            paint: {
              'line-color': [
                'match',
                ['get', 'level'],
                1, 'rgba(234, 179, 8, 0.62)',
                2, 'rgba(234, 88, 12, 0.80)',
                3, 'rgba(190, 18, 60, 0.92)',
                'rgba(234, 179, 8, 0.62)',
              ],
              'line-width': 1.1,
              'line-opacity': 0.85,
            },
          },
        ],
      },
    },
  ]
}
