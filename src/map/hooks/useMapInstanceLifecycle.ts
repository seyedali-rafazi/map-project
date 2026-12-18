import { useEffect, useRef, useState, type RefObject } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { createMapStyle } from '../core/mapStyle'
import type { MapProjectionMode, ThemeId } from '../core/mapTypes'

maplibregl.setWorkerUrl(workerUrl)

export interface UseMapInstanceLifecycleOptions {
  containerRef: RefObject<HTMLDivElement | null>
  theme: ThemeId
  projection: MapProjectionMode
  serverUrl: string
  initialCenter?: [number, number]
  initialZoom?: number
  initialPitch?: number
  initialBearing?: number
}

export function useMapInstanceLifecycle({
  containerRef,
  theme,
  projection,
  serverUrl,
  initialCenter = [51.389, 35.689],
  initialZoom = 4.5,
  initialPitch = 0,
  initialBearing = 0,
}: UseMapInstanceLifecycleOptions): maplibregl.Map | null {
  const mapRef = useRef<maplibregl.Map | null>(null)
  const isFirstThemeRef = useRef(true)
  const projectionRef = useRef<MapProjectionMode>(projection)
  projectionRef.current = projection
  const [mapInstance, setMapInstance] = useState<maplibregl.Map | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const initialStyle = createMapStyle({
      themeKey: theme,
      serverUrl,
      projection: projectionRef.current,
    })

    const map = new maplibregl.Map({
      container,
      style: initialStyle,
      center: initialCenter,
      zoom: initialZoom,
      pitch: initialPitch,
      bearing: initialBearing,
      maxPitch: 75,
      dragRotate: true,
      pitchWithRotate: true,
      touchPitch: true,
      touchZoomRotate: true,
      keyboard: true,
      attributionControl: false,
      canvasContextAttributes: {
        preserveDrawingBuffer: true,
        antialias: true,
      },
    })

    mapRef.current = map
    setMapInstance(map)

    map.on('error', (e) => {
      console.warn('MapLibre event:', e.error?.message || e)
    })

    return () => {
      mapRef.current = null
      setMapInstance(null)
      map.remove()
    }
    // Map instance is intentionally created once per mount; theme/projection updates happen in-place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!mapRef.current) return
    if (isFirstThemeRef.current) {
      isFirstThemeRef.current = false
      return
    }
    const newStyle = createMapStyle({
      themeKey: theme,
      serverUrl,
      projection: projectionRef.current,
    })
    mapRef.current.setStyle(newStyle)
  }, [theme, serverUrl])

  return mapInstance
}
