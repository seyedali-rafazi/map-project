import type { ReactNode } from 'react'
import type { StyleSpecification } from 'maplibre-gl'
import type { TFunction } from 'i18next'
import i18n from '../../i18n'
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
  uiTheme?: ThemeId
  supportsOsmLayers?: boolean
  style: StyleSpecification | string
}

export function buildBasemapLayers(
  serverUrl: string,
  projection: MapProjectionMode,
  t: TFunction = i18n.t.bind(i18n)
): BasemapLayerOption[] {
  return [
    {
      id: 'osm',
      name: t('basemaps.osm.name'),
      description: t('basemaps.osm.description'),
      previewBg:
        'linear-gradient(135deg, #a5bfdd 0%, #f2efe9 60%, #cdebb0 100%)',
      style: createMapStyle({ themeKey: 'osm', serverUrl, projection }),
    },
    {
      id: 'dark',
      name: t('basemaps.dark.name'),
      description: t('basemaps.dark.description'),
      previewBg:
        'linear-gradient(135deg, #080c14 0%, #141d2e 70%, #38bdf8 100%)',
      style: createMapStyle({ themeKey: 'dark', serverUrl, projection }),
    },
    {
      id: 'blueprint',
      name: t('basemaps.blueprint.name'),
      description: t('basemaps.blueprint.description'),
      previewBg:
        'linear-gradient(135deg, #04101e 0%, #09213d 70%, #00f2fe 100%)',
      style: createMapStyle({ themeKey: 'blueprint', serverUrl, projection }),
    },
  ]
}

export function buildBasemapOverlays(
  serverUrl: string,
  t: TFunction = i18n.t.bind(i18n)
): MapOverlayDefinition[] {
  return [
    ...createMapServerWeatherOverlays(serverUrl, t),
    {
      id: 'postgis-countries',
      name: t('overlays.postgisCountries.name'),
      description: t('overlays.postgisCountries.description'),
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
