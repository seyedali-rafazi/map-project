import { useCallback, useEffect, useRef, useState } from 'react'
import type { Feature, Polygon } from 'geojson'
import type { MapMouseEvent } from 'maplibre-gl'
import i18n from '../../../i18n'
import { toast } from '../../../shared/components/ui/Toast'
import { useMapInstance } from '../../core/MapInstanceContext'
import {
  buildRectRing,
  isMapStyleReady,
  roundCoord,
  setGeoJsonSource,
  type LngLatTuple,
} from '../../core/mapUtils'
import { calculatePolygonAreaSqM } from '../../utils/geoCalculations'
import { useDrawLayers } from '../context/DrawLayersContext'
import { useLayerVisibility } from '../context/LayerVisibilityContext'
import { useExclusiveTool, useMapTool } from '../context/MapToolContext'

export interface RectDraftData {
  id: string
  name: string
  p1: LngLatTuple
  p2: LngLatTuple
  areaSqKm?: number
  fillColor: string
  fillOpacity: number
  outlineColor: string
}

const INITIAL_RECT: RectDraftData = {
  id: '',
  name: '',
  p1: [0, 0],
  p2: [0, 0],
  fillColor: '#34c759',
  fillOpacity: 30,
  outlineColor: '#248a3d',
}

export function useDrawRectangle() {
  const [isRectMode, setIsRectMode] = useExclusiveTool('rectangle')
  const { onDrawEnd, onDrawDelete, afterDrawMode } = useMapTool()
  const { isToolVisible } = useLayerVisibility()
  const { addDrawnLayer, removeDrawnLayer, drawnLayers, isEraserMode } =
    useDrawLayers()
  const map = useMapInstance()

  const [open, setOpen] = useState(false)
  const [rectData, setRectData] = useState<RectDraftData>(INITIAL_RECT)

  const rectDataRef = useRef<RectDraftData[]>([])
  const startPointRef = useRef<LngLatTuple | null>(null)
  const isRectModeRef = useRef(isRectMode)
  const isEraserModeRef = useRef(isEraserMode)
  isEraserModeRef.current = isEraserMode

  useEffect(() => {
    rectDataRef.current = drawnLayers
      .filter((l) => l.tool === 'rectangle')
      .map((l) => {
        const coords = l.coordinates as LngLatTuple[] | undefined
        return {
          id: l.id,
          name: l.name,
          p1: coords?.[0] || (l.properties?.p1 as LngLatTuple) || [0, 0],
          p2: coords?.[1] || (l.properties?.p2 as LngLatTuple) || [0, 0],
          fillColor: (l.properties?.fillColor as string) || '#34c759',
          fillOpacity: Math.round(
            ((l.properties?.fillOpacity as number) ?? 0.3) * 100
          ),
          outlineColor: (l.properties?.outlineColor as string) || '#248a3d',
          areaSqKm: l.metrics?.areaSqKm,
        }
      })
  }, [drawnLayers])

  const initMapLayers = useCallback(() => {
    if (!map || !isMapStyleReady(map)) return

    if (!map.getSource('custom-rect-source')) {
      map.addSource('custom-rect-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('custom-rect-fill')) {
      map.addLayer({
        id: 'custom-rect-fill',
        type: 'fill',
        source: 'custom-rect-source',
        layout: {
          visibility: isToolVisible('rectangle') ? 'visible' : 'none',
        },
        paint: {
          'fill-color': ['get', 'fillColor'],
          'fill-opacity': ['get', 'fillOpacity'],
        },
      })
    }

    if (!map.getLayer('custom-rect-outline')) {
      map.addLayer({
        id: 'custom-rect-outline',
        type: 'line',
        source: 'custom-rect-source',
        layout: {
          visibility: isToolVisible('rectangle') ? 'visible' : 'none',
        },
        paint: {
          'line-color': ['get', 'outlineColor'],
          'line-width': 2.5,
        },
      })
    }
  }, [map, isToolVisible])

  const updateSourceData = useCallback(
    (draftRect: RectDraftData | null) => {
      if (!map || !isMapStyleReady(map)) return
      initMapLayers()

      const features: Feature<Polygon>[] =
        draftRect?.p1 && draftRect?.p2
          ? [
              {
                type: 'Feature',
                properties: {
                  id: draftRect.id || 'draft-rectangle',
                  name: draftRect.name || 'Draft Rectangle',
                  fillColor: draftRect.fillColor || '#34c759',
                  fillOpacity: (draftRect.fillOpacity ?? 30) / 100,
                  outlineColor: draftRect.outlineColor || '#34c759',
                },
                geometry: {
                  type: 'Polygon',
                  coordinates: [buildRectRing(draftRect.p1, draftRect.p2)],
                },
              },
            ]
          : []

      setGeoJsonSource(map, 'custom-rect-source', {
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

  useEffect(() => {
    isRectModeRef.current = isRectMode
    if (map?.getCanvas()) {
      map.getCanvas().style.cursor = isRectMode ? 'crosshair' : ''
    }

    if (!isRectMode) {
      startPointRef.current = null
      if (!open) updateSourceData(null)
    }
  }, [isRectMode, map, updateSourceData, open])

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
        map.getLayer('custom-rect-fill') ? 'custom-rect-fill' : '',
      ].filter(Boolean)

      if (!isRectModeRef.current && layersToCheck.length > 0) {
        const features = map.queryRenderedFeatures(e.point, {
          layers: layersToCheck,
        })
        if (features.length > 0) {
          const clickedId = features[0].properties?.id
          const rect = rectDataRef.current.find((r) => r.id === clickedId)
          if (rect) {
            e.preventDefault()
            setRectData(rect)
            setOpen(true)
            return
          }
        }
      }

      if (!isRectModeRef.current) return

      const point = roundCoord(e.lngLat.lng, e.lngLat.lat)
      if (!startPointRef.current) {
        startPointRef.current = point
        toast.info(i18n.t('mapTools.rectangle.secondCornerHint'))
        return
      }

      const p1 = startPointRef.current
      const p2 = point
      const coords = buildRectRing(p1, p2)
      const areaSqKm = parseFloat(
        (calculatePolygonAreaSqM(coords) / 1_000_000).toFixed(3)
      )

      const newRect: RectDraftData = {
        ...INITIAL_RECT,
        id: `rectangle-${Date.now()}`,
        name: `Rectangle ${rectDataRef.current.length + 1}`,
        p1,
        p2,
        areaSqKm,
      }

      const feature: Feature<Polygon> = {
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [coords] },
        properties: { id: newRect.id, name: newRect.name },
      }

      if (afterDrawMode === 'auto-save') {
        addDrawnLayer({
          id: newRect.id,
          name: newRect.name,
          tool: 'rectangle',
          visible: true,
          coordinates: [p1, p2],
          metrics: { areaSqKm: newRect.areaSqKm },
          properties: {
            id: newRect.id,
            name: newRect.name,
            fillColor: newRect.fillColor,
            fillOpacity: newRect.fillOpacity / 100,
            outlineColor: newRect.outlineColor,
            p1,
            p2,
          },
          feature,
          createdAt: Date.now(),
        })
        updateSourceData(null)
        onDrawEnd?.({
          id: newRect.id,
          tool: 'rectangle',
          feature,
          coordinates: [p1, p2],
          properties: { ...newRect },
          metrics: { areaSqKm: newRect.areaSqKm },
        })
        toast.success(i18n.t('mapTools.rectangle.createdToast', { area: newRect.areaSqKm }))
      } else {
        setRectData(newRect)
        setOpen(true)
        updateSourceData(newRect)
      }

      startPointRef.current = null
      setIsRectMode(false)
    }

    const handleMouseMove = (e: MapMouseEvent) => {
      if (!isRectModeRef.current || !startPointRef.current) return
      updateSourceData({
        ...INITIAL_RECT,
        id: 'draft-rectangle',
        p1: startPointRef.current,
        p2: [e.lngLat.lng, e.lngLat.lat],
      })
    }

    map.on('click', handleMapClick)
    map.on('mousemove', handleMouseMove)

    return () => {
      map.off('style.load', onStyleLoad)
      map.off('load', onStyleLoad)
      map.off('click', handleMapClick)
      map.off('mousemove', handleMouseMove)
    }
  }, [
    map,
    initMapLayers,
    updateSourceData,
    setIsRectMode,
    afterDrawMode,
    onDrawEnd,
    addDrawnLayer,
  ])

  const handleCloseModal = () => {
    setOpen(false)
    updateSourceData(null)
  }

  const handlePropertyChange = (updates: Partial<RectDraftData>) => {
    setRectData((prev) => {
      const next = { ...prev, ...updates }
      if (!drawnLayers.some((l) => l.id === next.id)) {
        updateSourceData(next)
      }
      return next
    })
  }

  const handleSave = () => {
    const coords = buildRectRing(rectData.p1, rectData.p2)
    const feature: Feature<Polygon> = {
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [coords] },
      properties: { id: rectData.id, name: rectData.name },
    }

    addDrawnLayer({
      id: rectData.id,
      name: rectData.name,
      tool: 'rectangle',
      visible: true,
      coordinates: [rectData.p1, rectData.p2],
      metrics: { areaSqKm: rectData.areaSqKm },
      properties: {
        id: rectData.id,
        name: rectData.name,
        fillColor: rectData.fillColor,
        fillOpacity: rectData.fillOpacity / 100,
        outlineColor: rectData.outlineColor,
        p1: rectData.p1,
        p2: rectData.p2,
      },
      feature,
      createdAt: Date.now(),
    })

    updateSourceData(null)
    onDrawEnd?.({
      id: rectData.id,
      tool: 'rectangle',
      feature,
      coordinates: [rectData.p1, rectData.p2],
      properties: { ...rectData },
      metrics: { areaSqKm: rectData.areaSqKm },
    })

    setOpen(false)
    toast.success(i18n.t('mapTools.rectangle.savedToast'))
  }

  const handleDelete = () => {
    removeDrawnLayer(rectData.id)
    updateSourceData(null)
    onDrawDelete?.({ id: rectData.id, tool: 'rectangle' })
    setOpen(false)
    toast.info(i18n.t('mapTools.rectangle.deletedToast'))
  }

  const isExisting = rectDataRef.current.some((r) => r.id === rectData.id)

  return {
    map,
    isRectMode,
    setIsRectMode,
    open,
    setOpen,
    rectData,
    isExisting,
    handleCloseModal,
    handlePropertyChange,
    handleSave,
    handleDelete,
  }
}
