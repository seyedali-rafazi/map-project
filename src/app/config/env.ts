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
