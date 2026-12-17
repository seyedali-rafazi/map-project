import { useEffect, useRef } from 'react'
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  MapMouseEvent,
} from 'maplibre-gl'
import type { Point } from 'geojson'
import type {
  FocusRequest,
  LayerCategory,
  MapEntity,
} from '../../shared/types/entities'
import { isMapStyleReady } from '../core/mapUtils'
import {
  ENTITY_SOURCE_IDS,
  INTERACTIVE_ENTITY_LAYER_IDS,
  getCategoryFromLayerId,
  syncEntitiesOnMap,
  type SyncEntityLayersInput,
} from '../layers/entityLayers'

export interface UseEntityLayersSyncOptions {
  map: MapLibreMap | null
  syncInput: SyncEntityLayersInput
  isAnyDrawActive: boolean
  onSelectEntity: (category: LayerCategory, id: string) => void
  focusRequest: FocusRequest | null
  getEntityData: (category: LayerCategory, id: string) => MapEntity | null
}

export function useEntityLayersSync({
  map,
  syncInput,
  isAnyDrawActive,
  onSelectEntity,
  focusRequest,
  getEntityData,
}: UseEntityLayersSyncOptions): void {
  const syncPayloadRef = useRef(syncInput)
  syncPayloadRef.current = syncInput

  const isAnyDrawActiveRef = useRef(isAnyDrawActive)
  isAnyDrawActiveRef.current = isAnyDrawActive

  const onSelectEntityRef = useRef(onSelectEntity)
  onSelectEntityRef.current = onSelectEntity

  const lastFocusNonceRef = useRef(0)

  // Register style lifecycle and interactive entity click/hover handlers
  useEffect(() => {
    if (!map) return

    const handleStyleReady = () => {
      if (!isMapStyleReady(map)) return
      void syncEntitiesOnMap(map, syncPayloadRef.current)
    }

    const handleStyleData = () => {
      if (!isMapStyleReady(map)) return
      if (!map.getLayer('ase-aircrafts-icon')) {
        void syncEntitiesOnMap(map, syncPayloadRef.current)
      }
    }

    if (isMapStyleReady(map)) {
      handleStyleReady()
    }
    map.on('load', handleStyleReady)
    map.on('style.load', handleStyleReady)
    map.on('styledata', handleStyleData)

    const handleEntityClick = (e: MapMouseEvent) => {
      if (isAnyDrawActiveRef.current) return

      const existing = INTERACTIVE_ENTITY_LAYER_IDS.filter((id) =>
        Boolean(map.getLayer(id))
      )
      if (existing.length === 0) return

      const features = map.queryRenderedFeatures(e.point, { layers: existing })
      if (!features || features.length === 0) return

      const top = features[0]
      const category = getCategoryFromLayerId(top.layer?.id)
      const clusterId = top.properties?.cluster_id as number | undefined

      if (category && clusterId !== undefined && top.geometry.type === 'Point') {
        const source = map.getSource(ENTITY_SOURCE_IDS[category]) as
          | GeoJSONSource
          | undefined
        const coords = (top.geometry as Point).coordinates as [number, number]
        if (source && typeof source.getClusterExpansionZoom === 'function') {
          void source
            .getClusterExpansionZoom(clusterId)
            .then((expansionZoom) => {
              map.easeTo({
                center: coords,
                zoom: Math.min(expansionZoom + 0.5, 14),
                duration: 500,
              })
            })
            .catch(() => {
              map.easeTo({
                center: coords,
                zoom: Math.min(map.getZoom() + 2, 14),
                duration: 450,
              })
            })
        }
        return
      }

      const entityId = top.properties?.id as string | undefined
      if (category && entityId) {
        onSelectEntityRef.current(category, entityId)
      }
    }

    const handleMouseEnter = () => {
      if (!isAnyDrawActiveRef.current) {
        map.getCanvas().style.cursor = 'pointer'
      }
    }

    const handleMouseLeave = () => {
      if (!isAnyDrawActiveRef.current) {
        map.getCanvas().style.cursor = ''
      }
    }

    map.on('click', handleEntityClick)
    for (const layerId of INTERACTIVE_ENTITY_LAYER_IDS) {
      map.on('mouseenter', layerId, handleMouseEnter)
      map.on('mouseleave', layerId, handleMouseLeave)
    }

    return () => {
      map.off('load', handleStyleReady)
      map.off('style.load', handleStyleReady)
      map.off('styledata', handleStyleData)
      map.off('click', handleEntityClick)
      for (const layerId of INTERACTIVE_ENTITY_LAYER_IDS) {
        map.off('mouseenter', layerId, handleMouseEnter)
        map.off('mouseleave', layerId, handleMouseLeave)
      }
    }
  }, [map])

  // Re-sync entity layers whenever entity data, visibility, display settings, or filter changes
  useEffect(() => {
    if (!map || !isMapStyleReady(map)) return
    void syncEntitiesOnMap(map, syncInput)
  }, [map, syncInput])

  // Fly to focused entity
  useEffect(() => {
    if (
      !map ||
      !focusRequest ||
      focusRequest.nonce === lastFocusNonceRef.current
    ) {
      return
    }
    const entity = getEntityData(focusRequest.category, focusRequest.id)
    if (!entity) return

    lastFocusNonceRef.current = focusRequest.nonce
    map.flyTo({
      center: [entity.lon, entity.lat],
      zoom: Math.max(map.getZoom(), 7),
      duration: 1400,
      essential: true,
    })
  }, [map, focusRequest, getEntityData])
}
