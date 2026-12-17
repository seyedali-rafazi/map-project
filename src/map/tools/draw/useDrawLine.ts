import { useCallback, useEffect, useRef, useState } from 'react'
import type { Feature, LineString } from 'geojson'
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
import { calculateLineDistanceKm } from '../../utils/geoCalculations'
import { useDrawLayers } from '../context/DrawLayersContext'
import { useExclusiveTool, useMapTool } from '../context/MapToolContext'

export interface LineDraftData {
  id: string
  name: string
  lineColor: string
  lineWidth: number
  opacity: number
  coordinates: LngLatTuple[]
  distanceKm?: number
}

const INITIAL_LINE: LineDraftData = {
  id: '',
  name: '',
  lineColor: '#007aff',
  lineWidth: 4,
  opacity: 100,
  coordinates: [],
}

export function useDrawLine() {
  const [isDrawingLine, setIsDrawingLine] = useExclusiveTool('line')
  const { onDrawEnd, onDrawDelete, afterDrawMode } = useMapTool()
  const { addDrawnLayer, removeDrawnLayer, drawnLayers, isEraserMode } =
    useDrawLayers()
  const map = useMapInstance()

  const [open, setOpen] = useState(false)
  const [lineData, setLineData] = useState<LineDraftData>(INITIAL_LINE)
  const [hasEnoughPoints, setHasEnoughPoints] = useState(false)

  const currentLineCoordsRef = useRef<LngLatTuple[]>([])
  const linesRef = useRef<LineDraftData[]>([])
  const isDrawingLineRef = useRef(isDrawingLine)
  const isEraserModeRef = useRef(isEraserMode)
  isEraserModeRef.current = isEraserMode

  useEffect(() => {
    linesRef.current = drawnLayers
      .filter((l) => l.tool === 'line')
      .map((l) => ({
        id: l.id,
        name: l.name,
        coordinates:
          (l.coordinates as LngLatTuple[]) ||
          (l.properties?.coordinates as LngLatTuple[]) ||
          [],
        lineColor:
          (l.properties?.color as string) ||
          (l.properties?.lineColor as string) ||
          '#007aff',
        lineWidth:
          (l.properties?.width as number) ||
          (l.properties?.lineWidth as number) ||
          3,
        opacity: Math.round(((l.properties?.opacity as number) ?? 1) * 100),
        distanceKm: l.metrics?.distanceKm,
      }))
  }, [drawnLayers])

  const initMapLayers = useCallback(() => {
    if (!map || !isMapStyleReady(map)) return

    if (!map.getSource('draft-line-source')) {
      map.addSource('draft-line-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('draft-line-layer')) {
      map.addLayer({
        id: 'draft-line-layer',
        type: 'line',
        source: 'draft-line-source',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['coalesce', ['get', 'color'], '#ff9500'],
          'line-width': ['coalesce', ['get', 'width'], 4],
          'line-opacity': 0.9,
          'line-dasharray': [3, 2],
        },
      })
    }
  }, [map])

  const updateDraftLineSource = useCallback(
    (liveCoords?: LngLatTuple[], customColor?: string, customWidth?: number) => {
      if (!map || !isMapStyleReady(map)) return
      initMapLayers()

      const coordsToDraw = liveCoords ?? currentLineCoordsRef.current
      const features: Feature<LineString>[] =
        coordsToDraw.length > 1
          ? [
              {
                type: 'Feature',
                geometry: { type: 'LineString', coordinates: coordsToDraw },
                properties: {
                  color: customColor || '#ff9500',
                  width: customWidth || 4,
                },
              },
            ]
          : []

      setGeoJsonSource(map, 'draft-line-source', {
        type: 'FeatureCollection',
        features,
      })
      try {
        map.triggerRepaint()
      } catch {
        // Ignore
      }
    },
    [map, initMapLayers]
  )

  const handleFinishDrawing = useCallback(() => {
    if (currentLineCoordsRef.current.length >= 2) {
      const coords = [...currentLineCoordsRef.current]
      const dist = calculateLineDistanceKm(coords)
      const newLine: LineDraftData = {
        ...INITIAL_LINE,
        id: `line-${Date.now()}`,
        name: `Line ${linesRef.current.length + 1}`,
        coordinates: coords,
        distanceKm: parseFloat(dist.toFixed(2)),
      }

      const feature: Feature<LineString> = {
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: newLine.coordinates },
        properties: { id: newLine.id, name: newLine.name },
      }

      if (afterDrawMode === 'auto-save') {
        addDrawnLayer({
          id: newLine.id,
          name: newLine.name,
          tool: 'line',
          visible: true,
          coordinates: newLine.coordinates,
          metrics: { distanceKm: newLine.distanceKm },
          properties: {
            id: newLine.id,
            name: newLine.name,
            color: newLine.lineColor,
            width: newLine.lineWidth,
            opacity: newLine.opacity / 100,
          },
          feature,
          createdAt: Date.now(),
        })
        updateDraftLineSource([])
        onDrawEnd?.({
          id: newLine.id,
          tool: 'line',
          feature,
          coordinates: newLine.coordinates,
          properties: { ...newLine },
          metrics: { distanceKm: newLine.distanceKm },
        })
        toast.success(i18n.t('mapTools.line.drawnToast', { distance: newLine.distanceKm }))
      } else {
        setLineData(newLine)
        setOpen(true)
        updateDraftLineSource(
          newLine.coordinates,
          newLine.lineColor,
          newLine.lineWidth
        )
      }
    } else {
      updateDraftLineSource([])
    }

    currentLineCoordsRef.current = []
    setIsDrawingLine(false)
    setHasEnoughPoints(false)
  }, [setIsDrawingLine, updateDraftLineSource, afterDrawMode, onDrawEnd, addDrawnLayer])

  useEffect(() => {
    isDrawingLineRef.current = isDrawingLine
    if (map?.getCanvas()) {
      map.getCanvas().style.cursor = isDrawingLine ? 'crosshair' : ''
    }

    if (!isDrawingLine) {
      currentLineCoordsRef.current = []
      setHasEnoughPoints(false)
      if (!open) updateDraftLineSource([])
    }
  }, [isDrawingLine, map, updateDraftLineSource, open])

  useEffect(() => {
    if (!map) return

    const onStyleLoad = () => {
      initMapLayers()
      updateDraftLineSource([])
    }

    if (isMapStyleReady(map)) initMapLayers()
    map.on('style.load', onStyleLoad)
    map.on('load', onStyleLoad)

    const handleMapClick = (e: MapMouseEvent) => {
      if (isEraserModeRef.current) return

      if (!isDrawingLineRef.current && map.getLayer('custom-draw-lines-layer')) {
        const features = map.queryRenderedFeatures(e.point, {
          layers: ['custom-draw-lines-layer'],
        })
        if (features.length > 0) {
          const clickedId = features[0].properties?.id
          const line = linesRef.current.find((l) => l.id === clickedId)
          if (line) {
            e.preventDefault()
            setLineData(line)
            setOpen(true)
            return
          }
        }
      }

      if (isDrawingLineRef.current) {
        currentLineCoordsRef.current.push(roundCoord(e.lngLat.lng, e.lngLat.lat))
        if (currentLineCoordsRef.current.length >= 2) setHasEnoughPoints(true)
        updateDraftLineSource()
      }
    }

    const handleMouseMove = (e: MapMouseEvent) => {
      if (!isDrawingLineRef.current || currentLineCoordsRef.current.length === 0)
        return
      updateDraftLineSource([
        ...currentLineCoordsRef.current,
        [e.lngLat.lng, e.lngLat.lat],
      ])
    }

    const handleDblClick = (e: MapMouseEvent) => {
      if (isDrawingLineRef.current) {
        e.preventDefault()
        handleFinishDrawing()
      }
    }

    map.on('click', handleMapClick)
    map.on('mousemove', handleMouseMove)
    map.on('dblclick', handleDblClick)

    return () => {
      map.off('style.load', onStyleLoad)
      map.off('load', onStyleLoad)
      map.off('click', handleMapClick)
      map.off('mousemove', handleMouseMove)
      map.off('dblclick', handleDblClick)
    }
  }, [map, initMapLayers, updateDraftLineSource, handleFinishDrawing])

  const handleCloseModal = () => {
    setOpen(false)
    updateDraftLineSource([])
  }

  const handlePropertyChange = (updates: Partial<LineDraftData>) => {
    setLineData((prev) => {
      const next = { ...prev, ...updates }
      if (!drawnLayers.some((l) => l.id === next.id)) {
        updateDraftLineSource(next.coordinates, next.lineColor, next.lineWidth)
      }
      return next
    })
  }

  const handleSave = () => {
    const feature: Feature<LineString> = {
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: lineData.coordinates },
      properties: { id: lineData.id, name: lineData.name },
    }

    addDrawnLayer({
      id: lineData.id,
      name: lineData.name,
      tool: 'line',
      visible: true,
      coordinates: lineData.coordinates,
      metrics: { distanceKm: lineData.distanceKm },
      properties: {
        id: lineData.id,
        name: lineData.name,
        color: lineData.lineColor,
        width: lineData.lineWidth,
        opacity: lineData.opacity / 100,
      },
      feature,
      createdAt: Date.now(),
    })

    updateDraftLineSource([])
    onDrawEnd?.({
      id: lineData.id,
      tool: 'line',
      feature,
      coordinates: lineData.coordinates,
      properties: { ...lineData },
      metrics: { distanceKm: lineData.distanceKm },
    })

    setOpen(false)
    toast.success(i18n.t('mapTools.line.savedToast'))
  }

  const handleDelete = () => {
    removeDrawnLayer(lineData.id)
    updateDraftLineSource([])
    onDrawDelete?.({ id: lineData.id, tool: 'line' })
    setOpen(false)
    toast.info(i18n.t('mapTools.line.deletedToast'))
  }

  const isExisting = linesRef.current.some((l) => l.id === lineData.id)

  return {
    map,
    isDrawingLine,
    setIsDrawingLine,
    hasEnoughPoints,
    handleFinishDrawing,
    open,
    setOpen,
    lineData,
    isExisting,
    handleCloseModal,
    handlePropertyChange,
    handleSave,
    handleDelete,
  }
}
