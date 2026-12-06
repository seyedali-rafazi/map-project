import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useMapInstance } from './MapInstanceContext'
import { useLayerVisibility } from './LayerVisibilityContext'
import { useMapTool } from './MapToolContext'
import { toast } from './ToastContext'

const DrawLayersContext = createContext(null)

export function DrawLayersProvider({
  children,
  initialLayers = [],
  onLayersChange,
}) {
  const [drawnLayers, setDrawnLayers] = useState(initialLayers)
  const [isEraserMode, setIsEraserMode] = useState(false)
  const [activeSelectedLayerId, setActiveSelectedLayerId] = useState(null)

  const map = useMapInstance()
  const { isToolVisible, visibility } = useLayerVisibility()
  const { setActiveTool, activeTool, onDrawDelete } = useMapTool()

  const drawnLayersRef = useRef(drawnLayers)
  drawnLayersRef.current = drawnLayers

  const isEraserModeRef = useRef(isEraserMode)
  isEraserModeRef.current = isEraserMode

  // Deactivate eraser when another drawing tool activates
  useEffect(() => {
    if (activeTool && isEraserMode) {
      setIsEraserMode(false)
    }
  }, [activeTool, isEraserMode])

  const isMapStyleReady = useCallback(() => {
    if (!map) return false
    try {
      const s = map.getStyle()
      return Boolean(s && s.layers)
    } catch {
      return false
    }
  }, [map])

  const initUnifiedLayers = useCallback(() => {
    if (!isMapStyleReady()) return

    if (!map.getSource('custom-draw-shapes-source')) {
      map.addSource('custom-draw-shapes-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('custom-draw-shapes-fill')) {
      map.addLayer({
        id: 'custom-draw-shapes-fill',
        type: 'fill',
        source: 'custom-draw-shapes-source',
        layout: { visibility: 'visible' },
        paint: {
          'fill-color': ['coalesce', ['get', 'fillColor'], '#007aff'],
          'fill-opacity': ['coalesce', ['get', 'fillOpacity'], 0.3],
        },
      })
    }

    if (!map.getLayer('custom-draw-shapes-outline')) {
      map.addLayer({
        id: 'custom-draw-shapes-outline',
        type: 'line',
        source: 'custom-draw-shapes-source',
        layout: {
          visibility: 'visible',
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': ['coalesce', ['get', 'outlineColor'], '#0051a8'],
          'line-width': ['coalesce', ['get', 'lineWidth'], 2.5],
        },
      })
    }

    if (!map.getSource('custom-draw-lines-source')) {
      map.addSource('custom-draw-lines-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('custom-draw-lines-layer')) {
      map.addLayer({
        id: 'custom-draw-lines-layer',
        type: 'line',
        source: 'custom-draw-lines-source',
        layout: {
          visibility: 'visible',
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': ['coalesce', ['get', 'color'], '#007aff'],
          'line-width': ['coalesce', ['get', 'width'], 3],
          'line-opacity': ['coalesce', ['get', 'opacity'], 1],
        },
      })
    }

    try {
      if (
        map.getLayer('custom-draw-shapes-fill') &&
        map.getLayer('custom-draw-shapes-outline')
      ) {
        map.moveLayer('custom-draw-shapes-outline')
      }
      if (map.getLayer('custom-draw-lines-layer')) {
        map.moveLayer('custom-draw-lines-layer')
      }
    } catch {
      // ignore
    }
  }, [map, isMapStyleReady])

  const syncMapFeatures = useCallback(
    (layersToSync?: any[]) => {
      if (!isMapStyleReady()) return
      initUnifiedLayers()

      const shapeFeatures = []
      const lineFeatures = []
      const activeLayers = layersToSync ?? drawnLayersRef.current

      activeLayers.forEach((item) => {
        const categoryVisible = isToolVisible(item.tool)
        if (!categoryVisible || item.visible === false) return

        const fillColor = item.properties?.fillColor || '#007aff'
        const fillOpacity =
          typeof item.properties?.fillOpacity === 'number' &&
          !Number.isNaN(item.properties.fillOpacity)
            ? item.properties.fillOpacity
            : 0.3
        const outlineColor =
          item.properties?.outlineColor || item.properties?.lineColor || '#0051a8'
        const lineWidth =
          typeof item.properties?.lineWidth === 'number' &&
          !Number.isNaN(item.properties.lineWidth)
            ? item.properties.lineWidth
            : 2.5

        const lineColor =
          item.properties?.color || item.properties?.lineColor || '#007aff'
        const lineWidthVal =
          typeof item.properties?.width === 'number' &&
          !Number.isNaN(item.properties.width)
            ? item.properties.width
            : lineWidth
        const lineOpacity =
          typeof item.properties?.opacity === 'number' &&
          !Number.isNaN(item.properties.opacity)
            ? item.properties.opacity
            : 1

        const feature = {
          ...item.feature,
          properties: {
            ...(item.feature?.properties || {}),
            ...item.properties,
            id: item.id,
            name: item.name,
            tool: item.tool,
            fillColor,
            fillOpacity,
            outlineColor,
            lineWidth,
            color: lineColor,
            width: lineWidthVal,
            opacity: lineOpacity,
          },
        }

        if (
          item.tool === 'rectangle' ||
          item.tool === 'circle' ||
          item.tool === 'polygon'
        ) {
          shapeFeatures.push(feature)
        } else if (
          item.tool === 'line' ||
          item.tool === 'freedraw' ||
          item.tool === 'intersection'
        ) {
          lineFeatures.push(feature)
        }
      })

      const shapesSource = map.getSource('custom-draw-shapes-source')
      if (shapesSource && typeof shapesSource.setData === 'function') {
        shapesSource.setData({
          type: 'FeatureCollection',
          features: shapeFeatures,
        })
      }

      const linesSource = map.getSource('custom-draw-lines-source')
      if (linesSource && typeof linesSource.setData === 'function') {
        linesSource.setData({
          type: 'FeatureCollection',
          features: lineFeatures,
        })
      }

      try {
        map.triggerRepaint()
      } catch {
        // ignore
      }
    },
    [map, initUnifiedLayers, isToolVisible, isMapStyleReady]
  )

  useEffect(() => {
    if (!map) return

    const handleStyleData = () => {
      initUnifiedLayers()
      syncMapFeatures()
    }

    if (isMapStyleReady()) {
      initUnifiedLayers()
      syncMapFeatures()
    }

    map.on('load', handleStyleData)
    map.on('style.load', handleStyleData)
    map.on('styledata', handleStyleData)
    return () => {
      map.off('load', handleStyleData)
      map.off('style.load', handleStyleData)
      map.off('styledata', handleStyleData)
    }
  }, [map, isMapStyleReady, initUnifiedLayers, syncMapFeatures])

  useEffect(() => {
    syncMapFeatures()
  }, [drawnLayers, visibility, syncMapFeatures])

  useEffect(() => {
    onLayersChange?.(drawnLayers)
  }, [drawnLayers, onLayersChange])

  const removeDrawnLayer = useCallback(
    (id) => {
      const target = drawnLayersRef.current.find((l) => l.id === id)
      setDrawnLayers((prev) => {
        const next = prev.filter((layer) => layer.id !== id)
        drawnLayersRef.current = next
        syncMapFeatures(next)
        return next
      })
      if (target) {
        onDrawDelete?.({ id: target.id, tool: target.tool })
      }
    },
    [syncMapFeatures, onDrawDelete]
  )

  // Interactive Eraser Mode map interactions
  useEffect(() => {
    if (!map) return

    const canvas = map.getCanvas()
    if (canvas) {
      canvas.style.cursor = isEraserMode ? 'not-allowed' : ''
    }

    const handleEraserClick = (e) => {
      if (!isEraserModeRef.current) return

      const interactiveLayers = [
        'custom-draw-shapes-fill',
        'custom-draw-shapes-outline',
        'custom-draw-lines-layer',
        'custom-markers-layer',
        'custom-markers-base-circle',
        'custom-lines-layer',
        'custom-freedraw-layer',
        'intersection-lines-layer',
        'intersection-points-layer',
      ].filter((layerId) => map.getLayer(layerId))

      if (interactiveLayers.length === 0) return

      const features = map.queryRenderedFeatures(e.point, {
        layers: interactiveLayers,
      })

      if (features && features.length > 0) {
        e.preventDefault()
        const clickedId = features[0].properties?.id
        if (clickedId) {
          const itemToDelete = drawnLayersRef.current.find(
            (l) => l.id === clickedId
          )
          removeDrawnLayer(clickedId)
          toast.success(`Erased ${itemToDelete?.name || 'drawn layer'}`)
        }
      }
    }

    map.on('click', handleEraserClick)
    return () => {
      map.off('click', handleEraserClick)
      if (canvas && isEraserModeRef.current) {
        canvas.style.cursor = ''
      }
    }
  }, [map, isEraserMode, removeDrawnLayer])

  const addDrawnLayer = useCallback(
    (layer) => {
      setDrawnLayers((prev) => {
        const existingIdx = prev.findIndex((l) => l.id === layer.id)
        const next =
          existingIdx >= 0
            ? prev.map((l, i) => (i === existingIdx ? layer : l))
            : [...prev, layer]
        drawnLayersRef.current = next
        syncMapFeatures(next)
        return next
      })
    },
    [syncMapFeatures]
  )

  const updateDrawnLayer = useCallback(
    (id, updates) => {
      setDrawnLayers((prev) => {
        const next = prev.map((layer) =>
          layer.id === id ? { ...layer, ...updates } : layer
        )
        drawnLayersRef.current = next
        syncMapFeatures(next)
        return next
      })
    },
    [syncMapFeatures]
  )

  const clearAllDrawnLayers = useCallback(() => {
    drawnLayersRef.current = []
    setDrawnLayers([])
    syncMapFeatures([])
    toast.info('All drawn layers cleared')
  }, [syncMapFeatures])

  const reorderDrawnLayers = useCallback(
    (fromIndex, toIndex) => {
      setDrawnLayers((prev) => {
        if (
          fromIndex < 0 ||
          fromIndex >= prev.length ||
          toIndex < 0 ||
          toIndex >= prev.length
        ) {
          return prev
        }
        const next = [...prev]
        const [movedItem] = next.splice(fromIndex, 1)
        next.splice(toIndex, 0, movedItem)
        drawnLayersRef.current = next
        syncMapFeatures(next)
        return next
      })
    },
    [syncMapFeatures]
  )

  const toggleLayerVisibility = useCallback(
    (id) => {
      setDrawnLayers((prev) => {
        const next = prev.map((layer) =>
          layer.id === id ? { ...layer, visible: !layer.visible } : layer
        )
        drawnLayersRef.current = next
        syncMapFeatures(next)
        return next
      })
    },
    [syncMapFeatures]
  )

  const setLayerVisibility = useCallback(
    (id, visible) => {
      setDrawnLayers((prev) => {
        const next = prev.map((layer) =>
          layer.id === id ? { ...layer, visible } : layer
        )
        drawnLayersRef.current = next
        syncMapFeatures(next)
        return next
      })
    },
    [syncMapFeatures]
  )

  const setAllDrawnLayersVisibility = useCallback(
    (visible) => {
      setDrawnLayers((prev) => {
        const next = prev.map((layer) => ({ ...layer, visible }))
        drawnLayersRef.current = next
        syncMapFeatures(next)
        return next
      })
    },
    [syncMapFeatures]
  )

  const toggleEraserMode = useCallback(() => {
    setIsEraserMode((prev) => {
      const next = !prev
      if (next) {
        setActiveTool(null)
        toast.info(
          'Interactive Eraser Mode active: click any drawn shape to erase it'
        )
      } else {
        toast.info('Eraser Mode deactivated')
      }
      return next
    })
  }, [setActiveTool])

  const zoomToLayer = useCallback(
    (id) => {
      if (!map) return
      const targetLayer = drawnLayersRef.current.find((l) => l.id === id)
      if (!targetLayer) return

      try {
        const coords = targetLayer.coordinates
        const geom = targetLayer.feature?.geometry

        if (targetLayer.tool === 'marker' && coords) {
          map.flyTo({
            center: [coords[0], coords[1]],
            zoom: Math.max(map.getZoom(), 12),
            essential: true,
          })
          return
        }

        let minLng = Infinity
        let maxLng = -Infinity
        let minLat = Infinity
        let maxLat = -Infinity

        const processCoord = (pt) => {
          if (!Array.isArray(pt) || pt.length < 2) return
          const [lng, lat] = pt
          if (lng < minLng) minLng = lng
          if (lng > maxLng) maxLng = lng
          if (lat < minLat) minLat = lat
          if (lat > maxLat) maxLat = lat
        }

        if (geom?.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
          geom.coordinates[0].forEach(processCoord)
        } else if (
          geom?.type === 'LineString' &&
          Array.isArray(geom.coordinates)
        ) {
          geom.coordinates.forEach(processCoord)
        } else if (Array.isArray(coords)) {
          coords.forEach(processCoord)
        }

        if (
          Number.isFinite(minLng) &&
          Number.isFinite(maxLng) &&
          Number.isFinite(minLat) &&
          Number.isFinite(maxLat)
        ) {
          map.fitBounds(
            [
              [minLng, minLat],
              [maxLng, maxLat],
            ],
            { padding: 80, maxZoom: 16, duration: 900 }
          )
        } else if (targetLayer.tool === 'circle' && coords) {
          map.flyTo({
            center: coords,
            zoom: Math.max(map.getZoom(), 12),
            essential: true,
          })
        }
      } catch (err) {
        console.error('Failed to zoom to layer:', err)
      }
    },
    [map]
  )

  const value = useMemo(
    () => ({
      drawnLayers,
      isEraserMode,
      setIsEraserMode,
      toggleEraserMode,
      addDrawnLayer,
      updateDrawnLayer,
      removeDrawnLayer,
      clearAllDrawnLayers,
      reorderDrawnLayers,
      toggleLayerVisibility,
      setLayerVisibility,
      setAllDrawnLayersVisibility,
      zoomToLayer,
      activeSelectedLayerId,
      setActiveSelectedLayerId,
    }),
    [
      drawnLayers,
      isEraserMode,
      toggleEraserMode,
      addDrawnLayer,
      updateDrawnLayer,
      removeDrawnLayer,
      clearAllDrawnLayers,
      reorderDrawnLayers,
      toggleLayerVisibility,
      setLayerVisibility,
      setAllDrawnLayersVisibility,
      zoomToLayer,
      activeSelectedLayerId,
    ]
  )

  return (
    <DrawLayersContext.Provider value={value}>
      {children}
    </DrawLayersContext.Provider>
  )
}

export function useDrawLayers() {
  const context = useContext(DrawLayersContext)
  if (!context) {
    throw new Error('useDrawLayers must be used within a DrawLayersProvider')
  }
  return context
}

export default DrawLayersContext
