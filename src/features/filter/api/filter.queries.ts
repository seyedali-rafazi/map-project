import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import type {
  AdvancedQueryResponse,
  CommittedFilterQuery,
} from '../store/filter.types'
import { executeAdvancedQuery } from './filter.api'
import { filterQueryKeys } from './filter.keys'

/**
 * Executes and caches the committed advanced filter query via TanStack Query.
 * Shared across FilterPanel, Sidebar, ActiveFilterBanner, and MapViewport
 * without storing server response data in Redux or duplicating requests.
 */
export function useAdvancedEntityQuery(
  committedQuery: CommittedFilterQuery | null
): UseQueryResult<AdvancedQueryResponse, Error> {
  return useQuery<AdvancedQueryResponse, Error>({
    queryKey: committedQuery
      ? filterQueryKeys.result(committedQuery.payload, committedQuery.requestId)
      : (['entities', 'query', 'idle'] as const),
    queryFn: ({ signal }) => {
      if (!committedQuery) {
        return Promise.reject(new Error('No active filter query'))
      }
      return executeAdvancedQuery(committedQuery.payload, signal)
    },
    enabled: Boolean(committedQuery),
    staleTime: Infinity,
    retry: 0,
  })
}
