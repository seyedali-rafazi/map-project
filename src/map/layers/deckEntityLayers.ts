import type { Color, Layer, PickingInfo } from '@deck.gl/core'
import {
  CollisionFilterExtension,
  type CollisionFilterExtensionProps,
} from '@deck.gl/extensions'
import { IconLayer, ScatterplotLayer, TextLayer } from '@deck.gl/layers'
import {
  AIRCRAFT_ATLAS_URL,
  getAircraftIconMapping,
} from '../../shared/lib/resolveAircraftIcon'
import type {
  AircraftEntity,
  AirportEntity,
  LayerCategory,
  MapEntity,
  MaritimeTowerEntity,
  SelectedEntity,
  ShipEntity,
} from '../../shared/types/entities'
import type { LayerDisplaySettings, ThemeId } from '../core/mapTypes'
import { AIRPORT_ICON_ID } from './airport/airportIcons'
import type { DeckIconMapping, EntitySpriteAtlas } from './entitySpriteAtlas'
import {
  TOWER_ACTIVE_ICON_ID,
  TOWER_STANDBY_ICON_ID,
} from './maritime/towerIcons'
import {
  resolveShipVisual,
  type ShipVisualCategory,
} from './ship/shipIcons'

export interface DeckEntityDatasets {
  aircrafts: AircraftEntity[]
  airports: AirportEntity[]
  ships: ShipDeckDatum[]
  maritimeTowers: MaritimeTowerEntity[]
}

export interface ShipDeckDatum extends ShipEntity {
  shipIconId: string
  shipCategory: ShipVisualCategory
  iconScale: number
  stationary: boolean
  speedBadge: string
}

export interface DeckEntityRenderConfig {
  datasets: DeckEntityDatasets
  entityAtlas: EntitySpriteAtlas | null
  categoryEnabled: Record<LayerCategory, boolean>
  categoryLabels: Record<LayerCategory, boolean>
  layerSettings: Record<LayerCategory, LayerDisplaySettings>
  selectedEntity: SelectedEntity | null
  theme: ThemeId
  zoom: number
  bearing: number
  pickable: boolean
}

interface LabelThemeColors {
  text: Color
  bg: Color
  border: Color
}

const LABEL_THEME_COLORS: Record<ThemeId, LabelThemeColors> = {
  osm: {
    text: [15, 23, 42, 255],
    bg: [255, 255, 255, 238],
    border: [15, 23, 42, 48],
  },
  dark: {
    text: [248, 250, 252, 255],
    bg: [15, 23, 42, 234],
    border: [148, 163, 184, 92],
  },
  blueprint: {
    text: [224, 247, 255, 255],
    bg: [5, 25, 48, 236],
    border: [0, 242, 254, 128],
  },
}

const CATEGORY_ACCENT_RGBA: Record<LayerCategory, Color> = {
  aircrafts: [245, 158, 11, 235],
  airports: [59, 130, 246, 235],
  ships: [56, 189, 248, 235],
  maritimeTowers: [139, 92, 246, 235],
}

const CATEGORY_FILL_RGBA: Record<LayerCategory, Color> = {
  aircrafts: [245, 158, 11, 52],
  airports: [59, 130, 246, 52],
  ships: [56, 189, 248, 52],
  maritimeTowers: [139, 92, 246, 52],
}

const COLLISION_EXTENSION = new CollisionFilterExtension()

const AIRCRAFT_ICON_MAPPING: DeckIconMapping = getAircraftIconMapping()
const FALLBACK_AIRCRAFT_ICON_ID = AIRCRAFT_ICON_MAPPING.unknown
  ? 'unknown'
  : AIRCRAFT_ICON_MAPPING.Unidentified
    ? 'Unidentified'
    : Object.keys(AIRCRAFT_ICON_MAPPING)[0]

const LABEL_FONT_FAMILY =
  "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Arial, sans-serif"

const OVERLAY_RENDER_PARAMETERS = {
  depthWriteEnabled: false,
} as const

export function formatAltitudeCompact(altitudeFt: number): string {
  if (altitudeFt >= 10000) {
    return `${(altitudeFt / 1000).toFixed(1).replace(/\.0$/, '')}k ft`
  }
  return `${altitudeFt.toLocaleString()} ft`
}

export function prepareShipDeckData(ships: ShipEntity[]): ShipDeckDatum[] {
  return ships.map((ship) => {
    const visual = resolveShipVisual(ship)
    const speedBadge = visual.stationary
      ? ship.status.toLowerCase().includes('moored')
        ? 'Moored'
        : 'Anchor'
      : `${ship.speedKnots.toFixed(1)} kn`
    return {
      ...ship,
      shipIconId: visual.shipIconId,
      shipCategory: visual.shipCategory,
      iconScale: visual.iconScale,
      stationary: visual.stationary,
      speedBadge,
    }
  })
}

function interpolateZoomScale(
  zoom: number,
  lowScale: number,
  midScale: number,
  highScale: number
): number {
  if (zoom <= 2) return lowScale
  if (zoom <= 5) {
    const t = (zoom - 2) / 3
    return lowScale + (midScale - lowScale) * t
  }
  if (zoom <= 10) {
    const t = (zoom - 5) / 5
    return midScale + (highScale - midScale) * t
  }
  return highScale
}

function resolveAircraftIconKey(iconId?: string): string {
  if (iconId && AIRCRAFT_ICON_MAPPING[iconId]) {
    return iconId
  }
  return FALLBACK_AIRCRAFT_ICON_ID
}

export function getCategoryFromDeckLayerId(layerId?: string): LayerCategory | null {
  if (!layerId) return null
  if (layerId.startsWith('deck-aircrafts')) return 'aircrafts'
  if (layerId.startsWith('deck-airports')) return 'airports'
  if (layerId.startsWith('deck-ships')) return 'ships'
  if (layerId.startsWith('deck-maritimeTowers')) return 'maritimeTowers'
  return null
}

export function extractPickedEntity(
  info: PickingInfo
): { category: LayerCategory; id: string } | null {
  if (!info.object || !info.layer) return null
  const category = getCategoryFromDeckLayerId(info.layer.id)
  const id = (info.object as { id?: unknown }).id
  if (!category || typeof id !== 'string' || !id) return null
  return { category, id }
}

interface SelectedRingDatum {
  lon: number
  lat: number
  category: LayerCategory
  radiusPx: number
}

function resolveSelectedRingData(
  config: DeckEntityRenderConfig,
  zoomScale: number
): SelectedRingDatum[] {
  const { selectedEntity, datasets, categoryEnabled, layerSettings } = config
  if (!selectedEntity) return []
  if (!categoryEnabled[selectedEntity.category]) return []

  const list: readonly MapEntity[] = datasets[selectedEntity.category]
  const match = list.find((item) => item.id === selectedEntity.id)
  if (!match) return []

  const iconSize = layerSettings[selectedEntity.category]?.iconSize ?? 26
  const radiusPx = Math.max(16, Math.round(iconSize * zoomScale * 0.68))

  return [
    {
      lon: match.lon,
      lat: match.lat,
      category: selectedEntity.category,
      radiusPx,
    },
  ]
}

export function buildDeckEntityLayers(config: DeckEntityRenderConfig): Layer[] {
  const {
    datasets,
    entityAtlas,
    categoryEnabled,
    categoryLabels,
    layerSettings,
    theme,
    zoom,
    bearing,
    pickable,
  } = config

  const layers: Layer[] = []
  const labelTheme = LABEL_THEME_COLORS[theme] ?? LABEL_THEME_COLORS.osm
  const defaultZoomScale = interpolateZoomScale(zoom, 0.72, 1.0, 1.32)
  const shipZoomScale = interpolateZoomScale(zoom, 0.64, 1.0, 1.42)

  // 0. Selected entity focus halo (rendered underneath icons)
  const selectedRingData = resolveSelectedRingData(config, defaultZoomScale)
  if (selectedRingData.length > 0) {
    layers.push(
      new ScatterplotLayer<SelectedRingDatum>({
        id: 'deck-selected-entity-halo',
        data: selectedRingData,
        pickable: false,
        stroked: true,
        filled: true,
        radiusUnits: 'pixels',
        lineWidthUnits: 'pixels',
        getPosition: (d) => [d.lon, d.lat],
        getRadius: (d) => d.radiusPx,
        getFillColor: (d) => CATEGORY_FILL_RGBA[d.category],
        getLineColor: (d) => CATEGORY_ACCENT_RGBA[d.category],
        getLineWidth: 2.25,
        parameters: OVERLAY_RENDER_PARAMETERS,
      })
    )
  }

  // 1. Airports
  const airportsEnabled = categoryEnabled.airports
  const airportIconSize = layerSettings.airports?.iconSize ?? 24
  const showAirportLabels =
    airportsEnabled &&
    (layerSettings.airports?.showLabels ?? categoryLabels.airports) &&
    zoom >= 3.5

  if (entityAtlas) {
    layers.push(
      new IconLayer<AirportEntity>({
        id: 'deck-airports-icon',
        data: datasets.airports,
        visible: airportsEnabled,
        pickable,
        billboard: true,
        iconAtlas: entityAtlas.url,
        iconMapping: entityAtlas.mapping,
        sizeUnits: 'pixels',
        sizeScale: defaultZoomScale,
        getPosition: (d) => [d.lon, d.lat],
        getIcon: () => AIRPORT_ICON_ID,
        getSize: airportIconSize,
        autoHighlight: pickable,
        highlightColor: [255, 255, 255, 55],
        parameters: OVERLAY_RENDER_PARAMETERS,
      })
    )
  }

  layers.push(
    new TextLayer<AirportEntity, CollisionFilterExtensionProps<AirportEntity>>({
      id: 'deck-airports-label',
      data: datasets.airports,
      visible: showAirportLabels,
      pickable,
      billboard: true,
      background: true,
      backgroundBorderRadius: 6,
      backgroundPadding: [6, 3, 6, 3],
      getBackgroundColor: labelTheme.bg,
      getBorderColor: labelTheme.border,
      getBorderWidth: 1,
      getColor: labelTheme.text,
      getPosition: (d) => [d.lon, d.lat],
      getText: (d) => `${d.iata}  ${d.city}`,
      getSize: 10.5,
      sizeUnits: 'pixels',
      getTextAnchor: 'start',
      getAlignmentBaseline: 'center',
      getPixelOffset: [
        Math.round(airportIconSize * defaultZoomScale * 0.55 + 6),
        -Math.round(airportIconSize * defaultZoomScale * 0.45),
      ],
      fontFamily: LABEL_FONT_FAMILY,
      fontWeight: 600,
      characterSet: 'auto',
      fontSettings: { sdf: true },
      extensions: [COLLISION_EXTENSION],
      collisionEnabled: true,
      collisionGroup: 'entity-labels',
      getCollisionPriority: 6,
      parameters: OVERLAY_RENDER_PARAMETERS,
    })
  )

  // 2. Maritime Towers
  const towersEnabled = categoryEnabled.maritimeTowers
  const towerIconSize = layerSettings.maritimeTowers?.iconSize ?? 22
  const showTowerLabels =
    towersEnabled &&
    (layerSettings.maritimeTowers?.showLabels ?? categoryLabels.maritimeTowers) &&
    zoom >= 4.5

  if (entityAtlas) {
    layers.push(
      new IconLayer<MaritimeTowerEntity>({
        id: 'deck-maritimeTowers-icon',
        data: datasets.maritimeTowers,
        visible: towersEnabled,
        pickable,
        billboard: true,
        iconAtlas: entityAtlas.url,
        iconMapping: entityAtlas.mapping,
        sizeUnits: 'pixels',
        sizeScale: defaultZoomScale,
        getPosition: (d) => [d.lon, d.lat],
        getIcon: (d) =>
          d.status === 'Active' ? TOWER_ACTIVE_ICON_ID : TOWER_STANDBY_ICON_ID,
        getSize: towerIconSize,
        autoHighlight: pickable,
        highlightColor: [255, 255, 255, 55],
        parameters: OVERLAY_RENDER_PARAMETERS,
      })
    )
  }

  layers.push(
    new TextLayer<
      MaritimeTowerEntity,
      CollisionFilterExtensionProps<MaritimeTowerEntity>
    >({
      id: 'deck-maritimeTowers-label',
      data: datasets.maritimeTowers,
      visible: showTowerLabels,
      pickable,
      billboard: true,
      background: true,
      backgroundBorderRadius: 6,
      backgroundPadding: [6, 3, 6, 3],
      getBackgroundColor: labelTheme.bg,
      getBorderColor: labelTheme.border,
      getBorderWidth: 1,
      getColor: labelTheme.text,
      getPosition: (d) => [d.lon, d.lat],
      getText: (d) => `${d.code}  ${d.radarRangeNm} NM`,
      getSize: 10,
      sizeUnits: 'pixels',
      getTextAnchor: 'start',
      getAlignmentBaseline: 'center',
      getPixelOffset: [
        Math.round(towerIconSize * defaultZoomScale * 0.55 + 6),
        0,
      ],
      fontFamily: LABEL_FONT_FAMILY,
      fontWeight: 600,
      characterSet: 'auto',
      fontSettings: { sdf: true },
      extensions: [COLLISION_EXTENSION],
      collisionEnabled: true,
      collisionGroup: 'entity-labels',
      getCollisionPriority: 4,
      parameters: OVERLAY_RENDER_PARAMETERS,
    })
  )

  // 3. Ships
  const shipsEnabled = categoryEnabled.ships
  const shipIconSize = layerSettings.ships?.iconSize ?? 22
  const showShipLabels =
    shipsEnabled &&
    (layerSettings.ships?.showLabels ?? categoryLabels.ships) &&
    zoom >= 4.5

  if (entityAtlas) {
    layers.push(
      new IconLayer<ShipDeckDatum>({
        id: 'deck-ships-icon',
        data: datasets.ships,
        visible: shipsEnabled,
        pickable,
        billboard: true,
        iconAtlas: entityAtlas.url,
        iconMapping: entityAtlas.mapping,
        sizeUnits: 'pixels',
        sizeScale: shipZoomScale,
        getPosition: (d) => [d.lon, d.lat],
        getIcon: (d) => d.shipIconId,
        getSize: (d) => shipIconSize * d.iconScale,
        getAngle: (d) => (d.stationary ? 0 : bearing - (d.heading ?? 0)),
        updateTriggers: {
          getSize: [shipIconSize],
          getAngle: [bearing],
        },
        autoHighlight: pickable,
        highlightColor: [255, 255, 255, 55],
        parameters: OVERLAY_RENDER_PARAMETERS,
      })
    )
  }

  layers.push(
    new TextLayer<ShipDeckDatum, CollisionFilterExtensionProps<ShipDeckDatum>>({
      id: 'deck-ships-label',
      data: datasets.ships,
      visible: showShipLabels,
      pickable,
      billboard: true,
      background: true,
      backgroundBorderRadius: 6,
      backgroundPadding: [6, 3, 6, 3],
      getBackgroundColor: labelTheme.bg,
      getBorderColor: labelTheme.border,
      getBorderWidth: 1,
      getColor: labelTheme.text,
      getPosition: (d) => [d.lon, d.lat],
      getText: (d) => `${d.name}  ${d.speedBadge}`,
      getSize: 10,
      sizeUnits: 'pixels',
      getTextAnchor: 'start',
      getAlignmentBaseline: 'center',
      getPixelOffset: [
        Math.round(shipIconSize * shipZoomScale * 0.6 + 6),
        0,
      ],
      fontFamily: LABEL_FONT_FAMILY,
      fontWeight: 600,
      characterSet: 'auto',
      fontSettings: { sdf: true },
      extensions: [COLLISION_EXTENSION],
      collisionEnabled: true,
      collisionGroup: 'entity-labels',
      getCollisionPriority: 7,
      parameters: OVERLAY_RENDER_PARAMETERS,
    })
  )

  // 4. Aircrafts (Airplanes — rendered on top)
  const aircraftsEnabled = categoryEnabled.aircrafts
  const aircraftIconSize = layerSettings.aircrafts?.iconSize ?? 32
  const showAircraftLabels =
    aircraftsEnabled &&
    (layerSettings.aircrafts?.showLabels ?? categoryLabels.aircrafts) &&
    zoom >= 3.5

  layers.push(
    new IconLayer<AircraftEntity>({
      id: 'deck-aircrafts-icon',
      data: datasets.aircrafts,
      visible: aircraftsEnabled,
      pickable,
      billboard: true,
      iconAtlas: AIRCRAFT_ATLAS_URL,
      iconMapping: AIRCRAFT_ICON_MAPPING,
      sizeUnits: 'pixels',
      sizeScale: defaultZoomScale,
      getPosition: (d) => [d.lon, d.lat],
      getIcon: (d) => resolveAircraftIconKey(d.iconId),
      getSize: aircraftIconSize,
      getAngle: (d) => bearing - (d.heading ?? 0),
      updateTriggers: {
        getAngle: [bearing],
      },
      autoHighlight: pickable,
      highlightColor: [255, 255, 255, 65],
      parameters: OVERLAY_RENDER_PARAMETERS,
    })
  )

  layers.push(
    new TextLayer<AircraftEntity, CollisionFilterExtensionProps<AircraftEntity>>({
      id: 'deck-aircrafts-label',
      data: datasets.aircrafts,
      visible: showAircraftLabels,
      pickable,
      billboard: true,
      background: true,
      backgroundBorderRadius: 6,
      backgroundPadding: [6, 3, 6, 3],
      getBackgroundColor: labelTheme.bg,
      getBorderColor: labelTheme.border,
      getBorderWidth: 1,
      getColor: labelTheme.text,
      getPosition: (d) => [d.lon, d.lat],
      getText: (d) => `${d.callsign}  ${formatAltitudeCompact(d.altitudeFt)}`,
      getSize: 10.5,
      sizeUnits: 'pixels',
      getTextAnchor: 'start',
      getAlignmentBaseline: 'center',
      getPixelOffset: [
        Math.round(aircraftIconSize * defaultZoomScale * 0.58 + 7),
        0,
      ],
      fontFamily: LABEL_FONT_FAMILY,
      fontWeight: 600,
      characterSet: 'auto',
      fontSettings: { sdf: true },
      extensions: [COLLISION_EXTENSION],
      collisionEnabled: true,
      collisionGroup: 'entity-labels',
      getCollisionPriority: 10,
      parameters: OVERLAY_RENDER_PARAMETERS,
    })
  )

  return layers
}
