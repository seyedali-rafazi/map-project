import type { CSSProperties, ReactNode } from 'react'
import type { OsmLayersState } from '../../core/mapTypes'
import type { MapOverlayDefinition } from '../../layers/weather/weatherOverlays'
import type { BasemapLayerOption } from '../../overlays/basemapConfig'
import { BasemapSwitcher } from '../navigation/basemap/BasemapSwitcher'
import type {
  BasemapSwitcherPassThroughProps,
  ExtraAction,
  OsmLayerItem,
  ToolsConfigMap,
} from '../types/mapTools.types'
import { ExpandableBox } from '../ui/ExpandableBox'
import { MapIcon, ToolsIcon } from '../ui/Icons'
import { CaptureAreaControl } from './CaptureAreaControl'
import { DrawRulerControl } from './DrawRulerControl'
import { GoToControl } from './GoToControl'
import { ImageOverlayControl } from './ImageOverlayControl'
import { LayerVisibilityControl } from './LayerVisibilityControl'

export interface ExtraMapToolsProps {
  id?: string
  config?: ToolsConfigMap
  extraActions?: ExtraAction[]
  accordionBackground?: string
  backgroundColor?: string
  style?: CSSProperties
  className?: string
  showBasemapSwitcher?: boolean
  basemapLayers?: BasemapLayerOption[]
  basemapOverlays?: MapOverlayDefinition[]
  basemapSwitcherProps?: BasemapSwitcherPassThroughProps
  showOsmLayers?: boolean
  osmLayersState?: OsmLayersState
  onOsmLayersChange?: (next: OsmLayersState) => void
  osmLayerItems?: OsmLayerItem[]
  children?: ReactNode
}

export function ExtraMapTools({
  id = 'tool',
  config,
  extraActions,
  accordionBackground,
  backgroundColor,
  style,
  className,
  showBasemapSwitcher = false,
  basemapLayers,
  basemapOverlays,
  basemapSwitcherProps,
  showOsmLayers = false,
  osmLayersState,
  onOsmLayersChange,
  osmLayerItems,
  children,
}: ExtraMapToolsProps) {
  const effectiveBg = accordionBackground ?? backgroundColor
  const hasBasemap =
    showBasemapSwitcher ||
    Boolean(basemapLayers) ||
    Boolean(basemapOverlays) ||
    Boolean(basemapSwitcherProps) ||
    showOsmLayers

  return (
    <ExpandableBox
      id={id}
      accordionText="TOOL"
      accordionIcon={<ToolsIcon size={18} />}
      backgroundColor={effectiveBg}
      style={style}
      className={className}
    >
      {config?.goto?.visible !== false && <GoToControl config={config?.goto} />}
      {config?.ruler?.visible !== false && (
        <DrawRulerControl config={config?.ruler} extraActions={extraActions} />
      )}
      {config?.capture?.visible !== false && (
        <CaptureAreaControl
          config={config?.capture}
          extraActions={extraActions}
        />
      )}
      {config?.overlay?.visible !== false && (
        <ImageOverlayControl
          config={config?.overlay}
          extraActions={extraActions}
        />
      )}
      {config?.layerVisibility?.visible !== false && <LayerVisibilityControl />}
      {hasBasemap && (
        <>
          <div className="mlt-divider" />
          <BasemapSwitcher
            embedded
            icon={<MapIcon size={18} />}
            tooltip="Basemaps & Overlays"
            title="Basemaps & Overlays"
            layer={basemapLayers}
            overlay={basemapOverlays}
            showOsmLayers={showOsmLayers}
            osmLayersState={osmLayersState}
            onOsmLayersChange={onOsmLayersChange}
            osmLayerItems={osmLayerItems}
            backgroundColor={effectiveBg}
            {...basemapSwitcherProps}
          />
        </>
      )}
      {children}
    </ExpandableBox>
  )
}
