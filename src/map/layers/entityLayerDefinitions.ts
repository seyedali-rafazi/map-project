import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  FilterSpecification,
  Map as MapLibreMap,
} from 'maplibre-gl'
import type { LayerCategory } from '../../shared/types/entities'
import type { ThemeId } from '../core/mapTypes'
import { AIRPORT_ICON_ID } from './airport/airportIcons'
import {
  getLabelBadgeIconId,
  type LabelThemePalette,
} from './labelBadges'
import {
  TOWER_ACTIVE_ICON_ID,
  TOWER_STANDBY_ICON_ID,
} from './maritime/towerIcons'

export const ENTITY_SOURCE_IDS: Record<LayerCategory, string> = {
  aircrafts: 'ase-src-aircrafts',
  airports: 'ase-src-airports',
  ships: 'ase-src-ships',
  maritimeTowers: 'ase-src-maritimeTowers',
} as const

export const CLUSTER_LAYER_IDS = [
  'ase-aircrafts-clusters',
  'ase-airports-clusters',
  'ase-ships-clusters',
  'ase-maritimeTowers-clusters',
] as const

export const CLUSTER_COUNT_LAYER_IDS = [
  'ase-aircrafts-cluster-count',
  'ase-airports-cluster-count',
  'ase-ships-cluster-count',
  'ase-maritimeTowers-cluster-count',
] as const

export const INTERACTIVE_ENTITY_LAYER_IDS = [
  'ase-aircrafts-icon',
  'ase-aircrafts-label',
  'ase-airports-icon',
  'ase-airports-label',
  'ase-ships-icon',
  'ase-ships-label',
  'ase-maritimeTowers-icon',
  'ase-maritimeTowers-label',
  ...CLUSTER_LAYER_IDS,
  ...CLUSTER_COUNT_LAYER_IDS,
] as const

export const CLUSTER_CONFIG: Record<
  LayerCategory,
  {
    maxZoom: number
    radius: number
    colors: [string, string, string]
  }
> = {
  aircrafts: {
    maxZoom: 6,
    radius: 48,
    colors: ['#f59e0b', '#ea580c', '#dc2626'],
  },
  airports: {
    maxZoom: 5,
    radius: 44,
    colors: ['#10b981', '#059669', '#047857'],
  },
  ships: {
    maxZoom: 6,
    radius: 46,
    colors: ['#38bdf8', '#0284c7', '#1d4ed8'],
  },
  maritimeTowers: {
    maxZoom: 5,
    radius: 44,
    colors: ['#a855f7', '#7c3aed', '#6d28d9'],
  },
}

const UNCLUSTERED_FILTER: FilterSpecification = ['!', ['has', 'point_count']]
const CLUSTERED_FILTER: FilterSpecification = ['has', 'point_count']

export function getClusterStrokeColor(theme: ThemeId): string {
  if (theme === 'osm') return 'rgba(255, 255, 255, 0.92)'
  if (theme === 'blueprint') return 'rgba(0, 242, 254, 0.85)'
  return 'rgba(15, 23, 42, 0.92)'
}

export function getEntityLayerIdsForCategory(category: LayerCategory): string[] {
  return [
    `ase-${category}-cluster-count`,
    `ase-${category}-clusters`,
    `ase-${category}-label`,
    `ase-${category}-icon`,
  ]
}

export function buildIconSizeExpression(
  iconSizePx: number
): DataDrivenPropertyValueSpecification<number> {
  const baseScale = Math.max(0.15, iconSizePx / 64)
  return [
    'interpolate',
    ['linear'],
    ['zoom'],
    2,
    Number((baseScale * 0.72).toFixed(3)),
    5,
    Number(baseScale.toFixed(3)),
    10,
    Number((baseScale * 1.32).toFixed(3)),
  ] as DataDrivenPropertyValueSpecification<number>
}

export function buildShipIconSizeExpression(
  iconSizePx: number
): DataDrivenPropertyValueSpecification<number> {
  const baseScale = Math.max(0.15, iconSizePx / 64)
  return [
    'interpolate',
    ['linear'],
    ['zoom'],
    2,
    [
      '*',
      Number((baseScale * 0.64).toFixed(3)),
      ['coalesce', ['get', 'iconScale'], 1],
    ],
    5,
    [
      '*',
      Number(baseScale.toFixed(3)),
      ['coalesce', ['get', 'iconScale'], 1],
    ],
    10,
    [
      '*',
      Number((baseScale * 1.42).toFixed(3)),
      ['coalesce', ['get', 'iconScale'], 1],
    ],
  ] as DataDrivenPropertyValueSpecification<number>
}

export function buildAirportTagField(
  secondaryColor: string
): ExpressionSpecification {
  return [
    'format',
    ['get', 'iata'],
    { 'text-font': ['literal', ['Arial Bold']] },
    '  ',
    {},
    ['get', 'city'],
    {
      'font-scale': 0.86,
      'text-font': ['literal', ['Arial Regular']],
      'text-color': secondaryColor,
    },
  ]
}

export function buildTowerTagField(
  secondaryColor: string
): ExpressionSpecification {
  return [
    'format',
    ['get', 'code'],
    { 'text-font': ['literal', ['Arial Bold']] },
    '  ',
    {},
    ['concat', ['to-string', ['get', 'radarRangeNm']], ' NM'],
    {
      'font-scale': 0.86,
      'text-font': ['literal', ['Arial Regular']],
      'text-color': secondaryColor,
    },
  ]
}

export function buildShipTagField(
  secondaryColor: string
): ExpressionSpecification {
  return [
    'format',
    ['get', 'name'],
    { 'text-font': ['literal', ['Arial Bold']] },
    '  ',
    {},
    ['get', 'speedBadge'],
    {
      'font-scale': 0.86,
      'text-font': ['literal', ['Arial Regular']],
      'text-color': secondaryColor,
    },
  ]
}

export function buildAircraftTagField(
  secondaryColor: string
): ExpressionSpecification {
  return [
    'format',
    ['get', 'callsign'],
    { 'text-font': ['literal', ['Arial Bold']] },
    '  ',
    {},
    ['get', 'altBadge'],
    {
      'font-scale': 0.86,
      'text-font': ['literal', ['Arial Regular']],
      'text-color': secondaryColor,
    },
  ]
}

function ensureClusterLayersForCategory(
  map: MapLibreMap,
  category: LayerCategory,
  theme: ThemeId
): void {
  const clusterLayerId = `ase-${category}-clusters`
  const countLayerId = `ase-${category}-cluster-count`
  const sourceId = ENTITY_SOURCE_IDS[category]
  const [cSmall, cMed, cLarge] = CLUSTER_CONFIG[category].colors
  const strokeColor = getClusterStrokeColor(theme)

  if (!map.getLayer(clusterLayerId)) {
    map.addLayer({
      id: clusterLayerId,
      type: 'circle',
      source: sourceId,
      filter: CLUSTERED_FILTER,
      paint: {
        'circle-color': [
          'step',
          ['get', 'point_count'],
          cSmall,
          10,
          cMed,
          50,
          cLarge,
        ],
        'circle-radius': [
          'step',
          ['get', 'point_count'],
          14,
          10,
          17,
          50,
          21,
          200,
          25,
        ],
        'circle-stroke-width': 2.2,
        'circle-stroke-color': strokeColor,
        'circle-opacity': 0.92,
      },
    })
  } else {
    map.setPaintProperty(clusterLayerId, 'circle-stroke-color', strokeColor)
  }

  if (!map.getLayer(countLayerId)) {
    map.addLayer({
      id: countLayerId,
      type: 'symbol',
      source: sourceId,
      filter: CLUSTERED_FILTER,
      layout: {
        'text-field': ['get', 'point_count_abbreviated'],
        'text-font': ['Arial Bold'],
        'text-size': 11,
        'text-allow-overlap': true,
        'text-ignore-placement': true,
      },
      paint: {
        'text-color': '#ffffff',
        'text-halo-color': 'rgba(0, 0, 0, 0.35)',
        'text-halo-width': 0.8,
      },
    })
  }
}

export function ensureEntityMapLayers(
  map: MapLibreMap,
  theme: ThemeId,
  labelPalette: LabelThemePalette,
  shipIconSize: number
): void {
  // 1. Airports
  if (!map.getLayer('ase-airports-icon')) {
    map.addLayer({
      id: 'ase-airports-icon',
      type: 'symbol',
      source: ENTITY_SOURCE_IDS.airports,
      filter: UNCLUSTERED_FILTER,
      layout: {
        'icon-image': AIRPORT_ICON_ID,
        'icon-anchor': 'bottom',
        'icon-size': ['interpolate', ['linear'], ['zoom'], 2, 0.26, 5, 0.36, 10, 0.48],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    })
  }

  if (!map.getLayer('ase-airports-label')) {
    map.addLayer({
      id: 'ase-airports-label',
      type: 'symbol',
      source: ENTITY_SOURCE_IDS.airports,
      filter: UNCLUSTERED_FILTER,
      minzoom: 3.5,
      layout: {
        'icon-image': getLabelBadgeIconId(theme, 'airport'),
        'icon-text-fit': 'both',
        'icon-text-fit-padding': [1.5, 3, 1.5, 1.5],
        'icon-allow-overlap': false,
        'text-field': buildAirportTagField(labelPalette.secondaryText),
        'text-font': ['Arial Bold'],
        'text-size': 10,
        'text-offset': [2.15, -1.15],
        'text-anchor': 'left',
        'text-padding': 4,
        'text-allow-overlap': false,
        'text-optional': false,
      },
      paint: {
        'text-color': labelPalette.primaryText,
        'text-halo-width': 0,
      },
    })
  }
  ensureClusterLayersForCategory(map, 'airports', theme)

  // 2. Maritime Towers
  if (!map.getLayer('ase-maritimeTowers-icon')) {
    map.addLayer({
      id: 'ase-maritimeTowers-icon',
      type: 'symbol',
      source: ENTITY_SOURCE_IDS.maritimeTowers,
      filter: UNCLUSTERED_FILTER,
      layout: {
        'icon-image': [
          'case',
          ['==', ['get', 'status'], 'Active'],
          TOWER_ACTIVE_ICON_ID,
          TOWER_STANDBY_ICON_ID,
        ],
        'icon-anchor': 'center',
        'icon-size': ['interpolate', ['linear'], ['zoom'], 2, 0.22, 5, 0.3, 10, 0.4],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    })
  }

  if (!map.getLayer('ase-maritimeTowers-label')) {
    map.addLayer({
      id: 'ase-maritimeTowers-label',
      type: 'symbol',
      source: ENTITY_SOURCE_IDS.maritimeTowers,
      filter: UNCLUSTERED_FILTER,
      minzoom: 4.5,
      layout: {
        'icon-image': [
          'case',
          ['==', ['get', 'status'], 'Active'],
          getLabelBadgeIconId(theme, 'tower-active'),
          getLabelBadgeIconId(theme, 'tower-standby'),
        ],
        'icon-text-fit': 'both',
        'icon-text-fit-padding': [1.5, 3, 1.5, 1.5],
        'icon-allow-overlap': false,
        'text-field': buildTowerTagField(labelPalette.secondaryText),
        'text-font': ['Arial Bold'],
        'text-size': 9.5,
        'text-offset': [2.35, 0],
        'text-anchor': 'left',
        'text-padding': 4,
        'text-allow-overlap': false,
        'text-optional': false,
      },
      paint: {
        'text-color': labelPalette.primaryText,
        'text-halo-width': 0,
      },
    })
  }
  ensureClusterLayersForCategory(map, 'maritimeTowers', theme)

  // 3. Ships
  if (!map.getLayer('ase-ships-icon')) {
    map.addLayer({
      id: 'ase-ships-icon',
      type: 'symbol',
      source: ENTITY_SOURCE_IDS.ships,
      filter: UNCLUSTERED_FILTER,
      layout: {
        'icon-image': ['get', 'shipIconId'],
        'icon-size': buildShipIconSizeExpression(shipIconSize),
        'icon-rotate': ['coalesce', ['get', 'heading'], 0],
        'icon-rotation-alignment': 'map',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    })
  }

  if (!map.getLayer('ase-ships-label')) {
    map.addLayer({
      id: 'ase-ships-label',
      type: 'symbol',
      source: ENTITY_SOURCE_IDS.ships,
      filter: UNCLUSTERED_FILTER,
      minzoom: 4.5,
      layout: {
        'icon-image': ['concat', `ase-tag-${theme}-ship-`, ['get', 'shipCategory']],
        'icon-text-fit': 'both',
        'icon-text-fit-padding': [1.5, 3, 1.5, 1.5],
        'icon-allow-overlap': false,
        'text-field': buildShipTagField(labelPalette.secondaryText),
        'text-font': ['Arial Bold'],
        'text-size': 9.5,
        'text-offset': [2.35, 0],
        'text-anchor': 'left',
        'text-padding': 4,
        'text-allow-overlap': false,
        'text-optional': false,
      },
      paint: {
        'text-color': labelPalette.primaryText,
        'text-halo-width': 0,
      },
    })
  }
  ensureClusterLayersForCategory(map, 'ships', theme)

  // 4. Aircrafts
  if (!map.getLayer('ase-aircrafts-icon')) {
    map.addLayer({
      id: 'ase-aircrafts-icon',
      type: 'symbol',
      source: ENTITY_SOURCE_IDS.aircrafts,
      filter: UNCLUSTERED_FILTER,
      layout: {
        'icon-image': ['concat', 'ac-', ['get', 'iconId']],
        'icon-size': ['interpolate', ['linear'], ['zoom'], 2, 0.34, 5, 0.46, 10, 0.62],
        'icon-rotate': ['coalesce', ['get', 'heading'], 0],
        'icon-rotation-alignment': 'map',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    })
  }

  if (!map.getLayer('ase-aircrafts-label')) {
    map.addLayer({
      id: 'ase-aircrafts-label',
      type: 'symbol',
      source: ENTITY_SOURCE_IDS.aircrafts,
      filter: UNCLUSTERED_FILTER,
      minzoom: 3.5,
      layout: {
        'icon-image': getLabelBadgeIconId(theme, 'aircraft'),
        'icon-text-fit': 'both',
        'icon-text-fit-padding': [1.5, 3, 1.5, 1.5],
        'icon-allow-overlap': false,
        'text-field': buildAircraftTagField(labelPalette.secondaryText),
        'text-font': ['Arial Bold'],
        'text-size': 10,
        'text-offset': [2.75, 0],
        'text-anchor': 'left',
        'text-padding': 4,
        'text-allow-overlap': false,
        'text-optional': false,
      },
      paint: {
        'text-color': labelPalette.primaryText,
        'text-halo-width': 0,
      },
    })
  }
  ensureClusterLayersForCategory(map, 'aircrafts', theme)
}
