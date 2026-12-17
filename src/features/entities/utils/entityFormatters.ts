import type {
  AircraftEntity,
  AirportEntity,
  LayerCategory,
  MapEntity,
  MaritimeTowerEntity,
  ShipEntity,
} from '../../../shared/types/entities'

export interface EntityDisplayLabel {
  primary: string
  secondaryText: string
  secondaryMetric: string | null
}

export function getEntityDisplayLabel(
  category: LayerCategory,
  item: MapEntity
): EntityDisplayLabel {
  if (category === 'aircrafts') {
    const a = item as AircraftEntity
    return {
      primary: a.callsign,
      secondaryText: `${a.airline} · ${a.aircraftType} · ${a.origin}→${a.destination}`,
      secondaryMetric: null,
    }
  }
  if (category === 'airports') {
    const a = item as AirportEntity
    const codes = [a.iata, a.icao].filter(Boolean).join(' / ')
    const location = [a.city, a.country].filter(Boolean).join(', ')
    return {
      primary: a.name,
      secondaryText: [codes, location].filter(Boolean).join(' · '),
      secondaryMetric: null,
    }
  }
  if (category === 'ships') {
    const s = item as ShipEntity
    return {
      primary: s.name,
      secondaryText: `${s.vesselType} · ${s.originPort}→${s.destinationPort}`,
      secondaryMetric: `${s.speedKnots} kn`,
    }
  }
  const t = item as MaritimeTowerEntity
  return {
    primary: t.name,
    secondaryText: `${t.code} · ${t.waterBody}`,
    secondaryMetric: `${t.radarRangeNm} NM`,
  }
}

export function matchesEntitySearch(
  category: LayerCategory,
  item: MapEntity,
  query: string
): boolean {
  const q = query.toLowerCase().trim()
  if (!q) return true
  const { primary, secondaryText, secondaryMetric } = getEntityDisplayLabel(
    category,
    item
  )
  const secondary = [secondaryText, secondaryMetric].filter(Boolean).join(' · ')
  if (
    primary.toLowerCase().includes(q) ||
    secondary.toLowerCase().includes(q) ||
    item.id.toLowerCase().includes(q)
  ) {
    return true
  }
  return JSON.stringify(item).toLowerCase().includes(q)
}
