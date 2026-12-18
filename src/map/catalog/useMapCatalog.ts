import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import type { MapProjectionMode } from '../core/mapTypes'
import type { MapOverlayDefinition } from '../layers/weather/weatherOverlays'
import type { BasemapLayerOption } from '../overlays/basemapConfig'
import {
  buildBasemapOptionsFromCatalog,
  buildOverlaysFromCatalog,
} from './mapCatalog.adapter'
import {
  MAP_CATALOG_STALE_TIME_MS,
  fetchMapCatalog,
} from './mapCatalog.api'
import type { MapCatalogResponse } from './mapCatalog.types'

export const mapCatalogQueryKeys = {
  all: ['map', 'catalog'] as const,
}

export interface UseMapCatalogResult {
  catalog: MapCatalogResponse | undefined
  basemapLayers: BasemapLayerOption[]
  basemapOverlays: MapOverlayDefinition[]
  defaultBasemapId: string | null
  isLoading: boolean
  isError: boolean
  error: Error | null
  refetch: () => Promise<unknown>
}

export function useMapCatalog(
  projection: MapProjectionMode
): UseMapCatalogResult {
  const { t, i18n } = useTranslation()

  const query = useQuery({
    queryKey: mapCatalogQueryKeys.all,
    queryFn: ({ signal }) => fetchMapCatalog(signal),
    staleTime: MAP_CATALOG_STALE_TIME_MS,
  })

  const basemapLayers = useMemo<BasemapLayerOption[]>(() => {
    if (!query.data) return []
    return buildBasemapOptionsFromCatalog(
      query.data,
      projection,
      i18n.language
    )
  }, [query.data, projection, i18n.language])

  const basemapOverlays = useMemo<MapOverlayDefinition[]>(() => {
    if (!query.data) return []
    return buildOverlaysFromCatalog(query.data, i18n.language, t)
  }, [query.data, i18n.language, t])

  const defaultBasemapId = useMemo<string | null>(() => {
    if (!basemapLayers.length) return null
    const fromExplicit =
      query.data?.defaultBasemapId &&
      basemapLayers.some((l) => l.id === query.data?.defaultBasemapId)
        ? query.data.defaultBasemapId
        : null
    return (
      fromExplicit ??
      basemapLayers.find((l) => l.default)?.id ??
      basemapLayers[0]?.id ??
      null
    )
  }, [basemapLayers, query.data?.defaultBasemapId])

  return {
    catalog: query.data,
    basemapLayers,
    basemapOverlays,
    defaultBasemapId,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  }
}
