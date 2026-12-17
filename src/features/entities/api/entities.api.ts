import { IS_MOCK_API, MOCK_LATENCY_MS } from '../../../app/config/env'
import { resolveAircraftIconId } from '../../../shared/lib/resolveAircraftIcon'
import { httpClient } from '../../../services/api/client'
import {
  MOCK_AIRCRAFTS,
  MOCK_AIRPORTS,
  MOCK_MARITIME_TOWERS,
  MOCK_SHIPS,
} from '../../../services/mock'
import type {
  AircraftEntity,
  AirportEntity,
  EntityByCategoryMap,
  LayerCategory,
  MapEntity,
  MaritimeTowerEntity,
  ShipEntity,
} from '../../../shared/types/entities'
import type { EntityListParams } from './entities.keys'

const CATEGORY_API_SEGMENT: Record<LayerCategory, string> = {
  aircrafts: 'aircrafts',
  airports: 'airports',
  ships: 'ships',
  maritimeTowers: 'maritime-towers',
}

export const ENTITY_API_ENDPOINTS = {
  list: (category: LayerCategory) =>
    `/entities/${CATEGORY_API_SEGMENT[category]}`,
  detail: (category: LayerCategory, id: string) =>
    `/entities/${CATEGORY_API_SEGMENT[category]}/${encodeURIComponent(id)}`,
} as const

/**
 * Per-category TanStack Query cache timings.
 * Moving targets go stale faster than static infrastructure.
 */
export const ENTITY_STALE_TIME_MS: Record<LayerCategory, number> = {
  aircrafts: 15_000,
  ships: 30_000,
  airports: 5 * 60_000,
  maritimeTowers: 5 * 60_000,
}

type RawGeoJsonFeature<P> = {
  type: 'Feature'
  geometry?: { type: string; coordinates?: [number, number] }
  properties: P
}

type ApiListPayload<T> =
  | T[]
  | { items: T[]; total?: number }
  | { data: T[]; total?: number }
  | { type: 'FeatureCollection'; features: RawGeoJsonFeature<Partial<T>>[] }

function createAbortError(): Error {
  const err = new Error('The operation was aborted.')
  err.name = 'AbortError'
  return err
}

function delayWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError())
  }
  if (ms <= 0) {
    return Promise.resolve()
  }
  return new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      window.clearTimeout(timerId)
      reject(createAbortError())
    }
    const timerId = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export function normalizeAircraftEntity(
  raw: Partial<AircraftEntity>
): AircraftEntity {
  const aircraft = raw as AircraftEntity
  return {
    ...aircraft,
    iconId:
      aircraft.iconId ||
      resolveAircraftIconId({
        aircraftType: aircraft.aircraftType,
        category: aircraft.category,
      }),
  }
}

function extractEntityList<T extends { lat: number; lon: number }>(
  payload: ApiListPayload<T>
): T[] {
  if (Array.isArray(payload)) {
    return payload
  }
  if ('features' in payload && Array.isArray(payload.features)) {
    return payload.features.map((feature) => {
      const coords = feature.geometry?.coordinates
      const lon = coords ? coords[0] : (feature.properties.lon as number)
      const lat = coords ? coords[1] : (feature.properties.lat as number)
      return {
        ...(feature.properties as T),
        lat,
        lon,
      }
    })
  }
  if ('items' in payload && Array.isArray(payload.items)) {
    return payload.items
  }
  if ('data' in payload && Array.isArray(payload.data)) {
    return payload.data
  }
  return []
}

function applyMockListParams<T extends MapEntity>(
  items: T[],
  params?: EntityListParams
): T[] {
  if (!params) return items

  let filtered = items

  if (params.bbox) {
    const [minLon, minLat, maxLon, maxLat] = params.bbox
    filtered = filtered.filter(
      (item) =>
        item.lon >= minLon &&
        item.lon <= maxLon &&
        item.lat >= minLat &&
        item.lat <= maxLat
    )
  }

  if (params.search && params.search.trim() !== '') {
    const q = params.search.trim().toLowerCase()
    filtered = filtered.filter((item) =>
      JSON.stringify(item).toLowerCase().includes(q)
    )
  }

  if (params.offset !== undefined || params.limit !== undefined) {
    const start = Math.max(0, params.offset ?? 0)
    const end =
      params.limit !== undefined ? start + Math.max(0, params.limit) : undefined
    filtered = filtered.slice(start, end)
  }

  return filtered
}

const MOCK_DATASETS: { [K in LayerCategory]: EntityByCategoryMap[K][] } = {
  aircrafts: MOCK_AIRCRAFTS,
  airports: MOCK_AIRPORTS,
  ships: MOCK_SHIPS,
  maritimeTowers: MOCK_MARITIME_TOWERS,
}

function getMockDataset<C extends LayerCategory>(
  category: C
): EntityByCategoryMap[C][] {
  return MOCK_DATASETS[category]
}

export async function fetchEntitiesByCategory<C extends LayerCategory>(
  category: C,
  params?: EntityListParams,
  signal?: AbortSignal
): Promise<EntityByCategoryMap[C][]> {
  if (IS_MOCK_API) {
    await delayWithSignal(MOCK_LATENCY_MS, signal)
    const list = getMockDataset(category)
    return applyMockListParams(list, params)
  }

  const raw = await httpClient.get<ApiListPayload<EntityByCategoryMap[C]>>(
    ENTITY_API_ENDPOINTS.list(category),
    {
      params: params
        ? {
            bbox: params.bbox,
            search: params.search,
            limit: params.limit,
            offset: params.offset,
          }
        : undefined,
      signal,
    }
  )

  const items = extractEntityList(raw)
  if (category === 'aircrafts') {
    return items.map((item) =>
      normalizeAircraftEntity(item as unknown as Partial<AircraftEntity>)
    ) as EntityByCategoryMap[C][]
  }
  return items
}

export function fetchAircrafts(
  params?: EntityListParams,
  signal?: AbortSignal
): Promise<AircraftEntity[]> {
  return fetchEntitiesByCategory('aircrafts', params, signal)
}

export function fetchAirports(
  params?: EntityListParams,
  signal?: AbortSignal
): Promise<AirportEntity[]> {
  return fetchEntitiesByCategory('airports', params, signal)
}

export function fetchShips(
  params?: EntityListParams,
  signal?: AbortSignal
): Promise<ShipEntity[]> {
  return fetchEntitiesByCategory('ships', params, signal)
}

export function fetchMaritimeTowers(
  params?: EntityListParams,
  signal?: AbortSignal
): Promise<MaritimeTowerEntity[]> {
  return fetchEntitiesByCategory('maritimeTowers', params, signal)
}

export async function fetchEntityById<C extends LayerCategory>(
  category: C,
  id: string,
  signal?: AbortSignal
): Promise<EntityByCategoryMap[C] | null> {
  if (IS_MOCK_API) {
    await delayWithSignal(Math.min(MOCK_LATENCY_MS, 80), signal)
    const dataset = getMockDataset(category)
    return dataset.find((item) => item.id === id) ?? null
  }

  const raw = await httpClient.get<
    EntityByCategoryMap[C] | { data: EntityByCategoryMap[C] }
  >(ENTITY_API_ENDPOINTS.detail(category, id), { signal })

  const entity: EntityByCategoryMap[C] | null =
    raw && typeof raw === 'object' && 'data' in raw
      ? (raw as { data: EntityByCategoryMap[C] }).data
      : (raw as EntityByCategoryMap[C])

  if (!entity) return null
  if (category === 'aircrafts') {
    return normalizeAircraftEntity(
      entity as unknown as Partial<AircraftEntity>
    ) as EntityByCategoryMap[C]
  }
  return entity
}
