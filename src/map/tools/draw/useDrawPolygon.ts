import { useCallback, useEffect, useRef, useState } from 'react'
import type { Feature, Point, Polygon } from 'geojson'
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
import { calculatePolygonAreaSqM } from '../../utils/geoCalculations'
import { useDrawLayers } from '../context/DrawLayersContext'
import { useLayerVisibility } from '../context/LayerVisibilityContext'
import { useExclusiveTool, useMapTool } from '../context/MapToolContext'

export interface PolygonDraftData {
  id: string
  name: string
  fillColor: string
  fillOpacity: number
  outlineColor: string
  vertices: LngLatTuple[]
  areaSqKm?: number
  areaSqM?: number
}

const INITIAL_POLYGON: PolygonDraftData = {
  id: '',
  name: '',
  fillColor: '#ff9500',
  fillOpacity: 35,
  outlineColor: '#e08500',
  vertices: [],
}

export function useDrawPolygon() {
  const [isPolyMode, setIsPolyMode] = useExclusiveTool('polygon')
  const { onDrawEnd, onDrawDelete, afterDrawMode } = useMapTool()
  const { isToolVisible } = useLayerVisibility()
  const { addDrawnLayer, removeDrawnLayer, drawnLayers, isEraserMode } =
    useDrawLayers()
  const map = useMapInstance()

  const [open, setOpen] = useState(false)
  const [polyData, setPolyData] = useState<PolygonDraftData>(INITIAL_POLYGON)
  const [hasEnoughPoints, setHasEnoughPoints] = useState(false)

  const polyDataRef = useRef<PolygonDraftData[]>([])
  const currentVerticesRef = useRef<LngLatTuple[]>([])
  const hoverLngLatRef = useRef<LngLatTuple | null>(null)
  const isPolyModeRef = useRef(isPolyMode)
  const isEraserModeRef = useRef(isEraserMode)
  isEraserModeRef.current = isEraserMode

  useEffect(() => {
    polyDataRef.current = drawnLayers
      .filter((l) => l.tool === 'polygon')
      .map((l) => ({
        id: l.id,
        name: l.name,
        vertices:
          (l.coordinates as LngLatTuple[]) ||
          (l.properties?.vertices as LngLatTuple[]) ||
          [],
        fillColor: (l.properties?.fillColor as string) || '#ff9500',
        fillOpacity: Math.round(
          ((l.properties?.fillOpacity as number) ?? 0.35) * 100
        ),
        outlineColor: (l.properties?.outlineColor as string) || '#e08500',
        areaSqKm: l.metrics?.areaSqKm,
        areaSqM: l.metrics?.areaSqM,
      }))
  }, [drawnLayers])

  const initMapLayers = useCallback(() => {
    if (!map || !isMapStyleReady(map)) return

    if (!map.getSource('custom-poly-source')) {
      map.addSource('custom-poly-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getSource('custom-poly-handles')) {
      map.addSource('custom-poly-handles', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('custom-poly-fill')) {
      map.addLayer({
        id: 'custom-poly-fill',
        type: 'fill',
        source: 'custom-poly-source',
        filter: ['==', ['geometry-type'], 'Polygon'],
        layout: {
          visibility: isToolVisible('polygon') ? 'visible' : 'none',
        },
        paint: {
          'fill-color': ['get', 'fillColor'],
          'fill-opacity': ['get', 'fillOpacity'],
        },
      })
    }

    if (!map.getLayer('custom-poly-outline')) {
      map.addLayer({
        id: 'custom-poly-outline',
        type: 'line',
        source: 'custom-poly-source',
        layout: {
          visibility: isToolVisible('polygon') ? 'visible' : 'none',
        },
        paint: {
          'line-color': ['get', 'outlineColor'],
          'line-width': 2.5,
        },
      })
    }

    if (!map.getLayer('custom-poly-handles-layer')) {
      map.addLayer({
        id: 'custom-poly-handles-layer',
        type: 'circle',
        source: 'custom-poly-handles',
        layout: {
          visibility: isToolVisible('polygon') ? 'visible' : 'none',
        },
        paint: {
          'circle-radius': 6,
          'circle-color': '#ffffff',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ff9500',
        },
      })
    }
  }, [map, isToolVisible])

  const updateSourceData = useCallback(
    (draftPoly?: PolygonDraftData | null) => {
      if (!map || !isMapStyleReady(map)) return
      initMapLayers()

      const features: Feature[] = []
      const handleFeatures: Feature<Point>[] = []

      if (draftPoly && draftPoly.vertices.length >= 3) {
        const closed = [...draftPoly.vertices, draftPoly.vertices[0]]
        features.push({
          type: 'Feature',
          properties: {
            id: draftPoly.id || 'draft-polygon',
            fillColor: draftPoly.fillColor || '#ff9500',
            fillOpacity: (draftPoly.fillOpacity ?? 30) / 100,
            outlineColor: draftPoly.outlineColor || '#cc7700',
          },
          geometry: { type: 'Polygon', coordinates: [closed] },
        })
      } else if (isPolyModeRef.current && currentVerticesRef.current.length > 0) {
        const draftCoords = [...currentVerticesRef.current]
        if (hoverLngLatRef.current) draftCoords.push(hoverLngLatRef.current)

        if (draftCoords.length >= 3) {
          features.push({
            type: 'Feature',
            properties: {
              id: 'draft-polygon',
              fillColor: '#ff9500',
              fillOpacity: 0.25,
              outlineColor: '#ff9500',
            },
            geometry: {
              type: 'Polygon',
              coordinates: [[...draftCoords, draftCoords[0]]],
            },
          })
        } else if (draftCoords.length >= 2) {
          features.push({
            type: 'Feature',
            properties: { id: 'draft-polygon-line', outlineColor: '#ff9500' },
            geometry: { type: 'LineString', coordinates: draftCoords },
          })
        }

        currentVerticesRef.current.forEach((pt, idx) => {
          handleFeatures.push({
            type: 'Feature',
            properties: { index: idx },
            geometry: { type: 'Point', coordinates: pt },
          })
        })
      }

      setGeoJsonSource(map, 'custom-poly-source', {
        type: 'FeatureCollection',
        features,
      })
      setGeoJsonSource(map, 'custom-poly-handles', {
        type: 'FeatureCollection',
        features: handleFeatures,
      })

      try {
        map.triggerRepaint()
      } catch {
        // Ignore
      }
    },
    [map, initMapLayers]
  )

  const handleFinishPolygon = useCallback(() => {
    if (currentVerticesRef.current.length >= 3) {
      const vertices = [...currentVerticesRef.current]
      const areaSqM = calculatePolygonAreaSqM(vertices)
      const areaSqKm = parseFloat((areaSqM / 1_000_000).toFixed(3))
      const closedCoords = [...vertices, vertices[0]]

      const newPoly: PolygonDraftData = {
        ...INITIAL_POLYGON,
        id: `polygon-${Date.now()}`,
        name: `Polygon ${polyDataRef.current.length + 1}`,
        vertices,
        areaSqM: Math.round(areaSqM),
        areaSqKm,
      }

      const feature: Feature<Polygon> = {
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [closedCoords] },
        properties: { id: newPoly.id, name: newPoly.name },
      }

      if (afterDrawMode === 'auto-save') {
        addDrawnLayer({
          id: newPoly.id,
          name: newPoly.name,
          tool: 'polygon',
          visible: true,
          coordinates: newPoly.vertices,
          metrics: {
            areaSqM: newPoly.areaSqM,
            areaSqKm: newPoly.areaSqKm,
            pointCount: newPoly.vertices.length,
          },
          properties: {
            id: newPoly.id,
            name: newPoly.name,
            fillColor: newPoly.fillColor,
            fillOpacity: newPoly.fillOpacity / 100,
            outlineColor: newPoly.outlineColor,
            vertices: newPoly.vertices,
          },
          feature,
          createdAt: Date.now(),
        })
        updateSourceData(null)
        onDrawEnd?.({
          id: newPoly.id,
          tool: 'polygon',
          feature,
          coordinates: newPoly.vertices,
          properties: { ...newPoly },
          metrics: {
            areaSqM: newPoly.areaSqM,
            areaSqKm: newPoly.areaSqKm,
            pointCount: newPoly.vertices.length,
          },
        })
        toast.success(i18n.t('mapTools.polygon.createdToast', { area: newPoly.areaSqKm }))
      } else {
        setPolyData(newPoly)
        setOpen(true)
        updateSourceData(newPoly)
      }
    } else {
      updateSourceData(null)
    }

    currentVerticesRef.current = []
    hoverLngLatRef.current = null
    setIsPolyMode(false)
    setHasEnoughPoints(false)
  }, [afterDrawMode, onDrawEnd, setIsPolyMode, updateSourceData, addDrawnLayer])

  useEffect(() => {
    isPolyModeRef.current = isPolyMode
    if (map?.getCanvas()) {
      map.getCanvas().style.cursor = isPolyMode ? 'crosshair' : ''
    }

    if (!isPolyMode) {
      currentVerticesRef.current = []
      hoverLngLatRef.current = null
      setHasEnoughPoints(false)
      if (!open) updateSourceData(null)
    }
  }, [isPolyMode, map, updateSourceData, open])

  useEffect(() => {
    if (!map) return

    const onStyleLoad = () => {
      initMapLayers()
      updateSourceData(null)
    }

    if (isMapStyleReady(map)) initMapLayers()
    map.on('style.load', onStyleLoad)
    map.on('load', onStyleLoad)

    const handleMapClick = (e: MapMouseEvent) => {
      if (isEraserModeRef.current) return

      const layersToCheck = [
        map.getLayer('custom-draw-shapes-fill') ? 'custom-draw-shapes-fill' : '',
        map.getLayer('custom-poly-fill') ? 'custom-poly-fill' : '',
      ].filter(Boolean)

      if (!isPolyModeRef.current && layersToCheck.length > 0) {
        const features = map.queryRenderedFeatures(e.point, {
          layers: layersToCheck,
        })
        if (features.length > 0) {
          const clickedId = features[0].properties?.id
          const poly = polyDataRef.current.find((p) => p.id === clickedId)
          if (poly) {
            e.preventDefault()
            setPolyData(poly)
            setOpen(true)
            return
          }
        }
      }

      if (isPolyModeRef.current) {
        currentVerticesRef.current.push(roundCoord(e.lngLat.lng, e.lngLat.lat))
        if (currentVerticesRef.current.length >= 3) setHasEnoughPoints(true)
        updateSourceData()
      }
    }

    const handleMouseMove = (e: MapMouseEvent) => {
      if (!isPolyModeRef.current || currentVerticesRef.current.length === 0) return
      hoverLngLatRef.current = [e.lngLat.lng, e.lngLat.lat]
      updateSourceData()
    }

    const handleDblClick = (e: MapMouseEvent) => {
      if (isPolyModeRef.current) {
        e.preventDefault()
        handleFinishPolygon()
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
  }, [map, initMapLayers, updateSourceData, handleFinishPolygon])

  const handleCloseModal = () => {
    setOpen(false)
    updateSourceData(null)
  }

  const handlePropertyChange = (updates: Partial<PolygonDraftData>) => {
    setPolyData((prev) => {
      const next = { ...prev, ...updates }
      if (!drawnLayers.some((l) => l.id === next.id)) {
        updateSourceData(next)
      }
      return next
    })
  }

  const handleSave = () => {
    const closedCoords = [...polyData.vertices, polyData.vertices[0]]
    const feature: Feature<Polygon> = {
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [closedCoords] },
      properties: { id: polyData.id, name: polyData.name },
    }

    addDrawnLayer({
      id: polyData.id,
      name: polyData.name,
      tool: 'polygon',
      visible: true,
      coordinates: polyData.vertices,
      metrics: {
        areaSqM: polyData.areaSqM,
        areaSqKm: polyData.areaSqKm,
        pointCount: polyData.vertices.length,
      },
      properties: {
        id: polyData.id,
        name: polyData.name,
        fillColor: polyData.fillColor,
        fillOpacity: polyData.fillOpacity / 100,
        outlineColor: polyData.outlineColor,
        vertices: polyData.vertices,
      },
      feature,
      createdAt: Date.now(),
    })

    updateSourceData(null)
    onDrawEnd?.({
      id: polyData.id,
      tool: 'polygon',
      feature,
      coordinates: polyData.vertices,
      properties: { ...polyData },
      metrics: {
        areaSqM: polyData.areaSqM,
        areaSqKm: polyData.areaSqKm,
        pointCount: polyData.vertices.length,
      },
    })

    setOpen(false)
    toast.success(i18n.t('mapTools.polygon.savedToast'))
  }

  const handleDelete = () => {
    removeDrawnLayer(polyData.id)
    updateSourceData(null)
    onDrawDelete?.({ id: polyData.id, tool: 'polygon' })
    setOpen(false)
    toast.info(i18n.t('mapTools.polygon.deletedToast'))
  }

  const isExisting = polyDataRef.current.some((p) => p.id === polyData.id)

  return {
    map,
    isPolyMode,
    setIsPolyMode,
    hasEnoughPoints,
    handleFinishPolygon,
    open,
    setOpen,
    polyData,
    isExisting,
    handleCloseModal,
    handlePropertyChange,
    handleSave,
    handleDelete,
  }
}
