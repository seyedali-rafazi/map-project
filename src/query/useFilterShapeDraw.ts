import { useEffect, useRef } from 'react'
import type { GeoJSONSource, Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl'
import {
  calculateDistanceKm,
  calculatePolygonAreaSqM,
  createGeoJSONCircle,
} from '../map-tools/utils/geoCalculations'
import { isMapStyleReady } from '../layers/syncMockLayers'
import type {
  DrawnShapeItem,
  SpatialOperator,
  SpatialShapeType,
} from './queryTypes'

const DRAFT_SOURCE_ID = 'ase-filter-draft-source'
const DRAFT_FILL_ID = 'ase-filter-draft-fill'
const DRAFT_OUTLINE_ID = 'ase-filter-draft-outline'
const DRAFT_POINTS_SOURCE_ID = 'ase-filter-draft-points-source'
const DRAFT_POINTS_LAYER_ID = 'ase-filter-draft-points-layer'

const SHAPE_SOURCE_ID = 'ase-query-spatial-source'
const SHAPE_FILL_ID = 'ase-query-spatial-fill'
const SHAPE_OUTLINE_ID = 'ase-query-spatial-outline'

interface UseFilterShapeDrawOptions {
  map: MapLibreMap | null
  drawMode: SpatialShapeType | null
  onDrawModeChange: (mode: SpatialShapeType | null) => void
  shape: DrawnShapeItem | null
  shapeOperator: SpatialOperator
  onShapeComplete: (shape: DrawnShapeItem) => void
  theme: string
}

function buildRectRing(
  p1: [number, number],
  p2: [number, number]
): [number, number][] {
  const [lng1, lat1] = p1
  const [lng2, lat2] = p2
  return [
    [lng1, lat1],
    [lng2, lat1],
    [lng2, lat2],
    [lng1, lat2],
    [lng1, lat1],
  ]
}

function roundCoord(lng: number, lat: number): [number, number] {
  return [parseFloat(lng.toFixed(5)), parseFloat(lat.toFixed(5))]
}

function setSourceData(
  map: MapLibreMap,
  sourceId: string,
  data: GeoJSON.FeatureCollection
) {
  const src = map.getSource(sourceId) as GeoJSONSource | undefined
  if (src && typeof src.setData === 'function') {
    src.setData(data)
  } else if (!src) {
    map.addSource(sourceId, { type: 'geojson', data })
  }
}

export function useFilterShapeDraw({
  map,
  drawMode,
  onDrawModeChange,
  shape,
  shapeOperator,
  onShapeComplete,
  theme,
}: UseFilterShapeDrawOptions) {
  const drawModeRef = useRef(drawMode)
  drawModeRef.current = drawMode

  const onDrawModeChangeRef = useRef(onDrawModeChange)
  onDrawModeChangeRef.current = onDrawModeChange

  const onShapeCompleteRef = useRef(onShapeComplete)
  onShapeCompleteRef.current = onShapeComplete

  const anchorRef = useRef<[number, number] | null>(null)
  const verticesRef = useRef<[number, number][]>([])
  const hoverRef = useRef<[number, number] | null>(null)

  const shapeRef = useRef(shape)
  shapeRef.current = shape

  const shapeOperatorRef = useRef(shapeOperator)
  shapeOperatorRef.current = shapeOperator

  // Render committed filter shape (green dashed = Inside, red dashed = Exclude)
  useEffect(() => {
    if (!map) return

    const syncCommittedShape = () => {
      if (!isMapStyleReady(map)) return

      const currentShape = shapeRef.current
      const data: GeoJSON.FeatureCollection = {
        type: 'FeatureCollection',
        features: currentShape
          ? [
              {
                type: 'Feature',
                geometry: currentShape.geometry,
                properties: {
                  id: currentShape.id,
                  operator: shapeOperatorRef.current,
                },
              },
            ]
          : [],
      }

      setSourceData(map, SHAPE_SOURCE_ID, data)

      if (!map.getLayer(SHAPE_FILL_ID)) {
        map.addLayer({
          id: SHAPE_FILL_ID,
          type: 'fill',
          source: SHAPE_SOURCE_ID,
          paint: {
            'fill-color': [
              'case',
              ['==', ['get', 'operator'], 'outside'],
              '#ef4444',
              '#10b981',
            ],
            'fill-opacity': 0.14,
          },
        })
      }

      if (!map.getLayer(SHAPE_OUTLINE_ID)) {
        map.addLayer({
          id: SHAPE_OUTLINE_ID,
          type: 'line',
          source: SHAPE_SOURCE_ID,
          paint: {
            'line-color': [
              'case',
              ['==', ['get', 'operator'], 'outside'],
              '#ef4444',
              '#10b981',
            ],
            'line-width': 2.5,
            'line-dasharray': [2.5, 1.5],
          },
        })
      }
    }

    syncCommittedShape()
    map.on('load', syncCommittedShape)
    map.on('style.load', syncCommittedShape)
    map.on('styledata', syncCommittedShape)

    return () => {
      map.off('load', syncCommittedShape)
      map.off('style.load', syncCommittedShape)
      map.off('styledata', syncCommittedShape)
    }
  }, [map, shape, shapeOperator, theme])

  // Interactive direct drawing for Filter shapes (no modals, no color pickers)
  useEffect(() => {
    if (!map) return

    const ensureDraftLayers = () => {
      if (!isMapStyleReady(map)) return

      if (!map.getSource(DRAFT_SOURCE_ID)) {
        map.addSource(DRAFT_SOURCE_ID, {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        })
      }

      if (!map.getSource(DRAFT_POINTS_SOURCE_ID)) {
        map.addSource(DRAFT_POINTS_SOURCE_ID, {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        })
      }

      if (!map.getLayer(DRAFT_FILL_ID)) {
        map.addLayer({
          id: DRAFT_FILL_ID,
          type: 'fill',
          source: DRAFT_SOURCE_ID,
          filter: ['==', ['geometry-type'], 'Polygon'],
          paint: {
            'fill-color': '#38bdf8',
            'fill-opacity': 0.16,
          },
        })
      }

      if (!map.getLayer(DRAFT_OUTLINE_ID)) {
        map.addLayer({
          id: DRAFT_OUTLINE_ID,
          type: 'line',
          source: DRAFT_SOURCE_ID,
          paint: {
            'line-color': '#38bdf8',
            'line-width': 2,
            'line-dasharray': [2, 1.5],
          },
        })
      }

      if (!map.getLayer(DRAFT_POINTS_LAYER_ID)) {
        map.addLayer({
          id: DRAFT_POINTS_LAYER_ID,
          type: 'circle',
          source: DRAFT_POINTS_SOURCE_ID,
          paint: {
            'circle-radius': 4.5,
            'circle-color': '#ffffff',
            'circle-stroke-width': 2,
            'circle-stroke-color': '#38bdf8',
          },
        })
      }
    }

    const updateDraft = (
      features: GeoJSON.Feature[],
      points: [number, number][] = []
    ) => {
      if (!isMapStyleReady(map)) return
      ensureDraftLayers()
      setSourceData(map, DRAFT_SOURCE_ID, {
        type: 'FeatureCollection',
        features,
      })
      setSourceData(map, DRAFT_POINTS_SOURCE_ID, {
        type: 'FeatureCollection',
        features: points.map((pt, idx) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: pt },
          properties: { idx },
        })),
      })
    }

    const clearDraft = () => {
      anchorRef.current = null
      verticesRef.current = []
      hoverRef.current = null
      updateDraft([], [])
    }

    const finalizePolygon = (rawVertices: [number, number][]) => {
      if (rawVertices.length < 3) {
        clearDraft()
        onDrawModeChangeRef.current(null)
        return
      }
      const closed: [number, number][] = [...rawVertices, rawVertices[0]]
      const areaSqKm = parseFloat(
        (calculatePolygonAreaSqM(rawVertices) / 1_000_000).toFixed(2)
      )
      const created: DrawnShapeItem = {
        id: `filter-polygon-${Date.now()}`,
        name: 'Polygon',
        tool: 'polygon',
        ring: closed,
        areaSqKm,
        geometry: {
          type: 'Polygon',
          coordinates: [closed],
        },
      }
      clearDraft()
      onShapeCompleteRef.current(created)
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

    ensureDraftLayers()
    const canvas = map.getCanvas()
    if (canvas) {
      canvas.style.cursor = 'crosshair'
    }

    const wasDblClickEnabled = map.doubleClickZoom?.isEnabled() ?? true
    if (drawMode === 'polygon' && wasDblClickEnabled) {
      map.doubleClickZoom.disable()
    }

    const renderPolygonDraft = () => {
      const verts = verticesRef.current
      const hover = hoverRef.current
      const pts = hover ? [...verts, hover] : [...verts]
      const features: GeoJSON.Feature[] = []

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
      updateDraft(features, verts)
    }

    const handleClick = (e: MapMouseEvent) => {
      const mode = drawModeRef.current
      if (!mode) return
      const pt = roundCoord(e.lngLat.lng, e.lngLat.lat)

      if (mode === 'circle') {
        if (!anchorRef.current) {
          anchorRef.current = pt
          updateDraft([], [pt])
        } else {
          const center = anchorRef.current
          const radiusKm = Math.max(
            0.5,
            parseFloat(calculateDistanceKm(center, pt).toFixed(2))
          )
          const ring = createGeoJSONCircle(center, radiusKm) as [number, number][]
          const created: DrawnShapeItem = {
            id: `filter-circle-${Date.now()}`,
            name: 'Circle',
            tool: 'circle',
            center,
            radiusKm,
            areaSqKm: parseFloat((Math.PI * radiusKm * radiusKm).toFixed(2)),
            ring,
            geometry: {
              type: 'Polygon',
              coordinates: [ring],
            },
          }
          clearDraft()
          onShapeCompleteRef.current(created)
          onDrawModeChangeRef.current(null)
        }
        return
      }

      if (mode === 'rectangle') {
        if (!anchorRef.current) {
          anchorRef.current = pt
          updateDraft([], [pt])
        } else {
          const p1 = anchorRef.current
          const p2 = pt
          const ring = buildRectRing(p1, p2)
          const bounds: [[number, number], [number, number]] = [
            [Math.min(p1[0], p2[0]), Math.min(p1[1], p2[1])],
            [Math.max(p1[0], p2[0]), Math.max(p1[1], p2[1])],
          ]
          const areaSqKm = parseFloat(
            (calculatePolygonAreaSqM(ring) / 1_000_000).toFixed(2)
          )
          const created: DrawnShapeItem = {
            id: `filter-rectangle-${Date.now()}`,
            name: 'Rectangle',
            tool: 'rectangle',
            bounds,
            ring,
            areaSqKm,
            geometry: {
              type: 'Polygon',
              coordinates: [ring],
            },
          }
          clearDraft()
          onShapeCompleteRef.current(created)
          onDrawModeChangeRef.current(null)
        }
        return
      }

      if (mode === 'polygon') {
        // Close polygon if user clicks near the first vertex
        if (verticesRef.current.length >= 3) {
          const firstScreen = map.project(verticesRef.current[0])
          const distPx = Math.hypot(
            firstScreen.x - e.point.x,
            firstScreen.y - e.point.y
          )
          if (distPx <= 14) {
            finalizePolygon(verticesRef.current)
            return
          }
        }

        // Ignore duplicate rapid click from dblclick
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
      const hover: [number, number] = [e.lngLat.lng, e.lngLat.lat]

      if (mode === 'circle' && anchorRef.current) {
        const radiusKm = Math.max(
          0.5,
          calculateDistanceKm(anchorRef.current, hover)
        )
        const ring = createGeoJSONCircle(anchorRef.current, radiusKm) as [
          number,
          number,
        ][]
        updateDraft(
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
        updateDraft(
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
      if (canvas) {
        canvas.style.cursor = ''
      }
      if (drawMode === 'polygon' && wasDblClickEnabled) {
        map.doubleClickZoom.enable()
      }
    }
  }, [map, drawMode])
}
