import type { EntityDatasets } from '../../../shared/types/entities'
import type { QueryTarget } from '../store/filter.types'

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
  all: [{ key: 'status', label: 'Status', kind: 'select' }],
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
