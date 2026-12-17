import aircraftsGeoJSON from './aircrafts.json'
import airportsGeoJSON from './airports.json'
import shipsGeoJSON from './ships.json'
import maritimeTowersGeoJSON from './maritimeTowers.json'
import { resolveAircraftIconId } from '../../shared/lib/resolveAircraftIcon'
import type {
  AircraftEntity,
  AirportEntity,
  MaritimeTowerEntity,
  ShipEntity,
} from '../../shared/types/entities'

interface GeoJsonPointFeature<P> {
  type: string
  geometry: { type: string; coordinates: [number, number] }
  properties: P
}

function normalizeFeatures<P, T>(
  collection: { features: GeoJsonPointFeature<P>[] },
  mapper: (props: P, lon: number, lat: number) => T
): T[] {
  return (collection.features || []).map((f) => {
    const [lon, lat] = f.geometry.coordinates
    return mapper(f.properties, lon, lat)
  })
}

export const MOCK_AIRCRAFTS: AircraftEntity[] = normalizeFeatures(
  aircraftsGeoJSON as unknown as {
    features: GeoJsonPointFeature<Omit<AircraftEntity, 'lat' | 'lon' | 'iconId'>>[]
  },
  (props, lon, lat) => ({
    ...props,
    lat,
    lon,
    iconId: resolveAircraftIconId({
      aircraftType: props.aircraftType,
      category: props.category,
    }),
  })
)

export const MOCK_AIRPORTS: AirportEntity[] = normalizeFeatures(
  airportsGeoJSON as unknown as {
    features: GeoJsonPointFeature<Omit<AirportEntity, 'lat' | 'lon'>>[]
  },
  (props, lon, lat) => ({
    ...props,
    lat,
    lon,
  })
)

export const MOCK_SHIPS: ShipEntity[] = normalizeFeatures(
  shipsGeoJSON as unknown as {
    features: GeoJsonPointFeature<Omit<ShipEntity, 'lat' | 'lon'>>[]
  },
  (props, lon, lat) => ({
    ...props,
    lat,
    lon,
  })
)

export const MOCK_MARITIME_TOWERS: MaritimeTowerEntity[] = normalizeFeatures(
  maritimeTowersGeoJSON as unknown as {
    features: GeoJsonPointFeature<Omit<MaritimeTowerEntity, 'lat' | 'lon'>>[]
  },
  (props, lon, lat) => ({
    ...props,
    lat,
    lon,
  })
)
