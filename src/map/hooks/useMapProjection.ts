import { useEffect, useRef, type RefObject } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { FLAT_SKY_SPEC, GLOBE_SKY_SPEC } from '../core/mapStyle'
import type { MapProjectionMode } from '../core/mapTypes'
import { getIdealGlobeZoom, isMapStyleReady } from '../core/mapUtils'

export function useMapProjection(
  map: MapLibreMap | null,
  containerRef: RefObject<HTMLDivElement | null>,
  projection: MapProjectionMode
): void {
  const isFirstProjectionRef = useRef(true)
  const prevFlatZoomRef = useRef<number | null>(null)

  useEffect(() => {
    if (!map) return

    const isGlobe = projection === 'globe'

    const applyProjectionState = () => {
      try {
        map.setProjection({ type: isGlobe ? 'globe' : 'mercator' })
        map.setSky(isGlobe ? GLOBE_SKY_SPEC : FLAT_SKY_SPEC)
      } catch {
        // Style might still be initializing; style.load listener re-applies cleanly
      }

      if (isGlobe) {
        map.dragRotate?.enable()
        map.touchPitch?.enable()
      } else {
        map.dragRotate?.disable()
        map.touchPitch?.disable()
      }
    }

    if (isMapStyleReady(map)) {
      applyProjectionState()
    }
    map.on('style.load', applyProjectionState)

    if (isFirstProjectionRef.current) {
      isFirstProjectionRef.current = false
    } else if (isGlobe) {
      const currentZoom = map.getZoom()
      prevFlatZoomRef.current = currentZoom
      const idealZoom = getIdealGlobeZoom(containerRef.current)
      if (currentZoom > idealZoom + 0.35) {
        map.easeTo({
          zoom: idealZoom,
          pitch: 0,
          bearing: 0,
          duration: 900,
          essential: true,
        })
      }
    } else {
      const currentZoom = map.getZoom()
      const restoreZoom = Math.max(4.5, prevFlatZoomRef.current ?? 4.5)
      if (currentZoom < 3.2 || map.getPitch() !== 0 || map.getBearing() !== 0) {
        map.easeTo({
          zoom: currentZoom < 3.2 ? restoreZoom : currentZoom,
          pitch: 0,
          bearing: 0,
          duration: 750,
          essential: true,
        })
      }
    }

    return () => {
      map.off('style.load', applyProjectionState)
    }
  }, [map, containerRef, projection])
}
