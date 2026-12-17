export {
  API_BASE_URL,
  API_ENDPOINTS,
  CATEGORY_API_SEGMENT,
  DATA_SOURCE,
  ENTITY_STALE_TIME_MS,
  IS_MOCK_API,
  MARTIN_SERVER_URL,
  MOCK_LATENCY_MS,
  type DataSourceMode,
} from './config'
export {
  ApiError,
  httpClient,
  setAuthTokenProvider,
  type HttpRequestOptions,
  type QueryParamValue,
} from './httpClient'
export { createAppQueryClient, queryClient } from './queryClient'
export { entityQueryKeys, type EntityListParams } from './queryKeys'
export {
  executeAdvancedQuery,
  fetchAircrafts,
  fetchAirports,
  fetchEntitiesByCategory,
  fetchEntityById,
  fetchMaritimeTowers,
  fetchShips,
  type EntityByCategoryMap,
} from './entitiesService'
export {
  useAdvancedEntityQueryMutation,
  useAircraftsQuery,
  useAirportsQuery,
  useAllMapEntities,
  useEntityDetailQuery,
  useMaritimeTowersQuery,
  useShipsQuery,
  type CategoryQueryStatus,
  type EntityQueryHookOptions,
} from './hooks/useEntitiesQueries'
