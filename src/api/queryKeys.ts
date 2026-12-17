import type { LayerCategory } from '../types/entities'
import type { AdvancedQueryPayload } from '../query/queryTypes'

export interface EntityListParams {
  /** Optional bounding box [minLon, minLat, maxLon, maxLat] for spatial viewport queries */
  bbox?: [number, number, number, number]
  /** Optional server-side search string */
  search?: string
  /** Optional pagination limit */
  limit?: number
  /** Optional pagination offset */
  offset?: number
}

export const entityQueryKeys = {
  all: ['entities'] as const,
  lists: () => [...entityQueryKeys.all, 'list'] as const,
  list: (category: LayerCategory, params?: EntityListParams) =>
    params
      ? ([...entityQueryKeys.lists(), category, params] as const)
      : ([...entityQueryKeys.lists(), category] as const),
  details: () => [...entityQueryKeys.all, 'detail'] as const,
  detail: (category: LayerCategory, id: string) =>
    [...entityQueryKeys.details(), category, id] as const,
  queries: () => [...entityQueryKeys.all, 'query'] as const,
  advancedQuery: (payload: AdvancedQueryPayload) =>
    [...entityQueryKeys.queries(), payload] as const,
}
