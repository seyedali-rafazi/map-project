import type { AdvancedQueryPayload } from '../store/filter.types'

export const filterQueryKeys = {
  all: ['entities', 'query'] as const,
  result: (payload: AdvancedQueryPayload, requestId: number) =>
    [...filterQueryKeys.all, requestId, payload] as const,
}
