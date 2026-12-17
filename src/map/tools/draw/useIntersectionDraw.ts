import { useCallback, useEffect, useRef, useState } from 'react'
import type { MapMouseEvent } from 'maplibre-gl'
import i18n from '../../../i18n'
import { toast } from '../../../shared/components/ui/Toast'
import { useMapInstance } from '../../core/MapInstanceContext'
import {
  isMapStyleReady,
  roundCoord,
  setGeoJsonSource,
  type LngLatTuple,
} from '../../core/mapUtils'
import {
  calculateLineDistanceKm,
  findLineIntersections,
  findPolylineSelfIntersections,
} from '../../utils/geoCalculations'
import { useDrawLayers } from '../context/DrawLayersContext'
import { useLayerVisibility } from '../context/LayerVisibilityContext'
import { useExclusiveTool, useMapTool } from '../context/MapToolContext'
import type { DrawnLayerItem } from '../types/mapTools.types'

const ELEVATED_LAYERS = [
  'custom-draw-lines-layer',
  'draft-intersection-layer',
  'draft-intersection-handles-layer',
  'intersection-points-pulse',
  'intersection-points-halo',
  'intersection-points-layer',
  'intersection-points-center',
] as const

export function useIntersectionDraw() {
  const [isIntersectMode, setIsIntersectMode] = useExclusiveTool('intersection')
  const { onDrawEnd } = useMapTool()
  const { isToolVisible } = useLayerVisibility()
  const { addDrawnLayer, removeDrawnLayer, drawnLayers, isEraserMode } =
    useDrawLayers()
  const map = useMapInstance()

  const [intersections, setIntersections] = useState<LngLatTuple[]>([])
  const [hasEnoughPoints, setHasEnoughPoints] = useState(false)

  const currentLineCoordsRef = useRef<LngLatTuple[]>([])
  const hoverCoordRef = useRef<LngLatTuple | null>(null)
  const isIntersectModeRef = useRef(isIntersectMode)
  isIntersectModeRef.current = isIntersectMode
  const isEraserModeRef = useRef(isEraserMode)
  isEraserModeRef.current = isEraserMode

  const bringLayersToFront = useCallback(() => {
    if (!map || !isMapStyleReady(map)) return
    ELEVATED_LAYERS.forEach((layerId) => {
      try {
        if (map.getLayer(layerId)) map.moveLayer(layerId)
      } catch {
        // Ignore
      }
    })
  }, [map])

  const initMapLayers = useCallback(() => {
    if (!map || !isMapStyleReady(map)) return

    if (!map.getSource('draft-intersection-source')) {
      map.addSource('draft-intersection-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('draft-intersection-layer')) {
      map.addLayer({
        id: 'draft-intersection-layer',
        type: 'line',
        source: 'draft-intersection-source',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
          visibility: 'visible',
        },
        paint: {
          'line-color': '#ff9500',
          'line-width': 4,
          'line-opacity': 0.95,
          'line-dasharray': [3, 2],
        },
      })
    }

    if (!map.getSource('draft-intersection-handles-source')) {
      map.addSource('draft-intersection-handles-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('draft-intersection-handles-layer')) {
      map.addLayer({
        id: 'draft-intersection-handles-layer',
        type: 'circle',
        source: 'draft-intersection-handles-source',
        layout: { visibility: 'visible' },
        paint: {
          'circle-radius': 5.5,
          'circle-color': '#ffffff',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ff9500',
        },
      })
    }

    if (!map.getSource('intersection-points-source')) {
      map.addSource('intersection-points-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    const vis = isToolVisible('intersection') ? 'visible' : 'none'

    if (!map.getLayer('intersection-points-pulse')) {
      map.addLayer({
        id: 'intersection-points-pulse',
        type: 'circle',
        source: 'intersection-points-source',
        layout: { visibility: vis },
        paint: {
          'circle-radius': 18,
          'circle-color': '#ef4444',
          'circle-opacity': 0.25,
        },
      })
    }

    if (!map.getLayer('intersection-points-halo')) {
      map.addLayer({
        id: 'intersection-points-halo',
        type: 'circle',
        source: 'intersection-points-source',
        layout: { visibility: vis },
        paint: {
          'circle-radius': 11,
          'circle-color': '#ef4444',
          'circle-opacity': 0.45,
        },
      })
    }

    if (!map.getLayer('intersection-points-layer')) {
      map.addLayer({
        id: 'intersection-points-layer',
        type: 'circle',
        source: 'intersection-points-source',
        layout: { visibility: vis },
        paint: {
          'circle-radius': 7.5,
          'circle-color': '#ef4444',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      })
    }

    if (!map.getLayer('intersection-points-center')) {
      map.addLayer({
        id: 'intersection-points-center',
        type: 'circle',
        source: 'intersection-points-source',
        layout: { visibility: vis },
        paint: { 'circle-radius': 2.5, 'circle-color': '#ffffff' },
      })
    }

    bringLayersToFront()
  }, [map, isToolVisible, bringLayersToFront])

  const updateDraftSources = useCallback(
    (liveCoords?: LngLatTuple[]) => {
      if (!map || !isMapStyleReady(map)) return
      initMapLayers()

      const coordsToDraw =
        liveCoords ??
        (hoverCoordRef.current && currentLineCoordsRef.current.length > 0
          ? [...currentLineCoordsRef.current, hoverCoordRef.current]
          : currentLineCoordsRef.current)

      setGeoJsonSource(map, 'draft-intersection-source', {
        type: 'FeatureCollection',
        features:
          coordsToDraw.length > 1
            ? [
                {
                  type: 'Feature',
                  geometry: { type: 'LineString', coordinates: coordsToDraw },
                  properties: {},
                },
              ]
            : [],
      })

      setGeoJsonSource(map, 'draft-intersection-handles-source', {
        type: 'FeatureCollection',
        features: currentLineCoordsRef.current.map((pt, idx) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: pt },
          properties: { index: idx },
        })),
      })

      try {
        if (map.getLayer('draft-intersection-layer')) {
          map.moveLayer('draft-intersection-layer')
        }
        if (map.getLayer('draft-intersection-handles-layer')) {
          map.moveLayer('draft-intersection-handles-layer')
        }
        map.triggerRepaint()
      } catch {
        // Ignore
      }
    },
    [map, initMapLayers]
  )

  const calculateIntersections = useCallback(
    (layersList: DrawnLayerItem[] = drawnLayers): LngLatTuple[] => {
      const allLines: LngLatTuple[][] = []
      layersList
        .filter(
          (l) =>
            (l.tool === 'line' ||
              l.tool === 'freedraw' ||
              l.tool === 'intersection') &&
            Array.isArray(l.coordinates) &&
            (l.coordinates as LngLatTuple[]).length >= 2 &&
            l.visible !== false
        )
        .forEach((l) => allLines.push(l.coordinates as LngLatTuple[]))

      const found: LngLatTuple[] = []
      const pushUnique = (pt: LngLatTuple) => {
        if (!found.some((p) => Math.hypot(p[0] - pt[0], p[1] - pt[1]) < 1e-5)) {
          found.push(pt)
        }
      }

      for (let i = 0; i < allLines.length; i++) {
        findPolylineSelfIntersections(allLines[i]).forEach(pushUnique)
      }
      for (let i = 0; i < allLines.length; i++) {
        for (let j = i + 1; j < allLines.length; j++) {
          findLineIntersections(allLines[i], allLines[j]).forEach(pushUnique)
        }
      }

      return found
    },
    [drawnLayers]
  )

  const updateSources = useCallback(() => {
    if (!map || !isMapStyleReady(map)) return
    initMapLayers()

    const pts = calculateIntersections()
    setIntersections(pts)

    setGeoJsonSource(map, 'intersection-points-source', {
      type: 'FeatureCollection',
      features: pts.map((pt, idx) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: pt },
        properties: {
          id: `intersection-point-${idx}`,
          index: idx,
          lng: pt[0],
          lat: pt[1],
        },
      })),
    })
    bringLayersToFront()
  }, [map, initMapLayers, calculateIntersections, bringLayersToFront])

  useEffect(() => {
    updateSources()
  }, [drawnLayers, updateSources])

  const handleFinishDrawing = useCallback(() => {
    if (currentLineCoordsRef.current.length >= 2) {
      const coords = [...currentLineCoordsRef.current]
      const dist = calculateLineDistanceKm(coords)
      const lineId = `intersection-line-${Date.now()}`
      const lineCount =
        drawnLayers.filter(
          (l) => l.tool === 'line' || l.tool === 'intersection'
        ).length + 1

      const newLayer: DrawnLayerItem = {
        id: lineId,
        name: `Intersection Line ${lineCount}`,
        tool: 'line',
        visible: true,
        coordinates: coords,
        metrics: { distanceKm: parseFloat(dist.toFixed(2)) },
        properties: {
          id: lineId,
          name: `Intersection Line ${lineCount}`,
          color: '#4f46e5',
          width: 3.5,
          opacity: 1,
          isIntersectionLine: true,
        },
        feature: {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: coords },
          properties: { id: lineId, name: `Intersection Line ${lineCount}` },
        },
        createdAt: Date.now(),
      }

      addDrawnLayer(newLayer)
      currentLineCoordsRef.current = []
      hoverCoordRef.current = null
      setHasEnoughPoints(false)
      updateDraftSources([])

      const pts = calculateIntersections([...drawnLayers, newLayer])
      if (pts.length > 0) {
        toast.success(i18n.t('mapTools.intersection.foundToast', { count: pts.length }))
        onDrawEnd?.({
          id: lineId,
          tool: 'intersection',
          feature: {
            type: 'Feature',
            geometry: { type: 'MultiPoint', coordinates: pts },
            properties: { count: pts.length },
          },
          coordinates: pts,
          properties: { count: pts.length },
          metrics: { pointCount: pts.length },
        })
      } else {
        toast.info(i18n.t('mapTools.intersection.noCrossingToast'))
      }
    } else {
      currentLineCoordsRef.current = []
      hoverCoordRef.current = null
      setHasEnoughPoints(false)
      updateDraftSources([])
    }
  }, [
    addDrawnLayer,
    drawnLayers,
    updateDraftSources,
    calculateIntersections,
    onDrawEnd,
  ])

  const handleCancelLine = () => {
    currentLineCoordsRef.current = []
    hoverCoordRef.current = null
    setHasEnoughPoints(false)
    updateDraftSources([])
    toast.info(i18n.t('mapTools.intersection.cancelledToast'))
  }

  useEffect(() => {
    isIntersectModeRef.current = isIntersectMode
    if (!map?.getCanvas()) return

    if (isIntersectMode) {
      map.getCanvas().style.cursor = 'crosshair'
    } else {
      map.getCanvas().style.cursor = ''
      currentLineCoordsRef.current = []
      hoverCoordRef.current = null
      setHasEnoughPoints(false)
      updateDraftSources([])
    }
  }, [isIntersectMode, map, updateDraftSources])

  useEffect(() => {
    if (!map) return

    const onStyleLoad = () => {
      initMapLayers()
      updateSources()
      if (currentLineCoordsRef.current.length === 0) updateDraftSources([])
      bringLayersToFront()
    }

    if (isMapStyleReady(map)) {
      initMapLayers()
      updateSources()
    }

    map.on('load', onStyleLoad)
    map.on('style.load', onStyleLoad)

    const handleMapClick = (e: MapMouseEvent) => {
      if (isEraserModeRef.current || !isIntersectModeRef.current) return
      currentLineCoordsRef.current.push(roundCoord(e.lngLat.lng, e.lngLat.lat))
      if (currentLineCoordsRef.current.length >= 2) setHasEnoughPoints(true)
      updateDraftSources()
    }

    const handleMouseMove = (e: MapMouseEvent) => {
      if (!isIntersectModeRef.current || currentLineCoordsRef.current.length === 0)
        return
      hoverCoordRef.current = [e.lngLat.lng, e.lngLat.lat]
      updateDraftSources([...currentLineCoordsRef.current, hoverCoordRef.current])
    }

    const handleDblClick = (e: MapMouseEvent) => {
      if (isIntersectModeRef.current) {
        e.preventDefault()
        handleFinishDrawing()
      }
    }

    map.on('click', handleMapClick)
    map.on('mousemove', handleMouseMove)
    map.on('dblclick', handleDblClick)

    return () => {
      map.off('load', onStyleLoad)
      map.off('style.load', onStyleLoad)
      map.off('click', handleMapClick)
      map.off('mousemove', handleMouseMove)
      map.off('dblclick', handleDblClick)
    }
  }, [
    map,
    initMapLayers,
    updateSources,
    updateDraftSources,
    handleFinishDrawing,
    bringLayersToFront,
  ])

  const clearAll = () => {
    currentLineCoordsRef.current = []
    hoverCoordRef.current = null
    setHasEnoughPoints(false)
    updateDraftSources([])

    drawnLayers
      .filter(
        (l) =>
          Boolean(l.properties?.isIntersectionLine) ||
          l.id.startsWith('intersection-line-')
      )
      .forEach((l) => removeDrawnLayer(l.id))

    toast.info(i18n.t('mapTools.intersection.clearedToast'))
  }

  const zoomToPoint = (pt: LngLatTuple) => {
    if (!map) return
    map.flyTo({ center: pt, zoom: 15, essential: true, duration: 1000 })
    toast.success(i18n.t('mapTools.intersection.zoomedToast', { lng: pt[0].toFixed(5), lat: pt[1].toFixed(5) }))
  }

  const totalLines = drawnLayers.filter(
    (l) =>
      l.tool === 'line' || l.tool === 'freedraw' || l.tool === 'intersection'
  ).length

  return {
    map,
    isIntersectMode,
    setIsIntersectMode,
    intersections,
    hasEnoughPoints,
    totalLines,
    handleFinishDrawing,
    handleCancelLine,
    clearAll,
    zoomToPoint,
  }
}
