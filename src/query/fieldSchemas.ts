import type {
  AircraftEntity,
  AirportEntity,
  MaritimeTowerEntity,
  ShipEntity,
} from '../types/entities'
import type {
  FieldDataType,
  FieldOperator,
  FieldSchema,
  QueryTarget,
} from './queryTypes'

export interface EntityDatasets {
  aircrafts: AircraftEntity[]
  airports: AirportEntity[]
  ships: ShipEntity[]
  maritimeTowers: MaritimeTowerEntity[]
}

export type FilterControlKind = 'select' | 'range' | 'text'

export interface FilterFormField {
  key: string
  label: string
  kind: FilterControlKind
  unit?: string
  placeholder?: string
}

export const TARGET_TYPE_OPTIONS: Array<{ value: QueryTarget; label: string }> = [
  { value: 'all', label: 'All Types' },
  { value: 'aircrafts', label: 'Aircrafts' },
  { value: 'airports', label: 'Airports' },
  { value: 'ships', label: 'Ships' },
  { value: 'maritimeTowers', label: 'Maritime Towers' },
]

export const FILTER_FORM_FIELDS: Record<QueryTarget, FilterFormField[]> = {
  all: [
    { key: 'status', label: 'Status', kind: 'select' },
  ],
  aircrafts: [
    { key: 'category', label: 'Category', kind: 'select' },
    { key: 'airline', label: 'Airline', kind: 'select' },
    { key: 'aircraftType', label: 'Aircraft Model', kind: 'select' },
    { key: 'origin', label: 'Origin', kind: 'select' },
    { key: 'destination', label: 'Destination', kind: 'select' },
    { key: 'status', label: 'Status', kind: 'select' },
    { key: 'altitudeFt', label: 'Altitude', kind: 'range', unit: 'ft' },
    { key: 'speedKnots', label: 'Speed', kind: 'range', unit: 'kts' },
  ],
  airports: [
    { key: 'type', label: 'Airport Type', kind: 'select' },
    { key: 'country', label: 'Country', kind: 'select' },
    { key: 'city', label: 'City', kind: 'select' },
    { key: 'status', label: 'Status', kind: 'select' },
    { key: 'runways', label: 'Runways', kind: 'range' },
  ],
  ships: [
    { key: 'vesselType', label: 'Vessel Type', kind: 'select' },
    { key: 'flag', label: 'Flag', kind: 'select' },
    { key: 'seaRegion', label: 'Sea Region', kind: 'select' },
    { key: 'status', label: 'Status', kind: 'select' },
    { key: 'speedKnots', label: 'Speed', kind: 'range', unit: 'kn' },
  ],
  maritimeTowers: [
    { key: 'towerType', label: 'Tower Type', kind: 'select' },
    { key: 'country', label: 'Country', kind: 'select' },
    { key: 'waterBody', label: 'Water Body', kind: 'select' },
    { key: 'status', label: 'Status', kind: 'select' },
    { key: 'radarRangeNm', label: 'Radar Range', kind: 'range', unit: 'NM' },
  ],
}

export const OPERATOR_LABELS: Record<FieldOperator, string> = {
  eq: '= Equals',
  neq: '≠ Not equals',
  contains: 'Contains',
  not_contains: 'Not contains',
  starts_with: 'Starts with',
  gt: '> Greater than',
  gte: '≥ Greater or equal',
  lt: '< Less than',
  lte: '≤ Less or equal',
  between: 'Between',
  in: 'In list (a, b)',
}

export const OPERATORS_BY_TYPE: Record<FieldDataType, FieldOperator[]> = {
  string: ['contains', 'not_contains', 'eq', 'neq', 'starts_with', 'in'],
  enum: ['eq', 'neq', 'in', 'contains'],
  number: ['gte', 'gt', 'lte', 'lt', 'eq', 'neq', 'between'],
}

export const FIELD_SCHEMAS: Record<QueryTarget, FieldSchema[]> = {
  all: [
    { key: 'id', label: 'Entity ID', type: 'string' },
    { key: 'status', label: 'Status', type: 'enum' },
    { key: 'lat', label: 'Latitude', type: 'number' },
    { key: 'lon', label: 'Longitude', type: 'number' },
  ],
  aircrafts: [
    { key: 'callsign', label: 'Callsign', type: 'string' },
    { key: 'airline', label: 'Airline', type: 'enum' },
    { key: 'aircraftType', label: 'Aircraft Model', type: 'enum' },
    { key: 'category', label: 'Category', type: 'enum' },
    { key: 'altitudeFt', label: 'Altitude', type: 'number', unit: 'ft' },
    { key: 'speedKnots', label: 'Speed', type: 'number', unit: 'kts' },
    { key: 'origin', label: 'Origin', type: 'enum' },
    { key: 'destination', label: 'Destination', type: 'enum' },
    { key: 'status', label: 'Status', type: 'enum' },
  ],
  airports: [
    { key: 'name', label: 'Airport Name', type: 'string' },
    { key: 'iata', label: 'IATA Code', type: 'string' },
    { key: 'icao', label: 'ICAO Code', type: 'string' },
    { key: 'city', label: 'City', type: 'enum' },
    { key: 'country', label: 'Country', type: 'enum' },
    { key: 'type', label: 'Airport Type', type: 'enum' },
    { key: 'runways', label: 'Runways', type: 'number' },
    { key: 'status', label: 'Status', type: 'enum' },
  ],
  ships: [
    { key: 'name', label: 'Vessel Name', type: 'string' },
    { key: 'vesselType', label: 'Vessel Type', type: 'enum' },
    { key: 'flag', label: 'Flag', type: 'enum' },
    { key: 'seaRegion', label: 'Sea Region', type: 'enum' },
    { key: 'status', label: 'Status', type: 'enum' },
    { key: 'speedKnots', label: 'Speed', type: 'number', unit: 'kn' },
  ],
  maritimeTowers: [
    { key: 'name', label: 'Tower Name', type: 'string' },
    { key: 'code', label: 'Station Code', type: 'string' },
    { key: 'towerType', label: 'Tower Type', type: 'enum' },
    { key: 'country', label: 'Country', type: 'enum' },
    { key: 'waterBody', label: 'Water Body', type: 'enum' },
    { key: 'radarRangeNm', label: 'Radar Range', type: 'number', unit: 'NM' },
    { key: 'status', label: 'Status', type: 'enum' },
  ],
}

export function getFieldSchema(
  target: QueryTarget,
  fieldKey: string
): FieldSchema | undefined {
  return FIELD_SCHEMAS[target].find((f) => f.key === fieldKey)
}

export function getFieldUniqueValues(
  target: QueryTarget,
  fieldKey: string,
  datasets: EntityDatasets
): string[] {
  const sourceList: Record<string, unknown>[] =
    target === 'all'
      ? [
          ...(datasets.aircrafts as unknown as Record<string, unknown>[]),
          ...(datasets.airports as unknown as Record<string, unknown>[]),
          ...(datasets.ships as unknown as Record<string, unknown>[]),
          ...(datasets.maritimeTowers as unknown as Record<string, unknown>[]),
        ]
      : (datasets[target] as unknown as Record<string, unknown>[])

  const unique = new Set<string>()
  for (const item of sourceList) {
    const raw = item[fieldKey]
    if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
      unique.add(String(raw))
    }
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b))
}
