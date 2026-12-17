import { useCallback, useMemo } from 'react'
import type { LayerCategory, MapEntity } from '../../../shared/types/entities'
import { useAllMapEntities } from '../api/entities.queries'

/**
 * Provides O(1) entity lookup by category and id over TanStack Query cached datasets.
 */
export function useEntityLookup() {
  const entities = useAllMapEntities()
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
    getEntityData,
  }
}
