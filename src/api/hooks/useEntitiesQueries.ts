import { useCallback, useMemo } from 'react'
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query'
import type {
  AircraftEntity,
  AirportEntity,
  LayerCategory,
  MapEntity,
  MaritimeTowerEntity,
  ShipEntity,
} from '../../types/entities'
import type {
  AdvancedQueryPayload,
  AdvancedQueryResponse,
} from '../../query/queryTypes'
import { ENTITY_STALE_TIME_MS } from '../config'
import {
  executeAdvancedQuery,
  fetchAircrafts,
  fetchAirports,
  fetchEntityById,
  fetchMaritimeTowers,
  fetchShips,
} from '../entitiesService'
import { entityQueryKeys, type EntityListParams } from '../queryKeys'

const EMPTY_AIRCRAFTS: AircraftEntity[] = []
const EMPTY_AIRPORTS: AirportEntity[] = []
const EMPTY_SHIPS: ShipEntity[] = []
const EMPTY_MARITIME_TOWERS: MaritimeTowerEntity[] = []

export interface EntityQueryHookOptions {
  enabled?: boolean
  refetchInterval?: number | false
}

export interface CategoryQueryStatus {
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  error: Error | null
}

export function useAircraftsQuery(
  params?: EntityListParams,
  options?: EntityQueryHookOptions
): UseQueryResult<AircraftEntity[], Error> {
  return useQuery({
    queryKey: entityQueryKeys.list('aircrafts', params),
    queryFn: ({ signal }) => fetchAircrafts(params, signal),
    staleTime: ENTITY_STALE_TIME_MS.aircrafts,
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval ?? false,
  })
}

export function useAirportsQuery(
  params?: EntityListParams,
  options?: EntityQueryHookOptions
): UseQueryResult<AirportEntity[], Error> {
  return useQuery({
    queryKey: entityQueryKeys.list('airports', params),
    queryFn: ({ signal }) => fetchAirports(params, signal),
    staleTime: ENTITY_STALE_TIME_MS.airports,
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval ?? false,
  })
}

export function useShipsQuery(
  params?: EntityListParams,
  options?: EntityQueryHookOptions
): UseQueryResult<ShipEntity[], Error> {
  return useQuery({
    queryKey: entityQueryKeys.list('ships', params),
    queryFn: ({ signal }) => fetchShips(params, signal),
    staleTime: ENTITY_STALE_TIME_MS.ships,
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval ?? false,
  })
}

export function useMaritimeTowersQuery(
  params?: EntityListParams,
  options?: EntityQueryHookOptions
): UseQueryResult<MaritimeTowerEntity[], Error> {
  return useQuery({
    queryKey: entityQueryKeys.list('maritimeTowers', params),
    queryFn: ({ signal }) => fetchMaritimeTowers(params, signal),
    staleTime: ENTITY_STALE_TIME_MS.maritimeTowers,
    enabled: options?.enabled ?? true,
    refetchInterval: options?.refetchInterval ?? false,
  })
}

export function useEntityDetailQuery(
  category: LayerCategory | null,
  id: string | null,
  options?: { enabled?: boolean }
): UseQueryResult<MapEntity | null, Error> {
  const queryClient = useQueryClient()

  return useQuery<MapEntity | null, Error>({
    queryKey:
      category && id
        ? entityQueryKeys.detail(category, id)
        : (['entities', 'detail', 'idle'] as const),
    queryFn: ({ signal }) => {
      if (!category || !id) return Promise.resolve(null)
      return fetchEntityById(category, id, signal)
    },
    enabled: Boolean(category && id) && (options?.enabled ?? true),
    staleTime: category ? ENTITY_STALE_TIME_MS[category] : 30_000,
    placeholderData: () => {
      if (!category || !id) return undefined
      const cachedList = queryClient.getQueryData<MapEntity[]>(
        entityQueryKeys.list(category)
      )
      return cachedList?.find((item) => item.id === id)
    },
  })
}

export function useAllMapEntities() {
  const queryClient = useQueryClient()

  const aircraftsQuery = useAircraftsQuery()
  const airportsQuery = useAirportsQuery()
  const shipsQuery = useShipsQuery()
  const towersQuery = useMaritimeTowersQuery()

  const aircrafts = aircraftsQuery.data ?? EMPTY_AIRCRAFTS
  const airports = airportsQuery.data ?? EMPTY_AIRPORTS
  const ships = shipsQuery.data ?? EMPTY_SHIPS
  const maritimeTowers = towersQuery.data ?? EMPTY_MARITIME_TOWERS

  const categoryStatus = useMemo<Record<LayerCategory, CategoryQueryStatus>>(
    () => ({
      aircrafts: {
        isLoading: aircraftsQuery.isLoading,
        isFetching: aircraftsQuery.isFetching,
        isError: aircraftsQuery.isError,
        error: aircraftsQuery.error,
      },
      airports: {
        isLoading: airportsQuery.isLoading,
        isFetching: airportsQuery.isFetching,
        isError: airportsQuery.isError,
        error: airportsQuery.error,
      },
      ships: {
        isLoading: shipsQuery.isLoading,
        isFetching: shipsQuery.isFetching,
        isError: shipsQuery.isError,
        error: shipsQuery.error,
      },
      maritimeTowers: {
        isLoading: towersQuery.isLoading,
        isFetching: towersQuery.isFetching,
        isError: towersQuery.isError,
        error: towersQuery.error,
      },
    }),
    [
      aircraftsQuery.isLoading,
      aircraftsQuery.isFetching,
      aircraftsQuery.isError,
      aircraftsQuery.error,
      airportsQuery.isLoading,
      airportsQuery.isFetching,
      airportsQuery.isError,
      airportsQuery.error,
      shipsQuery.isLoading,
      shipsQuery.isFetching,
      shipsQuery.isError,
      shipsQuery.error,
      towersQuery.isLoading,
      towersQuery.isFetching,
      towersQuery.isError,
      towersQuery.error,
    ]
  )

  const isLoading =
    aircraftsQuery.isLoading ||
    airportsQuery.isLoading ||
    shipsQuery.isLoading ||
    towersQuery.isLoading

  const isFetching =
    aircraftsQuery.isFetching ||
    airportsQuery.isFetching ||
    shipsQuery.isFetching ||
    towersQuery.isFetching

  const error =
    aircraftsQuery.error ||
    airportsQuery.error ||
    shipsQuery.error ||
    towersQuery.error ||
    null

  const refetchEntities = useCallback(
    async (category?: LayerCategory) => {
      if (category) {
        await queryClient.invalidateQueries({
          queryKey: entityQueryKeys.list(category),
        })
        return
      }
      await queryClient.invalidateQueries({
        queryKey: entityQueryKeys.lists(),
      })
    },
    [queryClient]
  )

  return {
    aircrafts,
    airports,
    ships,
    maritimeTowers,
    categoryStatus,
    isLoading,
    isFetching,
    isError: Boolean(error),
    error,
    refetchEntities,
  }
}

export function useAdvancedEntityQueryMutation(): UseMutationResult<
  AdvancedQueryResponse,
  Error,
  AdvancedQueryPayload
> {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: entityQueryKeys.queries(),
    mutationFn: (payload: AdvancedQueryPayload) => executeAdvancedQuery(payload),
    onSuccess: (response, payload) => {
      queryClient.setQueryData(entityQueryKeys.advancedQuery(payload), response)
    },
  })
}
