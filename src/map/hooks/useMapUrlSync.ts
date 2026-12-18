import { useEffect, useRef } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import type { MapProjectionMode, ThemeId } from '../core/mapTypes'

export interface InitialMapUrlState {
  center?: [number, number]
  zoom?: number
  pitch?: number
  bearing?: number
  theme?: ThemeId
  projection?: MapProjectionMode
}

function isValidTheme(val: string | null): val is ThemeId {
  return val === 'osm' || val === 'dark' || val === 'blueprint'
}

function isValidProjection(val: string | null): val is MapProjectionMode {
  return val === 'mercator' || val === 'globe'
}

/**
 * Synchronously parses map view state from the current URL query parameters.
 * Supported params: lat, lng, z, theme, proj.
 */
export function parseInitialMapUrlParams(): InitialMapUrlState {
  if (typeof window === 'undefined') return {}

  const params = new URLSearchParams(window.location.search)
  const result: InitialMapUrlState = {}

  const latStr = params.get('lat')
  const lngStr = params.get('lng')
  if (latStr !== null && lngStr !== null) {
    const lat = Number(latStr)
    const lng = Number(lngStr)
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    ) {
      result.center = [lng, lat]
    }
  }

  const zStr = params.get('z')
  if (zStr !== null) {
    const z = Number(zStr)
    if (Number.isFinite(z) && z >= 0 && z <= 22) {
      result.zoom = z
    }
  }

  const pitchStr = params.get('pitch')
  if (pitchStr !== null) {
    const pitch = Number(pitchStr)
    if (Number.isFinite(pitch) && pitch >= 0 && pitch <= 85) {
      result.pitch = pitch
    }
  }

  const bearingStr = params.get('bearing')
  if (bearingStr !== null) {
    const bearing = Number(bearingStr)
    if (Number.isFinite(bearing) && bearing >= -180 && bearing <= 180) {
      result.bearing = bearing
    }
  }

  const theme = params.get('theme')
  if (isValidTheme(theme)) {
    result.theme = theme
  }

  const proj = params.get('proj')
  if (isValidProjection(proj)) {
    result.projection = proj
  }

  return result
}

export interface UseMapUrlSyncOptions {
  map: MapLibreMap | null
  theme: ThemeId
  projection: MapProjectionMode
  onApplyUrlTheme?: (theme: ThemeId) => void
  onApplyUrlProjection?: (projection: MapProjectionMode) => void
}

/**
 * Keeps map center, zoom, theme, and projection synchronized with URL query params.
 */
export function useMapUrlSync({
  map,
  theme,
  projection,
  onApplyUrlTheme,
  onApplyUrlProjection,
}: UseMapUrlSyncOptions): void {
  const hydratedRef = useRef(false)
  const themeRef = useRef(theme)
  themeRef.current = theme
  const projectionRef = useRef(projection)
  projectionRef.current = projection

  // Apply theme/projection from URL once on startup (overrides persisted localStorage)
  useEffect(() => {
    if (hydratedRef.current) return
    hydratedRef.current = true
    const parsed = parseInitialMapUrlParams()
    if (parsed.theme && parsed.theme !== theme) {
      onApplyUrlTheme?.(parsed.theme)
    }
    if (parsed.projection && parsed.projection !== projection) {
      onApplyUrlProjection?.(parsed.projection)
    }
    // Intentionally run once after mount/rehydration
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync map view + theme + projection to URL on moveend/zoomend or settings change
  useEffect(() => {
    if (!map) return

    let timerId: number | null = null

    const writeUrl = () => {
      try {
        const center = map.getCenter()
        const zoom = map.getZoom()
        if (
          !center ||
          !Number.isFinite(center.lat) ||
          !Number.isFinite(center.lng) ||
          !Number.isFinite(zoom)
        ) {
          return
        }

        const url = new URL(window.location.href)
        url.searchParams.set('lat', center.lat.toFixed(4))
        url.searchParams.set('lng', center.lng.toFixed(4))
        url.searchParams.set('z', zoom.toFixed(2))

        const pitch = map.getPitch()
        if (Number.isFinite(pitch) && pitch >= 0.5) {
          url.searchParams.set('pitch', pitch.toFixed(1))
        } else {
          url.searchParams.delete('pitch')
        }

        const bearing = map.getBearing()
        if (Number.isFinite(bearing) && Math.abs(bearing) >= 0.5) {
          url.searchParams.set('bearing', bearing.toFixed(1))
        } else {
          url.searchParams.delete('bearing')
        }

        url.searchParams.set('theme', themeRef.current)
        url.searchParams.set('proj', projectionRef.current)

        const nextHref = `${url.pathname}${url.search}${url.hash}`
        const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`
        if (nextHref !== currentHref) {
          window.history.replaceState(null, '', nextHref)
        }
      } catch {
        // Ignore history errors in restricted frames
      }
    }

    const scheduleWrite = () => {
      if (timerId !== null) window.clearTimeout(timerId)
      timerId = window.setTimeout(() => {
        timerId = null
        writeUrl()
      }, 320)
    }

    scheduleWrite()
    map.on('moveend', scheduleWrite)
    map.on('zoomend', scheduleWrite)

    return () => {
      if (timerId !== null) window.clearTimeout(timerId)
      map.off('moveend', scheduleWrite)
      map.off('zoomend', scheduleWrite)
    }
  }, [map, theme, projection])
}
