import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useMapInstance } from '../../core/MapInstanceContext'
import type {
  ToolsVisibilityMap,
  VisibilityToolKey,
} from '../types/mapTools.types'

const defaultVisibility: ToolsVisibilityMap = {
  marker: true,
  line: true,
  polygon: true,
  circle: true,
  rectangle: true,
  freedraw: true,
  ruler: true,
  overlay: true,
  intersection: true,
}

export function normalizeVisibility(
  input?: Partial<Record<string, boolean>>
): Partial<ToolsVisibilityMap> {
  if (!input) return {}
  const normalized: Partial<ToolsVisibilityMap> = {}
  const mapKey = (src: string, dst: VisibilityToolKey) => {
    if (src in input && typeof input[src] === 'boolean') {
      normalized[dst] = input[src]
    }
  }
  ;(Object.keys(defaultVisibility) as VisibilityToolKey[]).forEach((k) =>
    mapKey(k, k)
  )
  mapKey('polyine', 'line')
  mapKey('polyline', 'line')
  mapKey('lines', 'line')
  mapKey('markers', 'marker')
  mapKey('polygons', 'polygon')
  mapKey('circles', 'circle')
  mapKey('rectangles', 'rectangle')
  mapKey('freedraws', 'freedraw')
  mapKey('rulers', 'ruler')
  mapKey('overlays', 'overlay')
  mapKey('intersections', 'intersection')
  return normalized
}

export const TOOL_LAYER_MAP: Record<string, string[]> = {
  marker: ['custom-markers-layer', 'custom-markers-base-circle'],
  line: ['custom-lines-layer'],
  polygon: ['custom-poly-fill', 'custom-poly-outline', 'custom-poly-handles-layer'],
  circle: ['custom-circle-fill', 'custom-circle-outline'],
  rectangle: ['custom-rect-fill', 'custom-rect-outline'],
  freedraw: ['custom-freedraw-layer'],
  ruler: ['ruler-line-layer', 'ruler-label-layer', 'ruler-points-layer'],
  capture: [],
  goto: [],
  overlay: [],
  intersection: [
    'intersection-lines-casing',
    'intersection-lines-layer',
    'intersection-vertices-layer',
    'intersection-points-pulse',
    'intersection-points-halo',
    'intersection-points-layer',
    'intersection-points-center',
  ],
}

export interface LayerVisibilityContextValue {
  visibility: ToolsVisibilityMap
  isToolVisible: (tool: string) => boolean
  setToolVisibility: (tool: VisibilityToolKey, isVisible: boolean) => void
  toggleToolVisibility: (tool: VisibilityToolKey) => void
  setAllVisibility: (isVisible: boolean) => void
}

const LayerVisibilityContext = createContext<LayerVisibilityContextValue>({
  visibility: defaultVisibility,
  isToolVisible: () => true,
  setToolVisibility: () => {},
  toggleToolVisibility: () => {},
  setAllVisibility: () => {},
})

export interface LayerVisibilityProviderProps {
  children: ReactNode
  visibility?: Partial<Record<string, boolean>>
  initialVisibility?: Partial<Record<string, boolean>>
  onVisibilityChange?: (
    tool: string,
    isVisible: boolean,
    next: ToolsVisibilityMap
  ) => void
}

export function LayerVisibilityProvider({
  children,
  visibility: controlledVisibility,
  initialVisibility,
  onVisibilityChange,
}: LayerVisibilityProviderProps) {
  const map = useMapInstance()

  const [visibility, setVisibility] = useState<ToolsVisibilityMap>(() => ({
    ...defaultVisibility,
    ...normalizeVisibility(initialVisibility || controlledVisibility),
  }))

  const syncLayerVisibility = useCallback(
    (tool: string, isVisible: boolean) => {
      if (!map) return
      const layers = TOOL_LAYER_MAP[tool] || []
      const visibilityValue = isVisible ? 'visible' : 'none'

      layers.forEach((layerId) => {
        try {
          if (map.getLayer(layerId)) {
            map.setLayoutProperty(layerId, 'visibility', visibilityValue)
          }
        } catch {
          // Ignore during style transitions
        }
      })
    },
    [map]
  )

  useEffect(() => {
    if (controlledVisibility) {
      const normalized = normalizeVisibility(controlledVisibility)
      setVisibility((prev) => {
        const next = { ...prev, ...normalized }
        ;(Object.keys(normalized) as VisibilityToolKey[]).forEach((tool) => {
          if (tool in TOOL_LAYER_MAP) {
            syncLayerVisibility(tool, next[tool])
          }
        })
        return next
      })
    }
  }, [controlledVisibility, syncLayerVisibility])

  useEffect(() => {
    if (!map) return

    const onStyleData = () => {
      ;(Object.keys(visibility) as VisibilityToolKey[]).forEach((tool) => {
        syncLayerVisibility(tool, visibility[tool])
      })
    }

    map.on('styledata', onStyleData)
    return () => {
      map.off('styledata', onStyleData)
    }
  }, [map, visibility, syncLayerVisibility])

  const setToolVisibility = useCallback(
    (tool: VisibilityToolKey, isVisible: boolean) => {
      setVisibility((prev) => {
        const next = { ...prev, [tool]: isVisible }
        syncLayerVisibility(tool, isVisible)
        onVisibilityChange?.(tool, isVisible, next)
        return next
      })
    },
    [syncLayerVisibility, onVisibilityChange]
  )

  const toggleToolVisibility = useCallback(
    (tool: VisibilityToolKey) => {
      setVisibility((prev) => {
        const nextVisible = !(prev[tool] ?? true)
        const next = { ...prev, [tool]: nextVisible }
        syncLayerVisibility(tool, nextVisible)
        onVisibilityChange?.(tool, nextVisible, next)
        return next
      })
    },
    [syncLayerVisibility, onVisibilityChange]
  )

  const setAllVisibility = useCallback(
    (isVisible: boolean) => {
      setVisibility((prev) => {
        const next = { ...prev }
        ;(Object.keys(next) as VisibilityToolKey[]).forEach((tool) => {
          next[tool] = isVisible
          syncLayerVisibility(tool, isVisible)
        })
        return next
      })
    },
    [syncLayerVisibility]
  )

  const isToolVisible = useCallback(
    (tool: string) =>
      (visibility as Record<string, boolean | undefined>)[tool] ?? true,
    [visibility]
  )

  const value = useMemo<LayerVisibilityContextValue>(
    () => ({
      visibility,
      isToolVisible,
      setToolVisibility,
      toggleToolVisibility,
      setAllVisibility,
    }),
    [
      visibility,
      isToolVisible,
      setToolVisibility,
      toggleToolVisibility,
      setAllVisibility,
    ]
  )

  return (
    <LayerVisibilityContext.Provider value={value}>
      {children}
    </LayerVisibilityContext.Provider>
  )
}

export function useLayerVisibility(): LayerVisibilityContextValue {
  return useContext(LayerVisibilityContext)
}
