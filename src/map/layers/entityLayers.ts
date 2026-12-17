import type { FeatureCollection, Point } from 'geojson'
import type { Map as MapLibreMap } from 'maplibre-gl'
import {
  ALL_LAYER_CATEGORIES,
  type AircraftEntity,
  type AirportEntity,
  type LayerCategory,
  type MaritimeTowerEntity,
  type ShipEntity,
} from '../../shared/types/entities'
import type { LayerDisplaySettings, ThemeId } from '../core/mapTypes'
import { isMapStyleReady, setGeoJsonSource } from '../core/mapUtils'
import { ensureAircraftAtlasSprites } from './aircraft/aircraftSpriteLoader'
import { ensureAirportIcon } from './airport/airportIcons'
import {
  CLUSTER_CONFIG,
  ENTITY_SOURCE_IDS,
  INTERACTIVE_ENTITY_LAYER_IDS,
  buildAircraftTagField,
  buildAirportTagField,
  buildIconSizeExpression,
  buildShipIconSizeExpression,
  buildShipTagField,
  buildTowerTagField,
  ensureEntityMapLayers,
  getEntityLayerIdsForCategory,
} from './entityLayerDefinitions'
import {
  ensureLabelBadges,
  getLabelBadgeIconId,
  getLabelThemePalette,
} from './labelBadges'
import { ensureTowerIcons } from './maritime/towerIcons'
import { ensureShipIcons, resolveShipVisual } from './ship/shipIcons'

export { ENTITY_SOURCE_IDS, INTERACTIVE_ENTITY_LAYER_IDS }

export interface SyncEntityLayersInput {
  aircrafts: AircraftEntity[]
  airports: AirportEntity[]
  ships: ShipEntity[]
  maritimeTowers: MaritimeTowerEntity[]
  categoryEnabled: Record<LayerCategory, boolean>
  categoryLabels: Record<LayerCategory, boolean>
  layerSettings: Record<LayerCategory, LayerDisplaySettings>
  isItemVisible: (category: LayerCategory, id: string) => boolean
  theme: ThemeId
  enableClustering: boolean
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

export function getCategoryFromLayerId(layerId?: string): LayerCategory | null {
  if (!layerId) return null
  if (layerId.startsWith('ase-aircrafts')) return 'aircrafts'
  if (layerId.startsWith('ase-airports')) return 'airports'
  if (layerId.startsWith('ase-ships')) return 'ships'
  if (layerId.startsWith('ase-maritimeTowers')) return 'maritimeTowers'
  return null
}

const syncQueueMap = new WeakMap<MapLibreMap, Promise<void>>()
const lastClusterModeMap = new WeakMap<MapLibreMap, boolean>()

function resetEntitySourcesAndLayers(map: MapLibreMap): void {
  for (const cat of ALL_LAYER_CATEGORIES) {
    for (const layerId of getEntityLayerIdsForCategory(cat)) {
      if (map.getLayer(layerId)) {
        map.removeLayer(layerId)
      }
    }
    const sourceId = ENTITY_SOURCE_IDS[cat]
    if (map.getSource(sourceId)) {
      map.removeSource(sourceId)
    }
  }
}

export function syncEntitiesOnMap(
  map: MapLibreMap,
  input: SyncEntityLayersInput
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
  input: SyncEntityLayersInput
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

  if (!isMapStyleReady(map)) return

  // Recreate GeoJSON sources if clustering mode changed (MapLibre cluster flag is immutable per source)
  const prevClusterMode = lastClusterModeMap.get(map)
  if (prevClusterMode !== undefined && prevClusterMode !== input.enableClustering) {
    resetEntitySourcesAndLayers(map)
  }
  lastClusterModeMap.set(map, input.enableClustering)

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

  const getSourceOptions = (cat: LayerCategory) =>
    input.enableClustering
      ? {
          cluster: true,
          clusterMaxZoom: CLUSTER_CONFIG[cat].maxZoom,
          clusterRadius: CLUSTER_CONFIG[cat].radius,
        }
      : undefined

  setGeoJsonSource(
    map,
    ENTITY_SOURCE_IDS.aircrafts,
    toPointCollection(visibleAircrafts, (a) => ({
      altBadge: formatAltitudeCompact(a.altitudeFt),
    })),
    getSourceOptions('aircrafts')
  )
  setGeoJsonSource(
    map,
    ENTITY_SOURCE_IDS.airports,
    toPointCollection(visibleAirports),
    getSourceOptions('airports')
  )
  setGeoJsonSource(
    map,
    ENTITY_SOURCE_IDS.ships,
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
    }),
    getSourceOptions('ships')
  )
  setGeoJsonSource(
    map,
    ENTITY_SOURCE_IDS.maritimeTowers,
    toPointCollection(visibleTowers),
    getSourceOptions('maritimeTowers')
  )

  const theme = input.theme
  const labelPalette = getLabelThemePalette(theme)

  ensureEntityMapLayers(
    map,
    theme,
    labelPalette,
    input.layerSettings.ships?.iconSize ?? 22
  )

  const setVisibility = (layerId: string, visible: boolean) => {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none')
    }
  }

  for (const cat of ALL_LAYER_CATEGORIES) {
    const enabled = input.categoryEnabled[cat]
    const settings = input.layerSettings[cat]
    const showLabels =
      enabled && (settings?.showLabels ?? input.categoryLabels[cat])
    const iconLayer = `ase-${cat}-icon`
    const labelLayer = `ase-${cat}-label`
    const clusterLayer = `ase-${cat}-clusters`
    const clusterCountLayer = `ase-${cat}-cluster-count`

    setVisibility(iconLayer, enabled)
    setVisibility(labelLayer, showLabels)
    setVisibility(clusterLayer, enabled && input.enableClustering)
    setVisibility(clusterCountLayer, enabled && input.enableClustering)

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
