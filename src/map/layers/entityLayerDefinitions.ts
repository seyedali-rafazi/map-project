import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  Map as MapLibreMap,
} from 'maplibre-gl'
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

export const ENTITY_SOURCE_IDS = {
  aircrafts: 'ase-src-aircrafts',
  airports: 'ase-src-airports',
  ships: 'ase-src-ships',
  maritimeTowers: 'ase-src-maritimeTowers',
} as const

export const INTERACTIVE_ENTITY_LAYER_IDS = [
  'ase-aircrafts-icon',
  'ase-aircrafts-label',
  'ase-airports-icon',
  'ase-airports-label',
  'ase-ships-icon',
  'ase-ships-label',
  'ase-maritimeTowers-icon',
  'ase-maritimeTowers-label',
] as const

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

  // 2. Maritime Towers
  if (!map.getLayer('ase-maritimeTowers-icon')) {
    map.addLayer({
      id: 'ase-maritimeTowers-icon',
      type: 'symbol',
      source: ENTITY_SOURCE_IDS.maritimeTowers,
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

  // 3. Ships
  if (!map.getLayer('ase-ships-icon')) {
    map.addLayer({
      id: 'ase-ships-icon',
      type: 'symbol',
      source: ENTITY_SOURCE_IDS.ships,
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

  // 4. Aircrafts
  if (!map.getLayer('ase-aircrafts-icon')) {
    map.addLayer({
      id: 'ase-aircrafts-icon',
      type: 'symbol',
      source: ENTITY_SOURCE_IDS.aircrafts,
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
}
