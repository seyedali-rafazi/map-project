import { useCallback, useMemo } from 'react'
import { useAppSelector } from '../../../app/store/hooks'
import { selectViewportLoading } from '../../settings'
import type { LayerCategory, MapEntity } from '../../../shared/types/entities'
import type { EntityListParams } from '../api/entities.keys'
import { useAllMapEntities } from '../api/entities.queries'
import { selectViewportBbox } from '../store/entitiesUiSelectors'

/**
 * Provides O(1) entity lookup by category and id over TanStack Query cached datasets.
 * Automatically scopes requests by the active map viewport bbox when viewport loading is enabled.
 */
export function useEntityLookup() {
  const viewportLoading = useAppSelector(selectViewportLoading)
  const viewportBbox = useAppSelector(selectViewportBbox)

  const listParams = useMemo<EntityListParams | undefined>(
    () => (viewportLoading && viewportBbox ? { bbox: viewportBbox } : undefined),
    [viewportLoading, viewportBbox]
  )

  const entities = useAllMapEntities(listParams)
  const { aircrafts, airports, ships, maritimeTowers } = entities

  const aircraftsById = useMemo(
    () => new Map(aircrafts.map((a) => [a.id, a])),
    [aircrafts]
  )
  const airportsById = useMemo(
    () => new Map(airports.map((a) => [a.id, a])),
    [airports]
  )
  const shipsById = useMemo(
    () => new Map(ships.map((s) => [s.id, s])),
    [ships]
  )
  const towersById = useMemo(
    () => new Map(maritimeTowers.map((t) => [t.id, t])),
    [maritimeTowers]
  )

  const getEntityData = useCallback(
    (category: LayerCategory, id: string): MapEntity | null => {
      switch (category) {
        case 'aircrafts':
          return aircraftsById.get(id) ?? null
        case 'airports':
          return airportsById.get(id) ?? null
        case 'ships':
          return shipsById.get(id) ?? null
        case 'maritimeTowers':
          return towersById.get(id) ?? null
      }
    },
    [aircraftsById, airportsById, shipsById, towersById]
  )

  return {
    ...entities,
    isViewportScoped: Boolean(listParams?.bbox),
    getEntityData,
  }
}
