import { useCallback, useEffect, useRef } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { isMapStyleReady } from '../../../core/mapUtils'
import type { MapOverlayDefinition } from '../../../layers/weather/weatherOverlays'
import type { BasemapLayerOption } from '../../../overlays/basemapConfig'
import {
  BRIGHTNESS_LAYER_ID,
  MAX_BRIGHTNESS,
  syncBrightnessLayerOnMap,
} from '../../../overlays/brightnessLayer'
import {
  DAY_NIGHT_PREFIX,
  syncDayNightLayersOnMap,
} from '../../../overlays/dayNightLayer'
import {
  applyOverlayOnMap,
  createOverlayRegistry,
  destroyOverlayRegistry,
  removeOverlayFromMap,
  updateOverlayOpacityOnMap,
} from '../../../overlays/overlayManager'

export interface UseBasemapEffectsOptions {
  map: MapLibreMap | null
  effectiveLayers: BasemapLayerOption[]
  effectiveOverlays: MapOverlayDefinition[]
  activeLayerId: string | null
  controlledLayerId?: string
  defaultId: string | null
  activeOverlayIds: string[]
  overlayOpacities: Record<string, number>
  activeBrightness: number
  activeDayNight: boolean
}

export function useBasemapEffects({
  map,
  effectiveLayers,
  effectiveOverlays,
  activeLayerId,
  controlledLayerId,
  defaultId,
  activeOverlayIds,
  overlayOpacities,
  activeBrightness,
  activeDayNight,
}: UseBasemapEffectsOptions) {
  const registryRef = useRef(createOverlayRegistry())
  const appliedDefaultRef = useRef(false)

  const activeLayerIdRef = useRef(activeLayerId)
  activeLayerIdRef.current = activeLayerId

  const activeOverlayIdsRef = useRef(activeOverlayIds)
  activeOverlayIdsRef.current = activeOverlayIds

  const overlayOpacitiesRef = useRef(overlayOpacities)
  overlayOpacitiesRef.current = overlayOpacities

  const effectiveOverlaysRef = useRef(effectiveOverlays)
  effectiveOverlaysRef.current = effectiveOverlays

  const activeBrightnessRef = useRef(activeBrightness)
  activeBrightnessRef.current = activeBrightness

  const activeDayNightRef = useRef(activeDayNight)
  activeDayNightRef.current = activeDayNight

  useEffect(() => {
    const registry = registryRef.current
    return () => {
      destroyOverlayRegistry(registry)
    }
  }, [])

  const applyOverlay = useCallback(
    (ov: MapOverlayDefinition, opacity: number) => {
      if (!map) return
      void applyOverlayOnMap(map, registryRef.current, ov, opacity, () =>
        activeOverlayIdsRef.current.includes(ov.id)
      )
    },
    [map]
  )

  const removeOverlay = useCallback(
    (ovId: string) => {
      if (!map) return
      removeOverlayFromMap(map, registryRef.current, ovId)
    },
    [map]
  )

  const updateOverlayOpacity = useCallback(
    (ovId: string, opacity: number) => {
      if (!map) return
      updateOverlayOpacityOnMap(map, registryRef.current, ovId, opacity)
    },
    [map]
  )

  const syncBrightness = useCallback(
    (val: number) => {
      if (!map) return
      syncBrightnessLayerOnMap(map, val)
    },
    [map]
  )

  const syncDayNight = useCallback(
    (enabled: boolean) => {
      if (!map) return
      syncDayNightLayersOnMap(map, enabled, activeLayerIdRef.current)
    },
    [map]
  )

  const refreshActiveOverlays = useCallback(() => {
    if (!map || !isMapStyleReady(map)) return

    for (const ov of effectiveOverlaysRef.current) {
      if (activeOverlayIdsRef.current.includes(ov.id)) {
        const opacity = overlayOpacitiesRef.current[ov.id] ?? 1
        applyOverlay(ov, opacity)
      } else {
        removeOverlay(ov.id)
      }
    }

    syncDayNight(activeDayNightRef.current)
    syncBrightness(activeBrightnessRef.current)
  }, [map, applyOverlay, removeOverlay, syncDayNight, syncBrightness])

  // Re-apply overlays, day/night, and brightness across style reloads
  useEffect(() => {
    if (!map) return

    const handleStyleLoad = () => refreshActiveOverlays()

    const handleStyleData = () => {
      if (!isMapStyleReady(map)) return
      if (activeDayNightRef.current && !map.getLayer(`${DAY_NIGHT_PREFIX}civil`)) {
        syncDayNight(true)
      }
      if (
        activeBrightnessRef.current < MAX_BRIGHTNESS &&
        !map.getLayer(BRIGHTNESS_LAYER_ID)
      ) {
        syncBrightness(activeBrightnessRef.current)
      }
    }

    if (isMapStyleReady(map)) {
      refreshActiveOverlays()
    }

    map.on('load', handleStyleLoad)
    map.on('style.load', handleStyleLoad)
    map.on('styledata', handleStyleData)

    return () => {
      map.off('load', handleStyleLoad)
      map.off('style.load', handleStyleLoad)
      map.off('styledata', handleStyleData)
    }
  }, [map, refreshActiveOverlays, syncDayNight, syncBrightness])

  useEffect(() => {
    if (!map || !isMapStyleReady(map)) return
    syncBrightness(activeBrightness)
  }, [map, activeBrightness, activeLayerId, syncBrightness])

  useEffect(() => {
    if (!map) return
    if (isMapStyleReady(map)) {
      syncDayNight(activeDayNight)
    }
    if (!activeDayNight) return

    const intervalId = window.setInterval(() => {
      if (isMapStyleReady(map)) {
        syncDayNight(true)
      }
    }, 60_000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [map, activeDayNight, activeLayerId, syncDayNight])

  // Apply default uncontrolled basemap style once
  useEffect(() => {
    if (!map || appliedDefaultRef.current || controlledLayerId !== undefined) {
      return
    }
    if (!defaultId) return

    const layerToApply = effectiveLayers.find((l) => l.id === defaultId)
    if (!layerToApply) return

    appliedDefaultRef.current = true
    const applyDefaultStyle = () => {
      try {
        map.setStyle(layerToApply.style)
      } catch (err) {
        console.warn('Could not apply default basemap style:', err)
      }
    }

    if (map.loaded() || isMapStyleReady(map)) {
      applyDefaultStyle()
    } else {
      map.once('load', applyDefaultStyle)
    }
  }, [map, defaultId, effectiveLayers, controlledLayerId])

  return {
    applyOverlay,
    removeOverlay,
    updateOverlayOpacity,
    syncBrightness,
    syncDayNight,
    activeOverlayIdsRef,
  }
}
