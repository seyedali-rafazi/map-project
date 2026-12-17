import { useCallback, useEffect, useRef, useState } from 'react'
import type { Feature, Polygon } from 'geojson'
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
  calculateDistanceKm,
  createGeoJSONCircle,
} from '../../utils/geoCalculations'
import { useDrawLayers } from '../context/DrawLayersContext'
import { useLayerVisibility } from '../context/LayerVisibilityContext'
import { useExclusiveTool, useMapTool } from '../context/MapToolContext'

export interface CircleDraftData {
  id: string
  name: string
  center: LngLatTuple
  radiusKm: number
  areaSqKm?: number
  fillColor: string
  fillOpacity: number
  outlineColor: string
}

const INITIAL_CIRCLE: CircleDraftData = {
  id: '',
  name: '',
  center: [0, 0],
  radiusKm: 1,
  fillColor: '#007aff',
  fillOpacity: 30,
  outlineColor: '#0051a8',
}

export function useDrawCircle() {
  const [isCircleMode, setIsCircleMode] = useExclusiveTool('circle')
  const { onDrawEnd, onDrawDelete, afterDrawMode } = useMapTool()
  const { isToolVisible } = useLayerVisibility()
  const { addDrawnLayer, removeDrawnLayer, drawnLayers, isEraserMode } =
    useDrawLayers()
  const map = useMapInstance()

  const [open, setOpen] = useState(false)
  const [circleData, setCircleData] = useState<CircleDraftData>(INITIAL_CIRCLE)

  const circleDataRef = useRef<CircleDraftData[]>([])
  const activeCenterRef = useRef<LngLatTuple | null>(null)
  const isCircleModeRef = useRef(isCircleMode)
  const isEraserModeRef = useRef(isEraserMode)
  isEraserModeRef.current = isEraserMode

  useEffect(() => {
    circleDataRef.current = drawnLayers
      .filter((l) => l.tool === 'circle')
      .map((l) => ({
        id: l.id,
        name: l.name,
        center:
          (l.coordinates as LngLatTuple) ||
          (l.properties?.center as LngLatTuple) ||
          [0, 0],
        radiusKm:
          (l.properties?.radiusKm as number) || l.metrics?.radiusKm || 1,
        fillColor: (l.properties?.fillColor as string) || '#007aff',
        fillOpacity: Math.round(
          ((l.properties?.fillOpacity as number) ?? 0.3) * 100
        ),
        outlineColor: (l.properties?.outlineColor as string) || '#0051a8',
        areaSqKm: l.metrics?.areaSqKm,
      }))
  }, [drawnLayers])

  const initMapLayers = useCallback(() => {
    if (!map || !isMapStyleReady(map)) return

    if (!map.getSource('custom-circle-source')) {
      map.addSource('custom-circle-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('custom-circle-fill')) {
      map.addLayer({
        id: 'custom-circle-fill',
        type: 'fill',
        source: 'custom-circle-source',
        layout: {
          visibility: isToolVisible('circle') ? 'visible' : 'none',
        },
        paint: {
          'fill-color': ['get', 'fillColor'],
          'fill-opacity': ['get', 'fillOpacity'],
        },
      })
    }

    if (!map.getLayer('custom-circle-outline')) {
      map.addLayer({
        id: 'custom-circle-outline',
        type: 'line',
        source: 'custom-circle-source',
        layout: {
          visibility: isToolVisible('circle') ? 'visible' : 'none',
        },
        paint: {
          'line-color': ['get', 'outlineColor'],
          'line-width': 2.5,
        },
      })
    }
  }, [map, isToolVisible])

  const updateSourceData = useCallback(
    (draftCircle: CircleDraftData | null) => {
      if (!map || !isMapStyleReady(map)) return
      initMapLayers()

      const features: Feature<Polygon>[] = draftCircle?.center
        ? [
            {
              type: 'Feature',
              properties: {
                id: draftCircle.id || 'draft-circle',
                name: draftCircle.name || 'Draft Circle',
                fillColor: draftCircle.fillColor || '#007aff',
                fillOpacity: (draftCircle.fillOpacity ?? 30) / 100,
                outlineColor: draftCircle.outlineColor || '#007aff',
              },
              geometry: {
                type: 'Polygon',
                coordinates: [
                  createGeoJSONCircle(
                    draftCircle.center,
                    draftCircle.radiusKm || 1
                  ),
                ],
              },
            },
          ]
        : []

      setGeoJsonSource(map, 'custom-circle-source', {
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
    isCircleModeRef.current = isCircleMode
    if (map?.getCanvas()) {
      map.getCanvas().style.cursor = isCircleMode ? 'crosshair' : ''
    }

    if (!isCircleMode) {
      activeCenterRef.current = null
      if (!open) updateSourceData(null)
    }
  }, [isCircleMode, map, updateSourceData, open])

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
        map.getLayer('custom-circle-fill') ? 'custom-circle-fill' : '',
      ].filter(Boolean)

      if (!isCircleModeRef.current && layersToCheck.length > 0) {
        const features = map.queryRenderedFeatures(e.point, {
          layers: layersToCheck,
        })
        if (features.length > 0) {
          const clickedId = features[0].properties?.id
          const circle = circleDataRef.current.find((c) => c.id === clickedId)
          if (circle) {
            e.preventDefault()
            setCircleData(circle)
            setOpen(true)
            return
          }
        }
      }

      if (!isCircleModeRef.current) return

      const point = roundCoord(e.lngLat.lng, e.lngLat.lat)
      if (!activeCenterRef.current) {
        activeCenterRef.current = point
        toast.info(i18n.t('mapTools.circle.radiusHint'))
        return
      }

      const center = activeCenterRef.current
      const effectiveRadius = Math.max(
        0.05,
        parseFloat(calculateDistanceKm(center, point).toFixed(2))
      )
      const areaSqKm = parseFloat(
        (Math.PI * effectiveRadius * effectiveRadius).toFixed(2)
      )

      const newCircle: CircleDraftData = {
        ...INITIAL_CIRCLE,
        id: `circle-${Date.now()}`,
        name: `Circle ${circleDataRef.current.length + 1}`,
        center,
        radiusKm: effectiveRadius,
        areaSqKm,
      }

      if (afterDrawMode === 'auto-save') {
        const circlePolygon = createGeoJSONCircle(
          newCircle.center,
          newCircle.radiusKm
        )
        const feature: Feature<Polygon> = {
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [circlePolygon] },
          properties: { id: newCircle.id, name: newCircle.name },
        }
        addDrawnLayer({
          id: newCircle.id,
          name: newCircle.name,
          tool: 'circle',
          visible: true,
          coordinates: newCircle.center,
          metrics: { radiusKm: newCircle.radiusKm, areaSqKm: newCircle.areaSqKm },
          properties: {
            id: newCircle.id,
            name: newCircle.name,
            fillColor: newCircle.fillColor,
            fillOpacity: newCircle.fillOpacity / 100,
            outlineColor: newCircle.outlineColor,
            center: newCircle.center,
            radiusKm: newCircle.radiusKm,
          },
          feature,
          createdAt: Date.now(),
        })
        updateSourceData(null)
        onDrawEnd?.({
          id: newCircle.id,
          tool: 'circle',
          feature,
          coordinates: newCircle.center,
          properties: { ...newCircle },
          metrics: { radiusKm: newCircle.radiusKm, areaSqKm: newCircle.areaSqKm },
        })
        toast.success(i18n.t('mapTools.circle.createdToast', { radius: newCircle.radiusKm }))
      } else {
        setCircleData(newCircle)
        setOpen(true)
        updateSourceData(newCircle)
      }

      activeCenterRef.current = null
      setIsCircleMode(false)
    }

    const handleMouseMove = (e: MapMouseEvent) => {
      if (!isCircleModeRef.current || !activeCenterRef.current) return
      const radiusKm = Math.max(
        0.05,
        calculateDistanceKm(activeCenterRef.current, [e.lngLat.lng, e.lngLat.lat])
      )
      updateSourceData({
        ...INITIAL_CIRCLE,
        id: 'draft-circle',
        center: activeCenterRef.current,
        radiusKm,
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
    setIsCircleMode,
    afterDrawMode,
    onDrawEnd,
    addDrawnLayer,
  ])

  const handleCloseModal = () => {
    setOpen(false)
    updateSourceData(null)
  }

  const handlePropertyChange = (updates: Partial<CircleDraftData>) => {
    setCircleData((prev) => {
      const next = { ...prev, ...updates }
      if (!drawnLayers.some((l) => l.id === next.id)) {
        updateSourceData(next)
      }
      return next
    })
  }

  const handleSave = () => {
    const circlePolygon = createGeoJSONCircle(
      circleData.center,
      circleData.radiusKm
    )
    const feature: Feature<Polygon> = {
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [circlePolygon] },
      properties: { id: circleData.id, name: circleData.name },
    }

    addDrawnLayer({
      id: circleData.id,
      name: circleData.name,
      tool: 'circle',
      visible: true,
      coordinates: circleData.center,
      metrics: { radiusKm: circleData.radiusKm, areaSqKm: circleData.areaSqKm },
      properties: {
        id: circleData.id,
        name: circleData.name,
        fillColor: circleData.fillColor,
        fillOpacity: circleData.fillOpacity / 100,
        outlineColor: circleData.outlineColor,
        center: circleData.center,
        radiusKm: circleData.radiusKm,
      },
      feature,
      createdAt: Date.now(),
    })

    updateSourceData(null)
    onDrawEnd?.({
      id: circleData.id,
      tool: 'circle',
      feature,
      coordinates: circleData.center,
      properties: { ...circleData },
      metrics: { radiusKm: circleData.radiusKm, areaSqKm: circleData.areaSqKm },
    })

    setOpen(false)
    toast.success(i18n.t('mapTools.circle.savedToast'))
  }

  const handleDelete = () => {
    removeDrawnLayer(circleData.id)
    updateSourceData(null)
    onDrawDelete?.({ id: circleData.id, tool: 'circle' })
    setOpen(false)
    toast.info(i18n.t('mapTools.circle.deletedToast'))
  }

  const isExisting = circleDataRef.current.some((c) => c.id === circleData.id)

  return {
    map,
    isCircleMode,
    setIsCircleMode,
    open,
    setOpen,
    circleData,
    isExisting,
    handleCloseModal,
    handlePropertyChange,
    handleSave,
    handleDelete,
  }
}
