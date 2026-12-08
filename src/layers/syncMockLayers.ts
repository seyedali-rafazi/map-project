import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  GeoJSONSource,
  Map as MapLibreMap,
} from 'maplibre-gl'
import type { FeatureCollection, Point } from 'geojson'
import type {
  AircraftEntity,
  AirportEntity,
  LayerCategory,
  MaritimeTowerEntity,
  ShipEntity,
} from '../types/entities'
import type { ThemeId } from '../style/mapStyle'
import type { LayerDisplaySettings } from '../store/settingsSlice'
import { ensureAircraftAtlasSprites } from './aircraft/aircraftSpriteLoader'
import { AIRPORT_ICON_ID, ensureAirportIcon } from './airport/airportIcons'
import {
  ensureShipIcons,
  resolveShipVisual,
} from './ship/shipIcons'
import {
  TOWER_ACTIVE_ICON_ID,
  TOWER_STANDBY_ICON_ID,
  ensureTowerIcons,
} from './maritime/towerIcons'
import {
  ensureLabelBadges,
  getLabelBadgeIconId,
  getLabelThemePalette,
} from './labelBadges'

export const INTERACTIVE_LAYER_IDS = [
  'ase-aircrafts-icon',
  'ase-aircrafts-label',
  'ase-airports-icon',
  'ase-airports-label',
  'ase-ships-icon',
  'ase-ships-label',
  'ase-maritimeTowers-icon',
  'ase-maritimeTowers-label',
] as const

const SOURCE_IDS = {
  aircrafts: 'ase-src-aircrafts',
  airports: 'ase-src-airports',
  ships: 'ase-src-ships',
  maritimeTowers: 'ase-src-maritimeTowers',
} as const

export interface SyncLayersInput {
  aircrafts: AircraftEntity[]
  airports: AirportEntity[]
  ships: ShipEntity[]
  maritimeTowers: MaritimeTowerEntity[]
  categoryEnabled: Record<LayerCategory, boolean>
  categoryLabels: Record<LayerCategory, boolean>
  layerSettings: Record<LayerCategory, LayerDisplaySettings>
  isItemVisible: (category: LayerCategory, id: string) => boolean
  theme: ThemeId
}

/**
 * Registered sprites are 128x128 with pixelRatio: 2 -> 64px base CSS size at icon-size 1.0.
 * Convert desired pixel size (e.g. 32px) to MapLibre zoom-interpolated icon-size expression.
 */
function buildIconSizeExpression(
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

/**
 * Ship icons scale by zoom AND vessel class (iconScale property: VLCC/ULCV bigger, fishing/tug smaller).
 */
function buildShipIconSizeExpression(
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

function formatAltitudeCompact(altitudeFt: number): string {
  if (altitudeFt >= 10000) {
    return `${(altitudeFt / 1000).toFixed(1).replace(/\.0$/, '')}k ft`
  }
  return `${altitudeFt.toLocaleString()} ft`
}

function toPointCollection<T extends { lat: number; lon: number }>(
  items: T[],
  extraProps?: (item: T) => Record<string, unknown>
): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: items.map((item) => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [item.lon, item.lat],
      },
      properties: {
        ...item,
        ...(extraProps ? extraProps(item) : {}),
      },
    })),
  }
}

function setGeoJsonSource(
  map: MapLibreMap,
  sourceId: string,
  data: FeatureCollection
) {
  const existing = map.getSource(sourceId) as GeoJSONSource | undefined
  if (existing && typeof existing.setData === 'function') {
    existing.setData(data)
  } else if (!existing) {
    map.addSource(sourceId, { type: 'geojson', data })
  }
}

export function getCategoryFromLayerId(layerId?: string): LayerCategory | null {
  if (!layerId) return null
  if (layerId.startsWith('ase-aircrafts')) return 'aircrafts'
  if (layerId.startsWith('ase-airports')) return 'airports'
  if (layerId.startsWith('ase-ships')) return 'ships'
  if (layerId.startsWith('ase-maritimeTowers')) return 'maritimeTowers'
  return null
}

function buildAirportTagField(secondaryColor: string): ExpressionSpecification {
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

function buildTowerTagField(secondaryColor: string): ExpressionSpecification {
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

function buildShipTagField(secondaryColor: string): ExpressionSpecification {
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

function buildAircraftTagField(secondaryColor: string): ExpressionSpecification {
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

const syncQueueMap = new WeakMap<MapLibreMap, Promise<void>>()

export function isMapStyleReady(map: MapLibreMap | null | undefined): boolean {
  if (!map) return false
  try {
    const style = map.getStyle()
    return Boolean(style && style.layers)
  } catch {
    return false
  }
}

export function syncEntitiesOnMap(
  map: MapLibreMap,
  input: SyncLayersInput
): Promise<void> {
  const prev = syncQueueMap.get(map) ?? Promise.resolve()
  const next = prev
    .catch(() => undefined)
    .then(() => runSyncEntitiesOnMap(map, input))
  syncQueueMap.set(map, next)
  return next
}

async function runSyncEntitiesOnMap(
  map: MapLibreMap,
  input: SyncLayersInput
): Promise<void> {
  if (!isMapStyleReady(map)) return

  const uniqueAircraftIcons = Array.from(
    new Set(input.aircrafts.map((a) => a.iconId).filter(Boolean))
  )

  await Promise.all([
    ensureAircraftAtlasSprites(map, uniqueAircraftIcons),
    ensureAirportIcon(map),
    ensureShipIcons(map),
    ensureTowerIcons(map),
    ensureLabelBadges(map, input.theme),
  ])

  try {
    if (!map.getStyle()) return
  } catch {
    return
  }

  const visibleAircrafts = input.categoryEnabled.aircrafts
    ? input.aircrafts.filter((a) => input.isItemVisible('aircrafts', a.id))
    : []
  const visibleAirports = input.categoryEnabled.airports
    ? input.airports.filter((a) => input.isItemVisible('airports', a.id))
    : []
  const visibleShips = input.categoryEnabled.ships
    ? input.ships.filter((s) => input.isItemVisible('ships', s.id))
    : []
  const visibleTowers = input.categoryEnabled.maritimeTowers
    ? input.maritimeTowers.filter((t) =>
        input.isItemVisible('maritimeTowers', t.id)
      )
    : []

  setGeoJsonSource(
    map,
    SOURCE_IDS.aircrafts,
    toPointCollection(visibleAircrafts, (a) => ({
      altBadge: formatAltitudeCompact(a.altitudeFt),
    }))
  )
  setGeoJsonSource(
    map,
    SOURCE_IDS.airports,
    toPointCollection(visibleAirports)
  )
  setGeoJsonSource(
    map,
    SOURCE_IDS.ships,
    toPointCollection(visibleShips, (s) => {
      const visual = resolveShipVisual(s)
      const speedBadge = visual.stationary
        ? s.status.toLowerCase().includes('moored')
          ? 'Moored'
          : 'Anchor'
        : `${s.speedKnots.toFixed(1)} kn`
      return {
        shipIconId: visual.shipIconId,
        shipCategory: visual.shipCategory,
        iconScale: visual.iconScale,
        speedBadge,
      }
    })
  )
  setGeoJsonSource(
    map,
    SOURCE_IDS.maritimeTowers,
    toPointCollection(visibleTowers)
  )

  const theme = input.theme
  const labelPalette = getLabelThemePalette(theme)

  // 1. Airports (clean minimal blue pin + sleek right-side pill tag)
  if (!map.getLayer('ase-airports-icon')) {
    map.addLayer({
      id: 'ase-airports-icon',
      type: 'symbol',
      source: SOURCE_IDS.airports,
      layout: {
        'icon-image': AIRPORT_ICON_ID,
        'icon-anchor': 'bottom',
        'icon-size': [
          'interpolate',
          ['linear'],
          ['zoom'],
          2,
          0.26,
          5,
          0.36,
          10,
          0.48,
        ],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    })
  }

  if (!map.getLayer('ase-airports-label')) {
    map.addLayer({
      id: 'ase-airports-label',
      type: 'symbol',
      source: SOURCE_IDS.airports,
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

  // 2. Maritime Watchtowers (compact badge + sleek right-side pill tag)
  if (!map.getLayer('ase-maritimeTowers-icon')) {
    map.addLayer({
      id: 'ase-maritimeTowers-icon',
      type: 'symbol',
      source: SOURCE_IDS.maritimeTowers,
      layout: {
        'icon-image': [
          'case',
          ['==', ['get', 'status'], 'Active'],
          TOWER_ACTIVE_ICON_ID,
          TOWER_STANDBY_ICON_ID,
        ],
        'icon-anchor': 'center',
        'icon-size': [
          'interpolate',
          ['linear'],
          ['zoom'],
          2,
          0.22,
          5,
          0.3,
          10,
          0.4,
        ],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    })
  }

  if (!map.getLayer('ase-maritimeTowers-label')) {
    map.addLayer({
      id: 'ase-maritimeTowers-label',
      type: 'symbol',
      source: SOURCE_IDS.maritimeTowers,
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

  // 3. Ships & Vessels (MarineTraffic-style sharp directional darts & stationary dots + vessel-colored pill tags)
  if (!map.getLayer('ase-ships-icon')) {
    map.addLayer({
      id: 'ase-ships-icon',
      type: 'symbol',
      source: SOURCE_IDS.ships,
      layout: {
        'icon-image': ['get', 'shipIconId'],
        'icon-size': buildShipIconSizeExpression(
          input.layerSettings.ships?.iconSize ?? 22
        ),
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
      source: SOURCE_IDS.ships,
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

  // 4. Aircrafts (per-type silhouette sprites + sleek gold-accented pill tag)
  if (!map.getLayer('ase-aircrafts-icon')) {
    map.addLayer({
      id: 'ase-aircrafts-icon',
      type: 'symbol',
      source: SOURCE_IDS.aircrafts,
      layout: {
        'icon-image': ['concat', 'ac-', ['get', 'iconId']],
        'icon-size': [
          'interpolate',
          ['linear'],
          ['zoom'],
          2,
          0.34,
          5,
          0.46,
          10,
          0.62,
        ],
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
      source: SOURCE_IDS.aircrafts,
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

  // Apply visibility, dynamic icon size from Redux, & theme-aware tag styles
  const setVisibility = (layerId: string, visible: boolean) => {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none')
    }
  }

  const categories: LayerCategory[] = [
    'aircrafts',
    'airports',
    'ships',
    'maritimeTowers',
  ]
  for (const cat of categories) {
    const enabled = input.categoryEnabled[cat]
    const settings = input.layerSettings[cat]
    const showLabels =
      enabled && (settings?.showLabels ?? input.categoryLabels[cat])
    const iconLayer = `ase-${cat}-icon`
    const labelLayer = `ase-${cat}-label`

    setVisibility(iconLayer, enabled)
    setVisibility(labelLayer, showLabels)

    if (map.getLayer(iconLayer) && settings?.iconSize) {
      map.setLayoutProperty(
        iconLayer,
        'icon-size',
        cat === 'ships'
          ? buildShipIconSizeExpression(settings.iconSize)
          : buildIconSizeExpression(settings.iconSize)
      )
    }

    if (map.getLayer(labelLayer)) {
      map.setPaintProperty(labelLayer, 'text-color', labelPalette.primaryText)
      if (cat === 'aircrafts') {
        map.setLayoutProperty(
          labelLayer,
          'icon-image',
          getLabelBadgeIconId(theme, 'aircraft')
        )
        map.setLayoutProperty(
          labelLayer,
          'text-field',
          buildAircraftTagField(labelPalette.secondaryText)
        )
      } else if (cat === 'airports') {
        map.setLayoutProperty(
          labelLayer,
          'icon-image',
          getLabelBadgeIconId(theme, 'airport')
        )
        map.setLayoutProperty(
          labelLayer,
          'text-field',
          buildAirportTagField(labelPalette.secondaryText)
        )
      } else if (cat === 'ships') {
        map.setLayoutProperty(labelLayer, 'icon-image', [
          'concat',
          `ase-tag-${theme}-ship-`,
          ['get', 'shipCategory'],
        ])
        map.setLayoutProperty(
          labelLayer,
          'text-field',
          buildShipTagField(labelPalette.secondaryText)
        )
      } else if (cat === 'maritimeTowers') {
        map.setLayoutProperty(labelLayer, 'icon-image', [
          'case',
          ['==', ['get', 'status'], 'Active'],
          getLabelBadgeIconId(theme, 'tower-active'),
          getLabelBadgeIconId(theme, 'tower-standby'),
        ])
        map.setLayoutProperty(
          labelLayer,
          'text-field',
          buildTowerTagField(labelPalette.secondaryText)
        )
      }
    }
  }
}
