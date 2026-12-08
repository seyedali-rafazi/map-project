// Main MapTools Orchestrator
export { MapTools } from './components/MapTools'

// Map Instance & Toast Providers
export { MapInstanceProvider, useMapInstance } from './context/MapInstanceContext'
export { Toaster, toast } from './context/ToastContext'

// Extensible Custom Components
export { MapButton } from './components/custom/MapButton'
export { MapAccordion } from './components/custom/MapAccordion'

// Containers & UI
export { MapControlBox } from './components/ui/MapControlBox'
export { MapMarker } from './components/ui/MapMarker'
export { ExpandableBox } from './components/ui/ExpandableBox'
export { ExtraActionButtons } from './components/ui/ExtraActionButtons'
export { Modal } from './components/ui/Modal'
export { Popover } from './components/ui/Popover'

// Draw Tools
export { MapDrawTools } from './components/draw/MapDrawTools'
export { DrawMarkerControl } from './components/draw/DrawMarkerControl'
export { DrawLineControl } from './components/draw/DrawLineControl'
export { DrawPolygonControl } from './components/draw/DrawPolygonControl'
export { DrawCircleControl } from './components/draw/DrawCircleControl'
export { DrawRectangleControl } from './components/draw/DrawRectangleControl'
export { FreeDrawControl } from './components/draw/FreeDrawControl'
export { IntersectionControl } from './components/draw/IntersectionControl'
export { DrawEraseControl } from './components/draw/DrawEraseControl'
export { DrawLayerManagerControl } from './components/draw/DrawLayerManagerControl'

// Extra Tools
export { ExtraMapTools } from './components/extra/ExtraMapTools'
export { DrawRulerControl } from './components/extra/DrawRulerControl'
export { CaptureAreaControl } from './components/extra/CaptureAreaControl'
export { GoToControl } from './components/extra/GoToControl'
export { ImageOverlayControl } from './components/extra/ImageOverlayControl'
export { LayerVisibilityControl } from './components/extra/LayerVisibilityControl'

// Navigation Tools
export { MapNavigator } from './components/navigation/MapNavigator'
export { BasemapSwitcher } from './components/navigation/BasemapSwitcher'
export { CoordinateDisplay } from './components/navigation/CoordinateDisplay'
export { MapViewControl } from './components/navigation/MapViewControl'
export { MapFlatViewEnforcer } from './components/navigation/MapFlatViewEnforcer'
export { MapResizeHandler } from './components/navigation/MapResizeHandler'

// Contexts & Hooks
export { MapToolProvider, useMapTool, useExclusiveTool } from './context/MapToolContext'
export {
  LayerVisibilityProvider,
  useLayerVisibility,
  TOOL_LAYER_MAP,
} from './context/LayerVisibilityContext'
export { DrawLayersProvider, useDrawLayers } from './context/DrawLayersContext'
export {
  AccordionGroupProvider,
  useAccordionGroupItem,
} from './context/AccordionGroupContext'
export {
  AccordionContext,
  AccordionContextProvider,
  useAccordionContext,
} from './context/AccordionContext'
export {
  ToolbarContext,
  ToolbarProvider,
  useToolbarContext,
} from './context/ToolbarContext'

// Utilities
export {
  calculateDistanceKm,
  calculateLineDistanceKm,
  calculatePolygonAreaSqM,
  createGeoJSONCircle,
  getMidpoint,
  getLineIntersection,
  findLineIntersections,
  findPolylineSelfIntersections,
} from './utils/geoCalculations'
export {
  downloadGeoJSON,
  copyToClipboard,
  downloadCanvasArea,
} from './utils/exportUtils'
export { generateMarkerSvg } from './utils/generateMarkerSvg'
export { isDarkColor } from './utils/colorUtils'
export {
  getSubsolarPoint,
  createDayNightGeoJSON,
  DAY_NIGHT_BANDS,
} from './utils/solarTerminator'
