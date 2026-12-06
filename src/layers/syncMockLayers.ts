import type {
  DataDrivenPropertyValueSpecification,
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
import { ensureAircraftAtlasSprites } from './aircraft/aircraftSpriteLoader'
import { AIRPORT_ICON_ID, ensureAirportIcon } from './airport/airportIcons'
import { SHIP_ICON_ID, ensureShipIcon } from './ship/shipIcons'
import {
  TOWER_ACTIVE_ICON_ID,
  TOWER_STANDBY_ICON_ID,
  ensureTowerIcons,
} from './maritime/towerIcons'

export const INTERACTIVE_LAYER_IDS = [
  'ase-aircrafts-icon',
  'ase-airports-icon',
  'ase-ships-icon',
  'ase-maritimeTowers-icon',
] as const

const SOURCE_IDS = {
  aircrafts: 'ase-src-aircrafts',
  airports: 'ase-src-airports',
  ships: 'ase-src-ships',
  maritimeTowers: 'ase-src-maritimeTowers',
} as const

import type { LayerDisplaySettings } from '../store/settingsSlice'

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

function getLabelColors(theme: ThemeId) {
  if (theme === 'osm') {
    return { textColor: '#0f172a', haloColor: '#ffffff' }
  }
  return { textColor: '#f1f5f9', haloColor: '#0f172a' }
}

function toPointCollection<T extends { lat: number; lon: number }>(
  items: T[]
): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: items.map((item) => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [item.lon, item.lat],
      },
      properties: { ...item },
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
    ensureShipIcon(map),
    ensureTowerIcons(map),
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
    toPointCollection(visibleAircrafts)
  )
  setGeoJsonSource(
    map,
    SOURCE_IDS.airports,
    toPointCollection(visibleAirports)
  )
  setGeoJsonSource(map, SOURCE_IDS.ships, toPointCollection(visibleShips))
  setGeoJsonSource(
    map,
    SOURCE_IDS.maritimeTowers,
    toPointCollection(visibleTowers)
  )

  const labelColors = getLabelColors(input.theme)

  // 1. Airports (clean minimal asemanha-main blue pin)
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
        'text-field': ['get', 'iata'],
        'text-font': ['Arial Bold'],
        'text-size': 10.5,
        'text-offset': [0, 0.55],
        'text-anchor': 'top',
        'text-optional': true,
      },
      paint: {
        'text-color': labelColors.textColor,
        'text-halo-color': labelColors.haloColor,
        'text-halo-width': 1.8,
      },
    })
  }

  // 2. Maritime Watchtowers (minimal compact badge)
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
        'text-field': ['get', 'code'],
        'text-font': ['Arial Regular'],
        'text-size': 10,
        'text-offset': [0, 1.15],
        'text-anchor': 'top',
        'text-optional': true,
      },
      paint: {
        'text-color': labelColors.textColor,
        'text-halo-color': labelColors.haloColor,
        'text-halo-width': 1.6,
      },
    })
  }

  // 4. Ships & Vessels
  if (!map.getLayer('ase-ships-icon')) {
    map.addLayer({
      id: 'ase-ships-icon',
      type: 'symbol',
      source: SOURCE_IDS.ships,
      layout: {
        'icon-image': SHIP_ICON_ID,
        'icon-size': [
          'interpolate',
          ['linear'],
          ['zoom'],
          2,
          0.26,
          5,
          0.36,
          10,
          0.5,
        ],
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
      minzoom: 5,
      layout: {
        'text-field': ['get', 'name'],
        'text-font': ['Arial Regular'],
        'text-size': 9.5,
        'text-offset': [0, 1.4],
        'text-anchor': 'top',
        'text-optional': true,
      },
      paint: {
        'text-color': labelColors.textColor,
        'text-halo-color': labelColors.haloColor,
        'text-halo-width': 1.6,
      },
    })
  }

  // 5. Aircrafts (per-type silhouette sprites from asemanha-main aircraft-atlas.png)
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
        'text-field': [
          'concat',
          ['get', 'callsign'],
          ' · ',
          ['to-string', ['get', 'altitudeFt']],
          ' ft',
        ],
        'text-font': ['Arial Bold'],
        'text-size': 10,
        'text-offset': [0, -1.55],
        'text-anchor': 'bottom',
        'text-optional': true,
      },
      paint: {
        'text-color': labelColors.textColor,
        'text-halo-color': labelColors.haloColor,
        'text-halo-width': 1.8,
      },
    })
  }

  // Apply visibility, dynamic icon size from Redux, & theme label colors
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
    const showLabels = enabled && (settings?.showLabels ?? input.categoryLabels[cat])
    const iconLayer = `ase-${cat}-icon`
    const labelLayer = `ase-${cat}-label`

    setVisibility(iconLayer, enabled)
    setVisibility(labelLayer, showLabels)

    if (map.getLayer(iconLayer) && settings?.iconSize) {
      map.setLayoutProperty(
        iconLayer,
        'icon-size',
        buildIconSizeExpression(settings.iconSize)
      )
    }

    if (map.getLayer(labelLayer)) {
      map.setPaintProperty(labelLayer, 'text-color', labelColors.textColor)
      map.setPaintProperty(labelLayer, 'text-halo-color', labelColors.haloColor)
    }
  }
}
