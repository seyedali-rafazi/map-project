import type { LayerCategory } from '../types/entities'

export type DataSourceMode = 'mock' | 'api'

function parseNonNegativeNumber(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === '') return fallback
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}

export const DATA_SOURCE: DataSourceMode =
  import.meta.env.VITE_DATA_SOURCE === 'api' ? 'api' : 'mock'

export const IS_MOCK_API = DATA_SOURCE === 'mock'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || '/api/v1'
).replace(/\/+$/, '')

export const MARTIN_SERVER_URL = (
  import.meta.env.VITE_MARTIN_URL || 'http://localhost:3000'
).replace(/\/+$/, '')

export const MOCK_LATENCY_MS = parseNonNegativeNumber(
  import.meta.env.VITE_MOCK_LATENCY_MS,
  120
)

export const CATEGORY_API_SEGMENT: Record<LayerCategory, string> = {
  aircrafts: 'aircrafts',
  airports: 'airports',
  ships: 'ships',
  maritimeTowers: 'maritime-towers',
}

export const API_ENDPOINTS = {
  entities: {
    list: (category: LayerCategory) =>
      `/entities/${CATEGORY_API_SEGMENT[category]}`,
    detail: (category: LayerCategory, id: string) =>
      `/entities/${CATEGORY_API_SEGMENT[category]}/${encodeURIComponent(id)}`,
    query: '/entities/query',
  },
} as const

/**
 * Per-category React Query cache timings.
 * Moving targets (aircrafts, ships) go stale faster than static infrastructure (airports, towers).
 */
export const ENTITY_STALE_TIME_MS: Record<LayerCategory, number> = {
  aircrafts: 15_000,
  ships: 30_000,
  airports: 5 * 60_000,
  maritimeTowers: 5 * 60_000,
}
