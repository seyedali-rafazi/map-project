import { IS_MOCK_API } from '../../../app/config/env'
import { httpClient } from '../../../services/api/client'
import {
  MOCK_AIRCRAFTS,
  MOCK_AIRPORTS,
  MOCK_MARITIME_TOWERS,
  MOCK_SHIPS,
} from '../../../services/mock'
import type { AircraftEntity } from '../../../shared/types/entities'
import { normalizeAircraftEntity } from '../../entities'
import { executeMockAdvancedQuery } from '../services/mockQueryExecutor'
import type {
  AdvancedQueryPayload,
  AdvancedQueryResponse,
} from '../store/filter.types'

const FILTER_QUERY_ENDPOINT = '/entities/query'

export async function executeAdvancedQuery(
  payload: AdvancedQueryPayload,
  signal?: AbortSignal
): Promise<AdvancedQueryResponse> {
  if (IS_MOCK_API) {
    return executeMockAdvancedQuery(
      payload,
      {
        aircrafts: MOCK_AIRCRAFTS,
        airports: MOCK_AIRPORTS,
        ships: MOCK_SHIPS,
        maritimeTowers: MOCK_MARITIME_TOWERS,
      },
      signal
    )
  }

  const response = await httpClient.post<AdvancedQueryResponse>(
    FILTER_QUERY_ENDPOINT,
    payload,
    { signal }
  )

  return {
    ...response,
    items: (response.items || []).map((item) =>
      item.category === 'aircrafts'
        ? {
            ...item,
            entity: normalizeAircraftEntity(
              item.entity as unknown as Partial<AircraftEntity>
            ),
          }
        : item
    ),
    source: response.source || 'api',
  }
}
