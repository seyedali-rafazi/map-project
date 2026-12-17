import type { CSSProperties, ReactNode } from 'react'
import type { Feature, FeatureCollection } from 'geojson'
import type { Map as MapLibreMap } from 'maplibre-gl'
import type { OsmLayersState } from '../../core/mapTypes'
import type { MapOverlayDefinition } from '../../layers/weather/weatherOverlays'
import type { BasemapLayerOption } from '../../overlays/basemapConfig'

export type ControlPosition =
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'

export interface ControlMargin {
  top?: number
  bottom?: number
  left?: number
  right?: number
}

export type DrawToolName =
  | 'marker'
  | 'line'
  | 'polygon'
  | 'circle'
  | 'rectangle'
  | 'freedraw'
  | 'intersection'
  | 'ruler'
  | 'capture'
  | 'goto'
  | 'overlay'

export type VisibilityToolKey =
  | 'marker'
  | 'line'
  | 'polygon'
  | 'circle'
  | 'rectangle'
  | 'freedraw'
  | 'ruler'
  | 'overlay'
  | 'intersection'

export type ToolsVisibilityMap = Record<VisibilityToolKey, boolean>

export interface ExtraActionContext {
  tool: string
  id?: string
  feature?: Feature | FeatureCollection
  coordinates?: unknown
  properties?: Record<string, unknown>
  metrics?: Record<string, unknown>
  map?: MapLibreMap | null
  closeModal?: () => void
}

export interface ExtraAction {
  id: string
  label: string
  variant?: 'contained' | 'outlined' | string
  tooltip?: string
  icon?: ReactNode
  onClick: (context: ExtraActionContext) => void
}

export interface DrawEventPayload {
  id: string
  tool: string
  feature?: Feature
  coordinates?: unknown
  properties?: Record<string, unknown>
  metrics?: Record<string, unknown>
}

export interface DrawnLayerItem {
  id: string
  name: string
  tool: string
  visible?: boolean
  coordinates?: unknown
  metrics?: Record<string, number | undefined>
  properties?: Record<string, unknown>
  feature?: Feature
  createdAt?: number
}

export interface ToolItemConfig {
  visible?: boolean
  extraActions?: ExtraAction[]
}

export interface ToolsConfigMap {
  marker?: ToolItemConfig
  line?: ToolItemConfig
  freedraw?: ToolItemConfig
  rectangle?: ToolItemConfig
  polygon?: ToolItemConfig
  circle?: ToolItemConfig
  intersection?: ToolItemConfig
  erase?: ToolItemConfig
  layerManager?: ToolItemConfig
  goto?: ToolItemConfig
  ruler?: ToolItemConfig
  capture?: ToolItemConfig
  overlay?: ToolItemConfig
  layerVisibility?: ToolItemConfig
}

export interface OsmLayerItem {
  key: keyof OsmLayersState | string
  name: string
  source: string
}

export interface BasemapSwitcherPassThroughProps {
  activeLayerId?: string
  onLayerChange?: (layer: BasemapLayerOption) => void
  defaultLayerId?: string
  defaultOverlayIds?: string[]
  activeOverlayIds?: string[]
  onOverlayChange?: (ids: string[]) => void
  showBrightnessControl?: boolean
  brightness?: number
  onBrightnessChange?: (brightness: number) => void
  showDayNightControl?: boolean
  dayNightEnabled?: boolean
  onDayNightChange?: (enabled: boolean) => void
  tooltip?: string
  title?: string
  width?: number
  popoverPlacement?: 'auto' | 'left' | 'right' | 'top' | 'bottom'
}

export interface MapToolsThemeColors {
  accordion?: string
  coordinate?: string
  navigator?: string
  fullscreen?: string
  modal?: string
  popover?: string
}

export interface MapToolsProps {
  children?: ReactNode
  toolbarPosition?: ControlPosition
  navigatorPosition?: ControlPosition
  coordinatePosition?: ControlPosition
  viewControlPosition?: ControlPosition
  visibility?: Partial<Record<string, boolean>>
  initialVisibility?: Partial<Record<string, boolean>>
  toolbarGap?: number
  toolsConfig?: ToolsConfigMap
  afterDrawMode?: 'modal' | 'auto-save'
  extraActions?: ExtraAction[]
  activeTool?: string | null
  onActiveToolChange?: (tool: string | null) => void
  onDrawEnd?: (event: DrawEventPayload) => void
  onDrawStart?: (tool: string) => void
  onDrawChange?: (event: DrawEventPayload) => void
  onDrawDelete?: (event: { id: string; tool: string }) => void
  onVisibilityChange?: (
    tool: string,
    visible: boolean,
    all: ToolsVisibilityMap
  ) => void
  onLayersChange?: (layers: DrawnLayerItem[]) => void
  showDrawTools?: boolean
  showExtraTools?: boolean
  showNavigator?: boolean
  showCoordinates?: boolean
  showScaleBar?: boolean
  showFullscreen?: boolean
  onOpenShortcuts?: () => void
  printOpenSignal?: number
  enforceFlatView?: boolean
  autoResize?: boolean
  homeCenter?: [number, number]
  homeZoom?: number
  showBasemapSwitcher?: boolean
  basemapPosition?: 'navigator' | 'tools'
  basemapLayers?: BasemapLayerOption[]
  basemapOverlays?: MapOverlayDefinition[]
  basemapSwitcherProps?: BasemapSwitcherPassThroughProps
  showOsmLayers?: boolean
  osmLayersState?: OsmLayersState
  onOsmLayersChange?: (next: OsmLayersState) => void
  osmLayerItems?: OsmLayerItem[]
  accordionBackground?: string
  accordionBg?: string
  accordionStyle?: CSSProperties
  coordinateBackground?: string
  coordinateBg?: string
  coordinateStyle?: CSSProperties
  navigatorBackground?: string
  navigatorBg?: string
  navigatorStyle?: CSSProperties
  fullscreenBackground?: string
  fullscreenBg?: string
  fullscreenStyle?: CSSProperties
  modalBackground?: string
  modalBg?: string
  modalStyle?: CSSProperties
  popoverBackground?: string
  popoverBg?: string
  popoverStyle?: CSSProperties
  color?: string
  colors?: MapToolsThemeColors
}
