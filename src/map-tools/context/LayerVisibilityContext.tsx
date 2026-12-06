import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useMapInstance } from './MapInstanceContext'

const defaultVisibility = {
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

export function normalizeVisibility(input) {
  if (!input) return {}
  const normalized = { ...input }
  if ('polyine' in input) normalized.line = input.polyine
  if ('polyline' in input) normalized.line = input.polyline
  if ('lines' in input) normalized.line = input.lines
  if ('markers' in input) normalized.marker = input.markers
  if ('polygons' in input) normalized.polygon = input.polygons
  if ('circles' in input) normalized.circle = input.circles
  if ('rectangles' in input) normalized.rectangle = input.rectangles
  if ('freedraws' in input) normalized.freedraw = input.freedraws
  if ('rulers' in input) normalized.ruler = input.rulers
  if ('overlays' in input) normalized.overlay = input.overlays
  if ('intersections' in input) normalized.intersection = input.intersections
  return normalized
}

export const TOOL_LAYER_MAP = {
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

const LayerVisibilityContext = createContext<any>({
  visibility: defaultVisibility,
  isToolVisible: () => true,
  setToolVisibility: () => {},
  toggleToolVisibility: () => {},
  setAllVisibility: () => {},
})

export function LayerVisibilityProvider({
  children,
  visibility: controlledVisibility,
  initialVisibility,
  onVisibilityChange,
}: any) {
  const map = useMapInstance()

  const [visibility, setVisibility] = useState(() => ({
    ...defaultVisibility,
    ...normalizeVisibility(initialVisibility || controlledVisibility),
  }))

  const syncLayerVisibility = useCallback(
    (tool, isVisible) => {
      if (!map) return
      const layers = TOOL_LAYER_MAP[tool] || []
      const visibilityValue = isVisible ? 'visible' : 'none'

      layers.forEach((layerId) => {
        try {
          if (map.getLayer(layerId)) {
            map.setLayoutProperty(layerId, 'visibility', visibilityValue)
          }
        } catch {
          // ignore during style transitions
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
        Object.keys(normalized).forEach((tool) => {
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
      Object.keys(visibility).forEach((tool) => {
        syncLayerVisibility(tool, visibility[tool])
      })
    }

    map.on('styledata', onStyleData)
    return () => {
      map.off('styledata', onStyleData)
    }
  }, [map, visibility, syncLayerVisibility])

  const setToolVisibility = useCallback(
    (tool, isVisible) => {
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
    (tool) => {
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
    (isVisible) => {
      setVisibility((prev) => {
        const next = { ...prev }
        Object.keys(next).forEach((tool) => {
          next[tool] = isVisible
          syncLayerVisibility(tool, isVisible)
        })
        return next
      })
    },
    [syncLayerVisibility]
  )

  const isToolVisible = useCallback(
    (tool) => visibility[tool] ?? true,
    [visibility]
  )

  const value = useMemo(
    () => ({
      visibility,
      isToolVisible,
      setToolVisibility,
      toggleToolVisibility,
      setAllVisibility,
    }),
    [visibility, isToolVisible, setToolVisibility, toggleToolVisibility, setAllVisibility]
  )

  return (
    <LayerVisibilityContext.Provider value={value}>
      {children}
    </LayerVisibilityContext.Provider>
  )
}

export function useLayerVisibility() {
  return useContext(LayerVisibilityContext)
}

export default LayerVisibilityProvider
