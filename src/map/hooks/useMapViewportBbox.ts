import { useEffect, useRef } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { useAppDispatch } from '../../app/store/hooks'
import { setViewportBbox } from '../../features/entities'
import type { BboxTuple } from '../../features/entities/store/entitiesUi.types'

const DEBOUNCE_MS = 260
const VIEWPORT_PADDING_RATIO = 0.2
const WORLD_ZOOM_THRESHOLD = 2.2

function quantize(val: number, step: number): number {
  return Number((Math.round(val / step) * step).toFixed(3))
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val))
}

function computePaddedBbox(map: MapLibreMap): BboxTuple | null {
  try {
    const zoom = map.getZoom()
    if (!Number.isFinite(zoom) || zoom < WORLD_ZOOM_THRESHOLD) {
      return null
    }

    const bounds = map.getBounds()
    if (!bounds) return null

    let west = bounds.getWest()
    let east = bounds.getEast()
    const south = bounds.getSouth()
    const north = bounds.getNorth()

    if (
      !Number.isFinite(west) ||
      !Number.isFinite(east) ||
      !Number.isFinite(south) ||
      !Number.isFinite(north)
    ) {
      return null
    }

    const lonSpan = east - west
    const latSpan = north - south

    // When crossing the antimeridian or viewing near-global span, fall back to full longitude
    if (lonSpan < 0 || lonSpan >= 340) {
      west = -180
      east = 180
    } else {
      const lonPad = lonSpan * VIEWPORT_PADDING_RATIO
      west = clamp(west - lonPad, -180, 180)
      east = clamp(east + lonPad, -180, 180)
    }

    const latPad = latSpan * VIEWPORT_PADDING_RATIO
    const minLat = clamp(south - latPad, -85, 85)
    const maxLat = clamp(north + latPad, -85, 85)

    // Quantize to maximize TanStack Query cache hits across tiny pans
    const step = zoom >= 9 ? 0.05 : zoom >= 6 ? 0.25 : 0.5
    return [
      clamp(quantize(west, step), -180, 180),
      clamp(quantize(minLat, step), -85, 85),
      clamp(quantize(east, step), -180, 180),
      clamp(quantize(maxLat, step), -85, 85),
    ]
  } catch {
    return null
  }
}

function areBboxesEqual(a: BboxTuple | null, b: BboxTuple | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]
}

export function useMapViewportBbox(
  map: MapLibreMap | null,
  enabled: boolean
): void {
  const dispatch = useAppDispatch()
  const lastBboxRef = useRef<BboxTuple | null>(null)

  useEffect(() => {
    if (!enabled) {
      if (lastBboxRef.current !== null) {
        lastBboxRef.current = null
        dispatch(setViewportBbox(null))
      }
      return
    }

    if (!map) return

    let timerId: number | null = null

    const commitBbox = () => {
      const next = computePaddedBbox(map)
      if (!areBboxesEqual(lastBboxRef.current, next)) {
        lastBboxRef.current = next
        dispatch(setViewportBbox(next))
      }
    }

    const scheduleCommit = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId)
      }
      timerId = window.setTimeout(() => {
        timerId = null
        commitBbox()
      }, DEBOUNCE_MS)
    }

    commitBbox()
    map.on('moveend', scheduleCommit)
    map.on('zoomend', scheduleCommit)
    map.on('load', commitBbox)

    return () => {
      if (timerId !== null) {
        window.clearTimeout(timerId)
      }
      map.off('moveend', scheduleCommit)
      map.off('zoomend', scheduleCommit)
      map.off('load', commitBbox)
    }
  }, [map, enabled, dispatch])
}
