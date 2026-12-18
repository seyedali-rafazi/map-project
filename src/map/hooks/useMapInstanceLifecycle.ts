import { useEffect, useRef, useState, type RefObject } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { FLAT_SKY_SPEC, GLOBE_SKY_SPEC, createMapStyle } from '../core/mapStyle'
import type { MapProjectionMode, ThemeId } from '../core/mapTypes'

maplibregl.setWorkerUrl(workerUrl)

function createBlankStyle(projection: MapProjectionMode): maplibregl.StyleSpecification {
  const isGlobe = projection === 'globe'
  return {
    version: 8,
    name: 'MapStack Blank',
    projection: { type: isGlobe ? 'globe' : 'mercator' },
    sky: isGlobe ? GLOBE_SKY_SPEC : FLAT_SKY_SPEC,
    sources: {},
    layers: [
      {
        id: 'blank-bg',
        type: 'background',
        paint: { 'background-color': '#0b1424' },
      },
    ],
  }
}

export interface UseMapInstanceLifecycleOptions {
  containerRef: RefObject<HTMLDivElement | null>
  theme: ThemeId
  projection: MapProjectionMode
  serverUrl: string
  /** Optional dynamic basemap style from the map catalog. */
  style?: maplibregl.StyleSpecification | string
  /** Stable identifier for `style`; changing this triggers `map.setStyle`. */
  styleKey?: string
  /** When true, initializes with a blank neutral background until `style` arrives. */
  waitForDynamicStyle?: boolean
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
  style,
  styleKey,
  waitForDynamicStyle = false,
  initialCenter = [51.389, 35.689],
  initialZoom = 4.5,
  initialPitch = 0,
  initialBearing = 0,
}: UseMapInstanceLifecycleOptions): maplibregl.Map | null {
  const mapRef = useRef<maplibregl.Map | null>(null)
  const appliedStyleKeyRef = useRef<string | null>(null)
  const projectionRef = useRef<MapProjectionMode>(projection)
  projectionRef.current = projection
  const [mapInstance, setMapInstance] = useState<maplibregl.Map | null>(null)

  const resolvedStyleKey =
    style !== undefined
      ? (styleKey ?? '__dynamic__')
      : waitForDynamicStyle
        ? '__blank__'
        : `${theme}::${serverUrl}`

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const initialStyle =
      style !== undefined
        ? style
        : waitForDynamicStyle
          ? createBlankStyle(projectionRef.current)
          : createMapStyle({
              themeKey: theme,
              serverUrl,
              projection: projectionRef.current,
            })

    appliedStyleKeyRef.current = resolvedStyleKey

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
      appliedStyleKeyRef.current = null
      setMapInstance(null)
      map.remove()
    }
    // Map instance is intentionally created once per mount; style/projection updates happen in-place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!mapRef.current) return
    if (appliedStyleKeyRef.current === resolvedStyleKey) return
    if (style === undefined && waitForDynamicStyle) return

    appliedStyleKeyRef.current = resolvedStyleKey
    const nextStyle =
      style !== undefined
        ? style
        : createMapStyle({
            themeKey: theme,
            serverUrl,
            projection: projectionRef.current,
          })
    mapRef.current.setStyle(nextStyle)
  }, [resolvedStyleKey, style, theme, serverUrl, waitForDynamicStyle])

  return mapInstance
}
