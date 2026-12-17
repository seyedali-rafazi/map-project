import type { ReactNode } from 'react'
import type { StyleSpecification } from 'maplibre-gl'
import { createMapStyle } from '../core/mapStyle'
import type { MapProjectionMode, ThemeId } from '../core/mapTypes'
import {
  createMapServerWeatherOverlays,
  type MapOverlayDefinition,
} from '../layers/weather/weatherOverlays'

export interface BasemapLayerOption {
  id: ThemeId | string
  name: string
  description?: string
  previewBg?: string
  thumbnail?: string
  icon?: ReactNode
  default?: boolean
  style: StyleSpecification | string
}

export function buildBasemapLayers(
  serverUrl: string,
  projection: MapProjectionMode
): BasemapLayerOption[] {
  return [
    {
      id: 'osm',
      name: 'OSM Classic',
      description: 'Offline OpenStreetMap classic cartography',
      previewBg:
        'linear-gradient(135deg, #a5bfdd 0%, #f2efe9 60%, #cdebb0 100%)',
      style: createMapStyle({ themeKey: 'osm', serverUrl, projection }),
    },
    {
      id: 'dark',
      name: 'Modern Dark',
      description: 'High-contrast dark vector theme',
      previewBg:
        'linear-gradient(135deg, #080c14 0%, #141d2e 70%, #38bdf8 100%)',
      style: createMapStyle({ themeKey: 'dark', serverUrl, projection }),
    },
    {
      id: 'blueprint',
      name: 'Cyber Blueprint',
      description: 'Futuristic grid & neon vectors',
      previewBg:
        'linear-gradient(135deg, #04101e 0%, #09213d 70%, #00f2fe 100%)',
      style: createMapStyle({ themeKey: 'blueprint', serverUrl, projection }),
    },
  ]
}

export function buildBasemapOverlays(serverUrl: string): MapOverlayDefinition[] {
  return [
    ...createMapServerWeatherOverlays(serverUrl),
    {
      id: 'postgis-countries',
      name: 'PostGIS Country Polygons',
      description: 'Local PostgreSQL countries vector layer',
      opacity: 1,
      source: {
        type: 'vector',
        tiles: [`${serverUrl}/countries/{z}/{x}/{y}`],
        minzoom: 0,
        maxzoom: 14,
      },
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
  ]
}
