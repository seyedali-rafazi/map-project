import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { MapMouseEvent } from 'maplibre-gl'
import i18n from '../../../i18n'
import { toast } from '../../../shared/components/ui/Toast'
import { useMapInstance } from '../../core/MapInstanceContext'
import { isMapStyleReady } from '../../core/mapUtils'
import {
  ensureUnifiedDrawLayers,
  queryDrawnLayerIdAtPoint,
  syncDrawnFeaturesOnMap,
  zoomMapToDrawnLayer,
} from '../services/drawLayersMapSync'
import type { DrawnLayerItem } from '../types/mapTools.types'
import { useLayerVisibility } from './LayerVisibilityContext'
import { useMapTool } from './MapToolContext'

export interface DrawLayersContextValue {
  drawnLayers: DrawnLayerItem[]
  isEraserMode: boolean
  setIsEraserMode: (val: boolean) => void
  toggleEraserMode: () => void
  addDrawnLayer: (layer: DrawnLayerItem) => void
  updateDrawnLayer: (id: string, updates: Partial<DrawnLayerItem>) => void
  removeDrawnLayer: (id: string) => void
  clearAllDrawnLayers: () => void
  reorderDrawnLayers: (fromIndex: number, toIndex: number) => void
  toggleLayerVisibility: (id: string) => void
  setLayerVisibility: (id: string, visible: boolean) => void
  setAllDrawnLayersVisibility: (visible: boolean) => void
  zoomToLayer: (id: string) => void
  activeSelectedLayerId: string | null
  setActiveSelectedLayerId: (id: string | null) => void
}

const DrawLayersContext = createContext<DrawLayersContextValue | null>(null)

export interface DrawLayersProviderProps {
  children: ReactNode
  initialLayers?: DrawnLayerItem[]
  onLayersChange?: (layers: DrawnLayerItem[]) => void
}

export function DrawLayersProvider({
  children,
  initialLayers = [],
  onLayersChange,
}: DrawLayersProviderProps) {
  const [drawnLayers, setDrawnLayers] = useState<DrawnLayerItem[]>(initialLayers)
  const [isEraserMode, setIsEraserMode] = useState(false)
  const [activeSelectedLayerId, setActiveSelectedLayerId] = useState<
    string | null
  >(null)

  const map = useMapInstance()
  const { isToolVisible, visibility } = useLayerVisibility()
  const { setActiveTool, activeTool, onDrawDelete } = useMapTool()

  const drawnLayersRef = useRef(drawnLayers)
  drawnLayersRef.current = drawnLayers

  const isEraserModeRef = useRef(isEraserMode)
  isEraserModeRef.current = isEraserMode

  useEffect(() => {
    if (activeTool && isEraserMode) {
      setIsEraserMode(false)
    }
  }, [activeTool, isEraserMode])

  const syncMapFeatures = useCallback(
    (layersToSync?: DrawnLayerItem[]) => {
      if (!map) return
      syncDrawnFeaturesOnMap(
        map,
        layersToSync ?? drawnLayersRef.current,
        isToolVisible
      )
    },
    [map, isToolVisible]
  )

  useEffect(() => {
    if (!map) return

    const handleStyleData = () => {
      ensureUnifiedDrawLayers(map)
      syncMapFeatures()
    }

    if (isMapStyleReady(map)) {
      handleStyleData()
    }

    map.on('load', handleStyleData)
    map.on('style.load', handleStyleData)
    map.on('styledata', handleStyleData)
    return () => {
      map.off('load', handleStyleData)
      map.off('style.load', handleStyleData)
      map.off('styledata', handleStyleData)
    }
  }, [map, syncMapFeatures])

  useEffect(() => {
    syncMapFeatures()
  }, [drawnLayers, visibility, syncMapFeatures])

  useEffect(() => {
    onLayersChange?.(drawnLayers)
  }, [drawnLayers, onLayersChange])

  const removeDrawnLayer = useCallback(
    (id: string) => {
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

  useEffect(() => {
    if (!map) return

    const canvas = map.getCanvas()
    if (canvas) {
      canvas.style.cursor = isEraserMode ? 'not-allowed' : ''
    }

    const handleEraserClick = (e: MapMouseEvent) => {
      if (!isEraserModeRef.current) return
      const clickedId = queryDrawnLayerIdAtPoint(map, e.point)
      if (!clickedId) return

      e.preventDefault()
      const itemToDelete = drawnLayersRef.current.find((l) => l.id === clickedId)
      removeDrawnLayer(clickedId)
      toast.success(i18n.t('mapTools.drawManager.erasedLayer', { name: itemToDelete?.name || i18n.t('mapTools.drawManager.defaultLayerName') }))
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
    (layer: DrawnLayerItem) => {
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
    (id: string, updates: Partial<DrawnLayerItem>) => {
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
    toast.info(i18n.t('mapTools.drawManager.clearedAll'))
  }, [syncMapFeatures])

  const reorderDrawnLayers = useCallback(
    (fromIndex: number, toIndex: number) => {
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
    (id: string) => {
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
    (id: string, visible: boolean) => {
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
    (visible: boolean) => {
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
        toast.info(i18n.t('mapTools.drawManager.eraserActivated'))
      } else {
        toast.info(i18n.t('mapTools.drawManager.eraserDeactivated'))
      }
      return next
    })
  }, [setActiveTool])

  const zoomToLayer = useCallback(
    (id: string) => {
      if (!map) return
      const targetLayer = drawnLayersRef.current.find((l) => l.id === id)
      if (targetLayer) {
        zoomMapToDrawnLayer(map, targetLayer)
      }
    },
    [map]
  )

  const value = useMemo<DrawLayersContextValue>(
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

export function useDrawLayers(): DrawLayersContextValue {
  const context = useContext(DrawLayersContext)
  if (!context) {
    throw new Error('useDrawLayers must be used within a DrawLayersProvider')
  }
  return context
}
