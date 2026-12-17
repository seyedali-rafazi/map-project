import { useCallback, useEffect, useRef, useState } from 'react'
import type { Feature, LineString } from 'geojson'
import type { MapMouseEvent } from 'maplibre-gl'
import i18n from '../../../i18n'
import { toast } from '../../../shared/components/ui/Toast'
import { useMapInstance } from '../../core/MapInstanceContext'
import {
  isMapStyleReady,
  setGeoJsonSource,
  type LngLatTuple,
} from '../../core/mapUtils'
import { calculateLineDistanceKm } from '../../utils/geoCalculations'
import { useDrawLayers } from '../context/DrawLayersContext'
import { useLayerVisibility } from '../context/LayerVisibilityContext'
import { useExclusiveTool, useMapTool } from '../context/MapToolContext'

export function useFreeDraw() {
  const [isDrawingMode, setIsDrawingMode] = useExclusiveTool('freedraw')
  const { onDrawEnd } = useMapTool()
  const { isToolVisible } = useLayerVisibility()
  const { addDrawnLayer, removeDrawnLayer, drawnLayers } = useDrawLayers()
  const map = useMapInstance()

  const [lineColor, setLineColor] = useState('#ff2d55')
  const [lineWidth, setLineWidth] = useState(4)
  const [settingsAnchor, setSettingsAnchor] = useState<HTMLElement | null>(null)

  const isMouseDownRef = useRef(false)
  const currentCoordsRef = useRef<LngLatTuple[]>([])
  const featuresRef = useRef<Feature[]>([])

  useEffect(() => {
    featuresRef.current = drawnLayers
      .filter((l) => l.tool === 'freedraw' && l.feature)
      .map((l) => l.feature as Feature)
  }, [drawnLayers])

  const initMapLayers = useCallback(() => {
    if (!map || !isMapStyleReady(map)) return

    if (!map.getSource('custom-freedraw-source')) {
      map.addSource('custom-freedraw-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: featuresRef.current },
      })
    }

    if (!map.getLayer('custom-freedraw-layer')) {
      map.addLayer({
        id: 'custom-freedraw-layer',
        type: 'line',
        source: 'custom-freedraw-source',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
          visibility: isToolVisible('freedraw') ? 'visible' : 'none',
        },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['get', 'width'],
        },
      })
    }

    if (!map.getSource('draft-freedraw-source')) {
      map.addSource('draft-freedraw-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('draft-freedraw-layer')) {
      map.addLayer({
        id: 'draft-freedraw-layer',
        type: 'line',
        source: 'draft-freedraw-source',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': lineColor, 'line-width': lineWidth },
      })
    }
  }, [map, isToolVisible, lineColor, lineWidth])

  useEffect(() => {
    if (!map || !isMapStyleReady(map)) return
    try {
      if (map.getLayer('draft-freedraw-layer')) {
        map.setPaintProperty('draft-freedraw-layer', 'line-color', lineColor)
        map.setPaintProperty('draft-freedraw-layer', 'line-width', lineWidth)
      }
    } catch {
      // Ignore
    }
  }, [map, lineColor, lineWidth])

  const updateDraft = useCallback(
    (coords: LngLatTuple[]) => {
      if (!map || !isMapStyleReady(map)) return
      initMapLayers()
      setGeoJsonSource(map, 'draft-freedraw-source', {
        type: 'FeatureCollection',
        features:
          coords.length > 1
            ? [
                {
                  type: 'Feature',
                  geometry: { type: 'LineString', coordinates: coords },
                  properties: {},
                },
              ]
            : [],
      })
    },
    [map, initMapLayers]
  )

  useEffect(() => {
    if (!map) return

    if (isDrawingMode) {
      map.dragPan?.disable()
      map.getCanvas().style.cursor = 'crosshair'
    } else {
      map.dragPan?.enable()
      map.getCanvas().style.cursor = ''
      updateDraft([])
      setSettingsAnchor(null)
    }

    return () => {
      try {
        map.dragPan?.enable()
      } catch {
        // Ignore
      }
    }
  }, [isDrawingMode, map, updateDraft])

  useEffect(() => {
    if (!map) return

    const onStyleLoad = () => initMapLayers()
    if (isMapStyleReady(map)) initMapLayers()
    map.on('style.load', onStyleLoad)

    const onMouseDown = (e: MapMouseEvent) => {
      if (!isDrawingMode) return
      isMouseDownRef.current = true
      currentCoordsRef.current = [[e.lngLat.lng, e.lngLat.lat]]
      updateDraft(currentCoordsRef.current)
    }

    const onMouseMove = (e: MapMouseEvent) => {
      if (!isDrawingMode || !isMouseDownRef.current) return
      currentCoordsRef.current.push([e.lngLat.lng, e.lngLat.lat])
      updateDraft(currentCoordsRef.current)
    }

    const onMouseUp = () => {
      if (!isDrawingMode || !isMouseDownRef.current) return
      isMouseDownRef.current = false

      if (currentCoordsRef.current.length > 1) {
        const coords = [...currentCoordsRef.current]
        const distRounded = parseFloat(
          calculateLineDistanceKm(coords).toFixed(2)
        )
        const id = `freedraw-${Date.now()}`

        const newFeature: Feature<LineString> = {
          type: 'Feature',
          properties: {
            id,
            color: lineColor,
            width: lineWidth,
            distanceKm: distRounded,
          },
          geometry: { type: 'LineString', coordinates: coords },
        }

        addDrawnLayer({
          id,
          name: `Freehand ${drawnLayers.filter((l) => l.tool === 'freedraw').length + 1}`,
          tool: 'freedraw',
          visible: true,
          coordinates: coords,
          metrics: { distanceKm: distRounded },
          properties: { id, color: lineColor, width: lineWidth, opacity: 1 },
          feature: newFeature,
          createdAt: Date.now(),
        })

        updateDraft([])
        onDrawEnd?.({
          id,
          tool: 'freedraw',
          feature: newFeature,
          coordinates: coords,
          properties: { ...newFeature.properties },
          metrics: { distanceKm: distRounded },
        })
        toast.success(i18n.t('mapTools.freedraw.addedToast', { distance: distRounded }))
      }
      currentCoordsRef.current = []
    }

    map.on('mousedown', onMouseDown)
    map.on('mousemove', onMouseMove)
    map.on('mouseup', onMouseUp)

    return () => {
      map.off('style.load', onStyleLoad)
      map.off('mousedown', onMouseDown)
      map.off('mousemove', onMouseMove)
      map.off('mouseup', onMouseUp)
    }
  }, [
    map,
    isDrawingMode,
    lineColor,
    lineWidth,
    initMapLayers,
    updateDraft,
    onDrawEnd,
    addDrawnLayer,
    drawnLayers,
  ])

  const clearAllFreeDraw = () => {
    drawnLayers
      .filter((l) => l.tool === 'freedraw')
      .forEach((l) => removeDrawnLayer(l.id))
    toast.info(i18n.t('mapTools.freedraw.clearedToast'))
  }

  return {
    map,
    isDrawingMode,
    setIsDrawingMode,
    lineColor,
    setLineColor,
    lineWidth,
    setLineWidth,
    settingsAnchor,
    setSettingsAnchor,
    featuresRef,
    clearAllFreeDraw,
  }
}
