import { useCallback, useEffect, useRef, useState } from 'react'
import type { Feature, Point } from 'geojson'
import type { MapMouseEvent } from 'maplibre-gl'
import i18n from '../../../i18n'
import { toast } from '../../../shared/components/ui/Toast'
import { useMapInstance } from '../../core/MapInstanceContext'
import { isMapStyleReady, setGeoJsonSource } from '../../core/mapUtils'
import { generateMarkerSvg } from '../../utils/generateMarkerSvg'
import { useDrawLayers } from '../context/DrawLayersContext'
import { useLayerVisibility } from '../context/LayerVisibilityContext'
import { useExclusiveTool, useMapTool } from '../context/MapToolContext'

export interface MarkerDraftData {
  id: string
  name: string
  lat: number
  lon: number
  markerColor: string
  iconType: string
  iconColor: string
  size: number
  opacity: number
  visible?: boolean
}

const INITIAL_MARKER: MarkerDraftData = {
  id: '',
  name: '',
  lat: 35.6892,
  lon: 51.389,
  markerColor: '#ff3b30',
  iconType: 'star',
  iconColor: '#ffffff',
  size: 38,
  opacity: 100,
}

export function useDrawMarker() {
  const [isDrawing, setIsDrawing] = useExclusiveTool('marker')
  const { onDrawEnd, onDrawDelete, afterDrawMode } = useMapTool()
  const { isToolVisible } = useLayerVisibility()
  const { addDrawnLayer, removeDrawnLayer, drawnLayers, isEraserMode } =
    useDrawLayers()
  const map = useMapInstance()

  const [open, setOpen] = useState(false)
  const [markerData, setMarkerData] = useState<MarkerDraftData>(INITIAL_MARKER)

  const markersRef = useRef<MarkerDraftData[]>([])
  const isDrawingRef = useRef(isDrawing)
  isDrawingRef.current = isDrawing
  const markerDataRef = useRef(markerData)
  markerDataRef.current = markerData
  const isEraserModeRef = useRef(isEraserMode)
  isEraserModeRef.current = isEraserMode

  useEffect(() => {
    isDrawingRef.current = isDrawing
    if (map?.getCanvas()) {
      map.getCanvas().style.cursor = isDrawing ? 'crosshair' : ''
    }
  }, [isDrawing, map])

  const initMapLayers = useCallback(() => {
    if (!map || !isMapStyleReady(map)) return

    const currentFeatures: Feature<Point>[] = markersRef.current
      .filter((m) => m.visible !== false)
      .map((m) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [m.lon, m.lat] },
        properties: {
          id: m.id,
          name: m.name,
          imageId: `marker-img-${m.id}`,
          markerColor: m.markerColor || '#ff3b30',
        },
      }))

    if (!map.getSource('custom-markers-source')) {
      map.addSource('custom-markers-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: currentFeatures },
      })
    }

    if (!map.getLayer('custom-markers-base-circle')) {
      map.addLayer({
        id: 'custom-markers-base-circle',
        type: 'circle',
        source: 'custom-markers-source',
        layout: {
          visibility: isToolVisible('marker') ? 'visible' : 'none',
        },
        paint: {
          'circle-radius': 7,
          'circle-color': ['coalesce', ['get', 'markerColor'], '#ff3b30'],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      })
    }

    if (!map.getLayer('custom-markers-layer')) {
      map.addLayer({
        id: 'custom-markers-layer',
        type: 'symbol',
        source: 'custom-markers-source',
        layout: {
          'icon-image': ['get', 'imageId'],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'icon-anchor': 'bottom',
          'text-field': ['get', 'name'],
          'text-font': ['Arial Bold'],
          'text-offset': [0, 0.6],
          'text-anchor': 'top',
          'text-size': 13,
          'text-allow-overlap': true,
          'text-ignore-placement': true,
          visibility: isToolVisible('marker') ? 'visible' : 'none',
        },
        paint: {
          'text-halo-color': '#ffffff',
          'text-halo-width': 2,
          'text-color': '#222222',
        },
      })
    }

    if (!map.getSource('draft-marker-source')) {
      map.addSource('draft-marker-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('draft-marker-base-circle')) {
      map.addLayer({
        id: 'draft-marker-base-circle',
        type: 'circle',
        source: 'draft-marker-source',
        paint: {
          'circle-radius': 8,
          'circle-color': ['coalesce', ['get', 'markerColor'], '#ff3b30'],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      })
    }

    if (!map.getLayer('draft-marker-layer')) {
      map.addLayer({
        id: 'draft-marker-layer',
        type: 'symbol',
        source: 'draft-marker-source',
        layout: {
          'icon-image': ['get', 'imageId'],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'icon-anchor': 'bottom',
          'text-field': ['get', 'name'],
          'text-font': ['Arial Bold'],
          'text-offset': [0, 0.6],
          'text-anchor': 'top',
          'text-size': 13,
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        },
        paint: {
          'text-halo-color': '#ffffff',
          'text-halo-width': 2,
          'text-color': '#222222',
        },
      })
    }
  }, [map, isToolVisible])

  const loadMarkerImage = useCallback(
    (marker: MarkerDraftData, onAdded?: () => void) => {
      if (!map) return
      const svgDataUrl = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
        generateMarkerSvg(marker)
      )}`
      const img = new Image(marker.size, marker.size)
      img.onload = () => {
        const imageId = `marker-img-${marker.id}`
        try {
          if (map.hasImage(imageId)) map.removeImage(imageId)
          map.addImage(imageId, img)
          map.triggerRepaint()
        } catch {
          // Ignore
        }
        onAdded?.()
      }
      img.src = svgDataUrl
    },
    [map]
  )

  const restoreMarkerImages = useCallback(() => {
    if (!map || markersRef.current.length === 0) return
    markersRef.current.forEach((m) => loadMarkerImage(m))
  }, [map, loadMarkerImage])

  const updateGeojsonSource = useCallback(
    (currentMarkers: MarkerDraftData[]) => {
      if (!map || !isMapStyleReady(map)) return
      initMapLayers()

      const features: Feature<Point>[] = currentMarkers
        .filter((m) => m.visible !== false)
        .map((m) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [m.lon, m.lat] },
          properties: {
            id: m.id,
            name: m.name,
            imageId: `marker-img-${m.id}`,
            markerColor: m.markerColor || '#ff3b30',
          },
        }))

      setGeoJsonSource(map, 'custom-markers-source', {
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

  const updateDraftMarkerSource = useCallback(
    (draft: MarkerDraftData | null) => {
      if (!map || !isMapStyleReady(map)) return
      initMapLayers()

      const features: Feature<Point>[] = draft
        ? [
            {
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [draft.lon, draft.lat] },
              properties: {
                id: draft.id,
                name: draft.name,
                imageId: `marker-img-${draft.id}`,
                markerColor: draft.markerColor || '#ff3b30',
              },
            },
          ]
        : []

      setGeoJsonSource(map, 'draft-marker-source', {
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

  const saveMarkerImageToMap = useCallback(
    (marker: MarkerDraftData) => {
      loadMarkerImage(marker, () => {
        if (markersRef.current.some((m) => m.id === marker.id)) {
          updateGeojsonSource(markersRef.current)
        } else {
          updateDraftMarkerSource(marker)
        }
      })
    },
    [loadMarkerImage, updateGeojsonSource, updateDraftMarkerSource]
  )

  useEffect(() => {
    const currentMarkers: MarkerDraftData[] = drawnLayers
      .filter((l) => l.tool === 'marker')
      .map((l) => {
        const coords = l.coordinates as [number, number] | undefined
        return {
          ...INITIAL_MARKER,
          ...(l.properties as Partial<MarkerDraftData>),
          id: l.id,
          name: l.name,
          visible: l.visible !== false,
          lon: coords?.[0] ?? (l.properties?.lon as number) ?? 0,
          lat: coords?.[1] ?? (l.properties?.lat as number) ?? 0,
          markerColor:
            (l.properties?.markerColor as string) ||
            (l.properties?.color as string) ||
            '#ff3b30',
          iconType: (l.properties?.iconType as string) || 'star',
          iconColor: (l.properties?.iconColor as string) || '#ffffff',
          size: (l.properties?.size as number) || 38,
          opacity: (l.properties?.opacity as number) ?? 100,
        }
      })
    markersRef.current = currentMarkers
    updateGeojsonSource(currentMarkers)
    restoreMarkerImages()
  }, [drawnLayers, updateGeojsonSource, restoreMarkerImages])

  useEffect(() => {
    if (!map) return

    const onStyleLoad = () => {
      initMapLayers()
      restoreMarkerImages()
      updateGeojsonSource(markersRef.current)
    }

    if (isMapStyleReady(map)) initMapLayers()
    map.on('style.load', onStyleLoad)

    const handleMapClick = (e: MapMouseEvent) => {
      if (isEraserModeRef.current) return

      if (!isDrawingRef.current && map.getLayer('custom-markers-layer')) {
        const layersToQuery = ['custom-markers-layer']
        if (map.getLayer('custom-markers-base-circle')) {
          layersToQuery.push('custom-markers-base-circle')
        }
        const features = map.queryRenderedFeatures(e.point, {
          layers: layersToQuery,
        })
        if (features.length > 0) {
          e.preventDefault()
          const clickedId = features[0].properties?.id
          const marker = markersRef.current.find((m) => m.id === clickedId)
          if (marker) {
            setMarkerData(marker)
            setOpen(true)
            saveMarkerImageToMap(marker)
            updateDraftMarkerSource(marker)
          }
          return
        }
      }

      if (!isDrawingRef.current) return

      const newMarker: MarkerDraftData = {
        ...INITIAL_MARKER,
        id: `marker-${Date.now()}`,
        name: `Marker ${markersRef.current.length + 1}`,
        lat: parseFloat(e.lngLat.lat.toFixed(5)),
        lon: parseFloat(e.lngLat.lng.toFixed(5)),
      }

      if (afterDrawMode === 'auto-save') {
        const feature: Feature<Point> = {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [newMarker.lon, newMarker.lat] },
          properties: { id: newMarker.id, name: newMarker.name },
        }
        saveMarkerImageToMap(newMarker)
        addDrawnLayer({
          id: newMarker.id,
          name: newMarker.name,
          tool: 'marker',
          visible: true,
          coordinates: [newMarker.lon, newMarker.lat],
          properties: { ...newMarker },
          feature,
          createdAt: Date.now(),
        })
        onDrawEnd?.({
          id: newMarker.id,
          tool: 'marker',
          feature,
          coordinates: [newMarker.lon, newMarker.lat],
          properties: { ...newMarker },
        })
        toast.success(i18n.t('mapTools.marker.addedToast'))
        setIsDrawing(false)
      } else {
        setMarkerData(newMarker)
        setOpen(true)
        setIsDrawing(false)
        saveMarkerImageToMap(newMarker)
        updateDraftMarkerSource(newMarker)
      }
    }

    const handleMissingImage = (e: { id?: string }) => {
      const id = e?.id
      if (id && id.startsWith('marker-img-')) {
        const markerId = id.replace('marker-img-', '')
        const targetMarker =
          markersRef.current.find((m) => m.id === markerId) ||
          (markerDataRef.current?.id === markerId ? markerDataRef.current : null)
        if (targetMarker && !map.hasImage(id)) {
          loadMarkerImage(targetMarker)
        }
      }
    }

    map.on('styleimagemissing', handleMissingImage)
    map.on('click', handleMapClick)

    return () => {
      map.off('style.load', onStyleLoad)
      map.off('styleimagemissing', handleMissingImage)
      map.off('click', handleMapClick)
    }
  }, [
    map,
    initMapLayers,
    restoreMarkerImages,
    updateGeojsonSource,
    setIsDrawing,
    afterDrawMode,
    onDrawEnd,
    addDrawnLayer,
    saveMarkerImageToMap,
    updateDraftMarkerSource,
    loadMarkerImage,
  ])

  const handlePropertyChange = (updates: Partial<MarkerDraftData>) => {
    setMarkerData((prev) => {
      const next = { ...prev, ...updates }
      saveMarkerImageToMap(next)
      updateDraftMarkerSource(next)
      return next
    })
  }

  const handleCloseModal = () => {
    updateDraftMarkerSource(null)
    setOpen(false)
  }

  const handleSave = () => {
    const feature: Feature<Point> = {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [markerData.lon, markerData.lat] },
      properties: { id: markerData.id, name: markerData.name },
    }

    saveMarkerImageToMap(markerData)
    updateDraftMarkerSource(null)
    addDrawnLayer({
      id: markerData.id,
      name: markerData.name,
      tool: 'marker',
      visible: true,
      coordinates: [markerData.lon, markerData.lat],
      properties: { ...markerData },
      feature,
      createdAt: Date.now(),
    })

    onDrawEnd?.({
      id: markerData.id,
      tool: 'marker',
      feature,
      coordinates: [markerData.lon, markerData.lat],
      properties: { ...markerData },
    })

    setOpen(false)
    toast.success(i18n.t('mapTools.marker.savedToast'))
  }

  const handleDelete = () => {
    if (map && map.hasImage(`marker-img-${markerData.id}`)) {
      map.removeImage(`marker-img-${markerData.id}`)
    }
    updateDraftMarkerSource(null)
    removeDrawnLayer(markerData.id)
    onDrawDelete?.({ id: markerData.id, tool: 'marker' })
    setOpen(false)
    toast.info(i18n.t('mapTools.marker.removedToast'))
  }

  const isExisting = markersRef.current.some((m) => m.id === markerData.id)

  return {
    map,
    isDrawing,
    setIsDrawing,
    open,
    setOpen,
    markerData,
    isExisting,
    handlePropertyChange,
    handleCloseModal,
    handleSave,
    handleDelete,
  }
}
