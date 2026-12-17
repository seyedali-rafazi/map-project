import { useEffect, useRef } from 'react'
import type { Feature } from 'geojson'
import type { Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl'
import { buildRectRing, roundCoord, type LngLatTuple } from '../core/mapUtils'
import {
  calculateDistanceKm,
  calculatePolygonAreaSqM,
  createGeoJSONCircle,
} from '../utils/geoCalculations'
import {
  ensureFilterDraftLayers,
  syncCommittedFilterShape,
  updateFilterDraftData,
} from './filterShapeLayers'

export type FilterShapeTool = 'circle' | 'rectangle' | 'polygon'
export type FilterShapeOperator = 'within' | 'outside'

export interface FilterDrawnShape {
  id: string
  name: string
  tool: FilterShapeTool
  center?: LngLatTuple
  radiusKm?: number
  bounds?: [LngLatTuple, LngLatTuple]
  ring: LngLatTuple[]
  areaSqKm?: number
  geometry: {
    type: 'Polygon'
    coordinates: LngLatTuple[][]
  }
}

export interface UseFilterShapeDrawOptions {
  map: MapLibreMap | null
  drawMode: FilterShapeTool | null
  onDrawModeChange: (mode: FilterShapeTool | null) => void
  shape: FilterDrawnShape | null
  shapeOperator: FilterShapeOperator
  onShapeComplete: (shape: FilterDrawnShape) => void
  theme: string
}

export function useFilterShapeDraw({
  map,
  drawMode,
  onDrawModeChange,
  shape,
  shapeOperator,
  onShapeComplete,
  theme,
}: UseFilterShapeDrawOptions): void {
  const drawModeRef = useRef(drawMode)
  drawModeRef.current = drawMode

  const onDrawModeChangeRef = useRef(onDrawModeChange)
  onDrawModeChangeRef.current = onDrawModeChange

  const onShapeCompleteRef = useRef(onShapeComplete)
  onShapeCompleteRef.current = onShapeComplete

  const anchorRef = useRef<LngLatTuple | null>(null)
  const verticesRef = useRef<LngLatTuple[]>([])
  const hoverRef = useRef<LngLatTuple | null>(null)

  const shapeRef = useRef(shape)
  shapeRef.current = shape

  const shapeOperatorRef = useRef(shapeOperator)
  shapeOperatorRef.current = shapeOperator

  // Render committed filter shape (green dashed = Inside, red dashed = Exclude)
  useEffect(() => {
    if (!map) return

    const sync = () =>
      syncCommittedFilterShape(map, shapeRef.current, shapeOperatorRef.current)

    sync()
    map.on('load', sync)
    map.on('style.load', sync)
    map.on('styledata', sync)

    return () => {
      map.off('load', sync)
      map.off('style.load', sync)
      map.off('styledata', sync)
    }
  }, [map, shape, shapeOperator, theme])

  // Direct interactive drawing for Filter shapes
  useEffect(() => {
    if (!map) return

    const clearDraft = () => {
      anchorRef.current = null
      verticesRef.current = []
      hoverRef.current = null
      updateFilterDraftData(map, [], [])
    }

    const finalizePolygon = (rawVertices: LngLatTuple[]) => {
      if (rawVertices.length < 3) {
        clearDraft()
        onDrawModeChangeRef.current(null)
        return
      }
      const closed: LngLatTuple[] = [...rawVertices, rawVertices[0]]
      const areaSqKm = parseFloat(
        (calculatePolygonAreaSqM(rawVertices) / 1_000_000).toFixed(2)
      )
      clearDraft()
      onShapeCompleteRef.current({
        id: `filter-polygon-${Date.now()}`,
        name: 'Polygon',
        tool: 'polygon',
        ring: closed,
        areaSqKm,
        geometry: { type: 'Polygon', coordinates: [closed] },
      })
      onDrawModeChangeRef.current(null)
    }

    if (!drawMode) {
      clearDraft()
      const canvas = map.getCanvas()
      if (canvas && canvas.style.cursor === 'crosshair') {
        canvas.style.cursor = ''
      }
      return
    }

    ensureFilterDraftLayers(map)
    const canvas = map.getCanvas()
    if (canvas) canvas.style.cursor = 'crosshair'

    const wasDblClickEnabled = map.doubleClickZoom?.isEnabled() ?? true
    if (drawMode === 'polygon' && wasDblClickEnabled) {
      map.doubleClickZoom.disable()
    }

    const renderPolygonDraft = () => {
      const verts = verticesRef.current
      const hover = hoverRef.current
      const pts = hover ? [...verts, hover] : [...verts]
      const features: Feature[] = []

      if (pts.length >= 3) {
        features.push({
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [[...pts, pts[0]]] },
          properties: {},
        })
      } else if (pts.length === 2) {
        features.push({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: pts },
          properties: {},
        })
      }
      updateFilterDraftData(map, features, verts)
    }

    const handleClick = (e: MapMouseEvent) => {
      const mode = drawModeRef.current
      if (!mode) return
      const pt = roundCoord(e.lngLat.lng, e.lngLat.lat)

      if (mode === 'circle') {
        if (!anchorRef.current) {
          anchorRef.current = pt
          updateFilterDraftData(map, [], [pt])
        } else {
          const center = anchorRef.current
          const radiusKm = Math.max(
            0.5,
            parseFloat(calculateDistanceKm(center, pt).toFixed(2))
          )
          const ring = createGeoJSONCircle(center, radiusKm)
          clearDraft()
          onShapeCompleteRef.current({
            id: `filter-circle-${Date.now()}`,
            name: 'Circle',
            tool: 'circle',
            center,
            radiusKm,
            areaSqKm: parseFloat((Math.PI * radiusKm * radiusKm).toFixed(2)),
            ring,
            geometry: { type: 'Polygon', coordinates: [ring] },
          })
          onDrawModeChangeRef.current(null)
        }
        return
      }

      if (mode === 'rectangle') {
        if (!anchorRef.current) {
          anchorRef.current = pt
          updateFilterDraftData(map, [], [pt])
        } else {
          const p1 = anchorRef.current
          const p2 = pt
          const ring = buildRectRing(p1, p2)
          const bounds: [LngLatTuple, LngLatTuple] = [
            [Math.min(p1[0], p2[0]), Math.min(p1[1], p2[1])],
            [Math.max(p1[0], p2[0]), Math.max(p1[1], p2[1])],
          ]
          const areaSqKm = parseFloat(
            (calculatePolygonAreaSqM(ring) / 1_000_000).toFixed(2)
          )
          clearDraft()
          onShapeCompleteRef.current({
            id: `filter-rectangle-${Date.now()}`,
            name: 'Rectangle',
            tool: 'rectangle',
            bounds,
            ring,
            areaSqKm,
            geometry: { type: 'Polygon', coordinates: [ring] },
          })
          onDrawModeChangeRef.current(null)
        }
        return
      }

      if (mode === 'polygon') {
        if (verticesRef.current.length >= 3) {
          const firstScreen = map.project(verticesRef.current[0])
          if (
            Math.hypot(firstScreen.x - e.point.x, firstScreen.y - e.point.y) <= 14
          ) {
            finalizePolygon(verticesRef.current)
            return
          }
        }

        const last = verticesRef.current[verticesRef.current.length - 1]
        if (
          last &&
          Math.abs(last[0] - pt[0]) < 1e-6 &&
          Math.abs(last[1] - pt[1]) < 1e-6
        ) {
          return
        }

        verticesRef.current = [...verticesRef.current, pt]
        renderPolygonDraft()
      }
    }

    const handleMouseMove = (e: MapMouseEvent) => {
      const mode = drawModeRef.current
      if (!mode) return
      const hover: LngLatTuple = [e.lngLat.lng, e.lngLat.lat]

      if (mode === 'circle' && anchorRef.current) {
        const radiusKm = Math.max(0.5, calculateDistanceKm(anchorRef.current, hover))
        const ring = createGeoJSONCircle(anchorRef.current, radiusKm)
        updateFilterDraftData(
          map,
          [
            {
              type: 'Feature',
              geometry: { type: 'Polygon', coordinates: [ring] },
              properties: {},
            },
          ],
          [anchorRef.current]
        )
        return
      }

      if (mode === 'rectangle' && anchorRef.current) {
        const ring = buildRectRing(anchorRef.current, hover)
        updateFilterDraftData(
          map,
          [
            {
              type: 'Feature',
              geometry: { type: 'Polygon', coordinates: [ring] },
              properties: {},
            },
          ],
          [anchorRef.current]
        )
        return
      }

      if (mode === 'polygon' && verticesRef.current.length > 0) {
        hoverRef.current = hover
        renderPolygonDraft()
      }
    }

    const handleDblClick = (e: MapMouseEvent) => {
      if (drawModeRef.current === 'polygon') {
        e.preventDefault()
        finalizePolygon(verticesRef.current)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearDraft()
        onDrawModeChangeRef.current(null)
      } else if (
        e.key === 'Enter' &&
        drawModeRef.current === 'polygon' &&
        verticesRef.current.length >= 3
      ) {
        finalizePolygon(verticesRef.current)
      }
    }

    map.on('click', handleClick)
    map.on('mousemove', handleMouseMove)
    map.on('dblclick', handleDblClick)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      map.off('click', handleClick)
      map.off('mousemove', handleMouseMove)
      map.off('dblclick', handleDblClick)
      window.removeEventListener('keydown', handleKeyDown)
      clearDraft()
      if (canvas) canvas.style.cursor = ''
      if (drawMode === 'polygon' && wasDblClickEnabled) {
        map.doubleClickZoom.enable()
      }
    }
  }, [map, drawMode])
}
