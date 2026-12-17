import { useCallback, useEffect, useRef, useState } from 'react'
import type { Feature, Point } from 'geojson'
import type { MapMouseEvent } from 'maplibre-gl'
import i18n from '../../../i18n'
import { toast } from '../../../shared/components/ui/Toast'
import { useMapInstance } from '../../core/MapInstanceContext'
import {
  isMapStyleReady,
  setGeoJsonSource,
  type LngLatTuple,
} from '../../core/mapUtils'
import {
  calculateDistanceKm,
  calculateLineDistanceKm,
  getMidpoint,
} from '../../utils/geoCalculations'
import { useLayerVisibility } from '../context/LayerVisibilityContext'
import { useExclusiveTool, useMapTool } from '../context/MapToolContext'

export function useRulerDraw() {
  const [isRulerMode, setIsRulerMode] = useExclusiveTool('ruler')
  const { onDrawEnd } = useMapTool()
  const { isToolVisible } = useLayerVisibility()
  const map = useMapInstance()

  const [open, setOpen] = useState(false)
  const [totalKm, setTotalKm] = useState(0)
  const [hasEnoughPoints, setHasEnoughPoints] = useState(false)

  const coordinatesRef = useRef<LngLatTuple[]>([])
  const cursorPointRef = useRef<LngLatTuple | null>(null)

  const initMapLayers = useCallback(() => {
    if (!map || !isMapStyleReady(map)) return

    if (!map.getSource('ruler-line-source')) {
      map.addSource('ruler-line-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }
    if (!map.getSource('ruler-label-source')) {
      map.addSource('ruler-label-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }
    if (!map.getSource('ruler-points-source')) {
      map.addSource('ruler-points-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    const vis = isToolVisible('ruler') ? 'visible' : 'none'

    if (!map.getLayer('ruler-line-layer')) {
      map.addLayer({
        id: 'ruler-line-layer',
        type: 'line',
        source: 'ruler-line-source',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
          visibility: vis,
        },
        paint: {
          'line-color': '#ff3b30',
          'line-width': 3,
          'line-dasharray': [2, 2],
        },
      })
    }

    if (!map.getLayer('ruler-points-layer')) {
      map.addLayer({
        id: 'ruler-points-layer',
        type: 'circle',
        source: 'ruler-points-source',
        layout: { visibility: vis },
        paint: {
          'circle-radius': 5,
          'circle-color': '#ffffff',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ff3b30',
        },
      })
    }

    if (!map.getLayer('ruler-label-layer')) {
      map.addLayer({
        id: 'ruler-label-layer',
        type: 'symbol',
        source: 'ruler-label-source',
        layout: {
          'text-field': ['get', 'distance'],
          'text-font': ['Arial Bold'],
          'text-size': 12,
          'text-offset': [0, -1.2],
          'text-anchor': 'center',
          'text-allow-overlap': true,
          visibility: vis,
        },
        paint: {
          'text-color': '#ffffff',
          'text-halo-color': '#ff3b30',
          'text-halo-width': 3,
        },
      })
    }
  }, [map, isToolVisible])

  const updateMapData = useCallback(() => {
    if (!map || !isMapStyleReady(map)) return
    initMapLayers()

    const activePoints = [...coordinatesRef.current]
    if (cursorPointRef.current && isRulerMode) {
      activePoints.push(cursorPointRef.current)
    }

    setGeoJsonSource(map, 'ruler-line-source', {
      type: 'FeatureCollection',
      features:
        activePoints.length > 1
          ? [
              {
                type: 'Feature',
                geometry: { type: 'LineString', coordinates: activePoints },
                properties: {},
              },
            ]
          : [],
    })

    setGeoJsonSource(map, 'ruler-points-source', {
      type: 'FeatureCollection',
      features: activePoints.map((pt) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: pt },
        properties: {},
      })),
    })

    const labelFeatures: Feature<Point>[] = []
    let runningDist = 0

    for (let i = 0; i < activePoints.length - 1; i++) {
      const p1 = activePoints[i]
      const p2 = activePoints[i + 1]
      const segDist = calculateDistanceKm(p1, p2)
      runningDist += segDist

      labelFeatures.push({
        type: 'Feature',
        properties: { distance: `${segDist.toFixed(2)} km` },
        geometry: { type: 'Point', coordinates: getMidpoint(p1, p2) },
      })
    }

    if (activePoints.length > 1) {
      labelFeatures.push({
        type: 'Feature',
        properties: { distance: `Total: ${runningDist.toFixed(2)} km` },
        geometry: {
          type: 'Point',
          coordinates: activePoints[activePoints.length - 1],
        },
      })
    }

    setGeoJsonSource(map, 'ruler-label-source', {
      type: 'FeatureCollection',
      features: labelFeatures,
    })
  }, [map, isRulerMode, initMapLayers])

  const finishMeasurement = useCallback(() => {
    if (coordinatesRef.current.length > 1) {
      const roundedDist = parseFloat(
        calculateLineDistanceKm(coordinatesRef.current).toFixed(2)
      )
      setTotalKm(roundedDist)
      setOpen(true)

      onDrawEnd?.({
        id: `ruler-${Date.now()}`,
        tool: 'ruler',
        feature: {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: coordinatesRef.current,
          },
          properties: { distanceKm: roundedDist },
        },
        coordinates: coordinatesRef.current,
        properties: { distanceKm: roundedDist },
        metrics: { distanceKm: roundedDist },
      })

      toast.success(i18n.t('mapTools.ruler.finishedToast', { distance: roundedDist }))
    }

    cursorPointRef.current = null
    setHasEnoughPoints(false)
    setIsRulerMode(false)
    updateMapData()
  }, [onDrawEnd, setIsRulerMode, updateMapData])

  useEffect(() => {
    if (!map) return
    if (isRulerMode) {
      map.getCanvas().style.cursor = 'crosshair'
    } else {
      map.getCanvas().style.cursor = ''
      cursorPointRef.current = null
      setHasEnoughPoints(false)
      updateMapData()
    }
  }, [isRulerMode, map, updateMapData])

  useEffect(() => {
    if (!map) return

    const onStyleLoad = () => {
      initMapLayers()
      updateMapData()
    }

    if (isMapStyleReady(map)) initMapLayers()
    map.on('style.load', onStyleLoad)

    const handleMapClick = (e: MapMouseEvent) => {
      if (!isRulerMode) return
      coordinatesRef.current.push([e.lngLat.lng, e.lngLat.lat])
      if (coordinatesRef.current.length >= 2) setHasEnoughPoints(true)
      updateMapData()
    }

    const handleMouseMove = (e: MapMouseEvent) => {
      if (!isRulerMode || coordinatesRef.current.length === 0) return
      cursorPointRef.current = [e.lngLat.lng, e.lngLat.lat]
      updateMapData()
    }

    const handleDblClick = (e: MapMouseEvent) => {
      if (!isRulerMode) return
      e.preventDefault()
      finishMeasurement()
    }

    map.on('click', handleMapClick)
    map.on('mousemove', handleMouseMove)
    map.on('dblclick', handleDblClick)

    return () => {
      map.off('style.load', onStyleLoad)
      map.off('click', handleMapClick)
      map.off('mousemove', handleMouseMove)
      map.off('dblclick', handleDblClick)
    }
  }, [map, isRulerMode, initMapLayers, updateMapData, finishMeasurement])

  const clearRuler = () => {
    coordinatesRef.current = []
    cursorPointRef.current = null
    setHasEnoughPoints(false)
    updateMapData()
    setOpen(false)
    toast.info(i18n.t('mapTools.ruler.clearedToast'))
  }

  return {
    map,
    isRulerMode,
    setIsRulerMode,
    open,
    setOpen,
    totalKm,
    hasEnoughPoints,
    coordinatesRef,
    finishMeasurement,
    clearRuler,
  }
}
