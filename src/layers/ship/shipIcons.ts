import type { Map as MapLibreMap } from 'maplibre-gl'
import type { ShipEntity } from '../../types/entities'
import { registerSvgIcon } from '../svgToMapImage'

export type ShipVisualCategory =
  | 'tanker'
  | 'cargo'
  | 'fishing'
  | 'special'
  | 'passenger'
  | 'pleasure'
  | 'other'

export interface ShipPaletteEntry {
  fill: string
  stroke: string
  accent: string
  label: string
}

/**
 * Classic AIS / MarineTraffic vessel color palette matching the sharp dart & dot convention.
 */
export const SHIP_CATEGORY_PALETTE: Record<ShipVisualCategory, ShipPaletteEntry> = {
  tanker: {
    fill: '#F42C25',
    stroke: '#8A0D0A',
    accent: '#EF4444',
    label: 'Tanker',
  },
  cargo: {
    fill: '#76EB6A',
    stroke: '#156327',
    accent: '#22C55E',
    label: 'Cargo',
  },
  fishing: {
    fill: '#F59877',
    stroke: '#9E3E22',
    accent: '#F97316',
    label: 'Fishing',
  },
  special: {
    fill: '#3CEAF8',
    stroke: '#0D7085',
    accent: '#06B6D4',
    label: 'Tug & Special',
  },
  passenger: {
    fill: '#3B82F6',
    stroke: '#1E3A8A',
    accent: '#3B82F6',
    label: 'Passenger',
  },
  pleasure: {
    fill: '#C85CF5',
    stroke: '#6B21A8',
    accent: '#A855F7',
    label: 'Pleasure',
  },
  other: {
    fill: '#CBD5E1',
    stroke: '#475569',
    accent: '#94A3B8',
    label: 'Other',
  },
}

const ALL_SHIP_CATEGORIES = Object.keys(
  SHIP_CATEGORY_PALETTE
) as ShipVisualCategory[]

export const SHIP_ICON_ID = 'ase-ship-cargo-moving'

export function resolveShipCategory(vesselType?: string): ShipVisualCategory {
  const t = (vesselType || '').toLowerCase()
  if (
    t.includes('tanker') ||
    t.includes('lng') ||
    t.includes('lpg') ||
    t.includes('oil') ||
    t.includes('chemical')
  ) {
    return 'tanker'
  }
  if (
    t.includes('container') ||
    t.includes('cargo') ||
    t.includes('bulk') ||
    t.includes('vehicle') ||
    t.includes('reefer')
  ) {
    return 'cargo'
  }
  if (t.includes('fishing') || t.includes('trawler')) {
    return 'fishing'
  }
  if (
    t.includes('tug') ||
    t.includes('pilot') ||
    t.includes('patrol') ||
    t.includes('coast guard') ||
    t.includes('offshore') ||
    t.includes('supply') ||
    t.includes('dredger') ||
    t.includes('rescue')
  ) {
    return 'special'
  }
  if (
    t.includes('passenger') ||
    t.includes('ro-ro') ||
    t.includes('ferry') ||
    t.includes('cruise')
  ) {
    return 'passenger'
  }
  if (t.includes('yacht') || t.includes('pleasure') || t.includes('sailing')) {
    return 'pleasure'
  }
  return 'other'
}

export function isShipStationary(ship: Pick<ShipEntity, 'speedKnots' | 'status'>): boolean {
  const st = (ship.status || '').toLowerCase()
  if (st.includes('anchor') || st.includes('moored') || st.includes('berthed')) {
    return true
  }
  return ship.speedKnots < 0.5
}

export function getShipIconId(category: ShipVisualCategory, stationary: boolean): string {
  return `ase-ship-${category}-${stationary ? 'stopped' : 'moving'}`
}

export function resolveShipVisual(
  ship: Pick<ShipEntity, 'vesselType' | 'speedKnots' | 'status' | 'lengthM'>
) {
  const shipCategory = resolveShipCategory(ship.vesselType)
  const stationary = isShipStationary(ship)
  const shipIconId = getShipIconId(shipCategory, stationary)

  let iconScale = 1.0
  if (stationary) {
    iconScale = ship.lengthM >= 220 ? 0.96 : 0.78
  } else if (ship.lengthM >= 290) {
    iconScale = 1.18
  } else if (ship.lengthM >= 190) {
    iconScale = 1.02
  } else if (ship.lengthM >= 100) {
    iconScale = 0.88
  } else {
    iconScale = 0.72
  }

  return {
    shipCategory,
    stationary,
    shipIconId,
    iconScale,
    color: SHIP_CATEGORY_PALETTE[shipCategory].accent,
  }
}

/**
 * Sharp directional chevron/arrowhead SVG pointing North (0 deg) so MapLibre
 * icon-rotate aligns cleanly with vessel heading/course.
 */
function buildMovingShipSvg(fill: string, stroke: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <path d="M64 10 L102 112 L64 84 L26 112 Z"
        fill="${fill}" fill-opacity="0.94" stroke="${stroke}" stroke-width="6.5" stroke-linejoin="miter" stroke-miterlimit="8"/>
</svg>`
}

/**
 * Crisp circular dot SVG for anchored / moored / stationary vessels.
 */
function buildStationaryShipSvg(fill: string, stroke: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <circle cx="64" cy="64" r="25"
          fill="${fill}" fill-opacity="0.94" stroke="${stroke}" stroke-width="7.5"/>
</svg>`
}

export async function ensureShipIcons(map: MapLibreMap): Promise<void> {
  const tasks: Promise<void>[] = []
  for (const cat of ALL_SHIP_CATEGORIES) {
    const { fill, stroke } = SHIP_CATEGORY_PALETTE[cat]
    tasks.push(
      registerSvgIcon(
        map,
        getShipIconId(cat, false),
        buildMovingShipSvg(fill, stroke),
        128
      ),
      registerSvgIcon(
        map,
        getShipIconId(cat, true),
        buildStationaryShipSvg(fill, stroke),
        128
      )
    )
  }
  await Promise.all(tasks)
}

/** Backwards-compatible alias */
export const ensureShipIcon = ensureShipIcons
