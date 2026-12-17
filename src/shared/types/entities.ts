export type LayerCategory = 'aircrafts' | 'airports' | 'ships' | 'maritimeTowers'

export const ALL_LAYER_CATEGORIES: readonly LayerCategory[] = [
  'aircrafts',
  'airports',
  'ships',
  'maritimeTowers',
] as const

export interface AircraftEntity {
  id: string
  icao24: string
  callsign: string
  registration: string
  airline: string
  aircraftType: string
  category: string
  origin: string
  originName: string
  destination: string
  destinationName: string
  altitudeFt: number
  speedKnots: number
  heading: number
  verticalRateFpm: number
  squawk: string
  status: string
  lat: number
  lon: number
  iconId: string
}

export interface AirportEntity {
  id: string
  icao: string
  iata: string
  name: string
  city: string
  country: string
  region: string
  type: string
  elevationFt: number
  runways: number
  longestRunwayM: number
  terminals: number
  status: string
  lat: number
  lon: number
}

export interface ShipEntity {
  id: string
  mmsi: string
  imo: string
  name: string
  vesselType: string
  flag: string
  callsign: string
  speedKnots: number
  heading: number
  draftM: number
  lengthM: number
  deadweightT: number
  originPort: string
  destinationPort: string
  eta: string
  status: string
  seaRegion: string
  lat: number
  lon: number
}

export interface MaritimeTowerEntity {
  id: string
  code: string
  name: string
  towerType: string
  country: string
  waterBody: string
  radarRangeNm: number
  aisRangeNm: number
  heightM: number
  vhfChannel: string
  frequencyBand: string
  operator: string
  status: string
  lat: number
  lon: number
}

export type MapEntity =
  | AircraftEntity
  | AirportEntity
  | ShipEntity
  | MaritimeTowerEntity

export interface EntityByCategoryMap {
  aircrafts: AircraftEntity
  airports: AirportEntity
  ships: ShipEntity
  maritimeTowers: MaritimeTowerEntity
}

export interface EntityDatasets {
  aircrafts: AircraftEntity[]
  airports: AirportEntity[]
  ships: ShipEntity[]
  maritimeTowers: MaritimeTowerEntity[]
}

export interface SelectedEntity {
  category: LayerCategory
  id: string
}

export interface FocusRequest {
  category: LayerCategory
  id: string
  nonce: number
}
