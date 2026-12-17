import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PickingInfo } from '@deck.gl/core'
import { MapLibreOverlay } from '@deck.gl/maplibre'
import type { Map as MapLibreMap } from 'maplibre-gl'
import type {
  AircraftEntity,
  AirportEntity,
  FocusRequest,
  LayerCategory,
  MapEntity,
  MaritimeTowerEntity,
  SelectedEntity,
  ShipEntity,
} from '../../shared/types/entities'
import type {
  LayerDisplaySettings,
  MapProjectionMode,
  ThemeId,
} from '../core/mapTypes'
import {
  buildDeckEntityLayers,
  extractPickedEntity,
  prepareShipDeckData,
  type DeckEntityDatasets,
} from '../layers/deckEntityLayers'
import {
  getEntitySpriteAtlas,
  type EntitySpriteAtlas,
} from '../layers/entitySpriteAtlas'

export interface SyncEntityLayersInput {
  aircrafts: AircraftEntity[]
  airports: AirportEntity[]
  ships: ShipEntity[]
  maritimeTowers: MaritimeTowerEntity[]
  categoryEnabled: Record<LayerCategory, boolean>
  categoryLabels: Record<LayerCategory, boolean>
  layerSettings: Record<LayerCategory, LayerDisplaySettings>
  isItemVisible: (category: LayerCategory, id: string) => boolean
  selectedEntity: SelectedEntity | null
  theme: ThemeId
  projection: MapProjectionMode
}

export interface UseEntityLayersSyncOptions {
  map: MapLibreMap | null
  syncInput: SyncEntityLayersInput
  isAnyDrawActive: boolean
  onSelectEntity: (category: LayerCategory, id: string) => void
  onClearSelection: () => void
  focusRequest: FocusRequest | null
  getEntityData: (category: LayerCategory, id: string) => MapEntity | null
}

export function useEntityLayersSync({
  map,
  syncInput,
  isAnyDrawActive,
  onSelectEntity,
  onClearSelection,
  focusRequest,
  getEntityData,
}: UseEntityLayersSyncOptions): void {
  const [entityAtlas, setEntityAtlas] = useState<EntitySpriteAtlas | null>(null)
  const overlayRef = useRef<MapLibreOverlay | null>(null)
  const isAnyDrawActiveRef = useRef(isAnyDrawActive)
  isAnyDrawActiveRef.current = isAnyDrawActive

  const onSelectEntityRef = useRef(onSelectEntity)
  onSelectEntityRef.current = onSelectEntity

  const onClearSelectionRef = useRef(onClearSelection)
  onClearSelectionRef.current = onClearSelection

  const isHoveringEntityRef = useRef(false)
  const lastZoomRef = useRef<number>(4.5)
  const lastBearingRef = useRef<number>(0)
  const lastFocusNonceRef = useRef(0)

  // Rasterize shared SVG entity sprite atlas once (airports, maritime towers, ships)
  useEffect(() => {
    let cancelled = false
    void getEntitySpriteAtlas()
      .then((atlas) => {
        if (!cancelled) {
          setEntityAtlas(atlas)
        }
      })
      .catch((err) => {
        console.warn('Failed to build deck.gl entity sprite atlas:', err)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Pre-filter and memoize per-category datasets so deck.gl keeps GPU buffers stable across zoom/pan
  const datasets = useMemo<DeckEntityDatasets>(() => {
    const {
      aircrafts,
      airports,
      ships,
      maritimeTowers,
      categoryEnabled,
      isItemVisible,
    } = syncInput

    const visibleAircrafts = categoryEnabled.aircrafts
      ? aircrafts.filter((a) => isItemVisible('aircrafts', a.id))
      : []
    const visibleAirports = categoryEnabled.airports
      ? airports.filter((a) => isItemVisible('airports', a.id))
      : []
    const visibleShips = categoryEnabled.ships
      ? prepareShipDeckData(ships.filter((s) => isItemVisible('ships', s.id)))
      : []
    const visibleTowers = categoryEnabled.maritimeTowers
      ? maritimeTowers.filter((t) => isItemVisible('maritimeTowers', t.id))
      : []

    return {
      aircrafts: visibleAircrafts,
      airports: visibleAirports,
      ships: visibleShips,
      maritimeTowers: visibleTowers,
    }
  }, [
    syncInput.aircrafts,
    syncInput.airports,
    syncInput.ships,
    syncInput.maritimeTowers,
    syncInput.categoryEnabled,
    syncInput.isItemVisible,
  ])

  const buildCurrentLayers = useCallback(() => {
    return buildDeckEntityLayers({
      datasets,
      entityAtlas,
      categoryEnabled: syncInput.categoryEnabled,
      categoryLabels: syncInput.categoryLabels,
      layerSettings: syncInput.layerSettings,
      selectedEntity: syncInput.selectedEntity,
      theme: syncInput.theme,
      zoom: lastZoomRef.current,
      bearing: lastBearingRef.current,
      pickable: !isAnyDrawActiveRef.current,
    })
  }, [
    datasets,
    entityAtlas,
    syncInput.categoryEnabled,
    syncInput.categoryLabels,
    syncInput.layerSettings,
    syncInput.selectedEntity,
    syncInput.theme,
  ])

  const buildCurrentLayersRef = useRef(buildCurrentLayers)
  buildCurrentLayersRef.current = buildCurrentLayers

  const pushLayersToOverlay = useCallback(() => {
    const overlay = overlayRef.current
    if (!overlay) return
    overlay.setProps({
      layers: buildCurrentLayersRef.current(),
    })
  }, [])

  // Mount MapLibreOverlay once per MapLibre map instance
  useEffect(() => {
    if (!map) return

    lastZoomRef.current = Number(map.getZoom().toFixed(2))
    lastBearingRef.current = Number(map.getBearing().toFixed(1))

    const handleDeckClick = (info: PickingInfo) => {
      if (isAnyDrawActiveRef.current) return
      const picked = extractPickedEntity(info)
      if (picked) {
        onSelectEntityRef.current(picked.category, picked.id)
      } else {
        onClearSelectionRef.current()
      }
    }

    const handleDeckHover = (info: PickingInfo) => {
      if (isAnyDrawActiveRef.current) return
      const picked = extractPickedEntity(info)
      const canvas = map.getCanvas()
      if (!canvas) return

      if (picked && !isHoveringEntityRef.current) {
        isHoveringEntityRef.current = true
        canvas.style.cursor = 'pointer'
      } else if (!picked && isHoveringEntityRef.current) {
        isHoveringEntityRef.current = false
        canvas.style.cursor = ''
      }
    }

    const overlay = new MapLibreOverlay({
      interleaved: true,
      pickingRadius: 4,
      layers: buildCurrentLayersRef.current(),
      onClick: handleDeckClick,
      onHover: handleDeckHover,
    })

    overlayRef.current = overlay
    map.addControl(overlay)

    const syncCameraState = () => {
      const nextZoom = Math.round(map.getZoom() * 10) / 10
      const nextBearing = Math.round(map.getBearing() * 2) / 2
      if (
        nextZoom !== lastZoomRef.current ||
        nextBearing !== lastBearingRef.current
      ) {
        lastZoomRef.current = nextZoom
        lastBearingRef.current = nextBearing
        pushLayersToOverlay()
      }
    }

    const handleStyleLoad = () => {
      lastZoomRef.current = Math.round(map.getZoom() * 10) / 10
      lastBearingRef.current = Math.round(map.getBearing() * 2) / 2
      pushLayersToOverlay()
    }

    map.on('zoom', syncCameraState)
    map.on('rotate', syncCameraState)
    map.on('style.load', handleStyleLoad)

    return () => {
      map.off('zoom', syncCameraState)
      map.off('rotate', syncCameraState)
      map.off('style.load', handleStyleLoad)
      isHoveringEntityRef.current = false
      overlayRef.current = null
      try {
        map.removeControl(overlay)
      } catch {
        // Map may already be destroyed during unmount
      }
    }
  }, [map, pushLayersToOverlay])

  // Reset hover tracking whenever draw tools become active
  useEffect(() => {
    if (isAnyDrawActive) {
      isHoveringEntityRef.current = false
    }
  }, [isAnyDrawActive])

  // Push updated deck.gl layers whenever data, settings, theme, projection, or draw mode changes
  useEffect(() => {
    if (!map || !overlayRef.current) return
    lastZoomRef.current = Math.round(map.getZoom() * 10) / 10
    lastBearingRef.current = Math.round(map.getBearing() * 2) / 2
    pushLayersToOverlay()
  }, [
    map,
    buildCurrentLayers,
    isAnyDrawActive,
    syncInput.projection,
    pushLayersToOverlay,
  ])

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
