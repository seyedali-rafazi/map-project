import { ToolsIcon, MapIcon } from '../ui/Icons'
import ExpandableBox from '../ui/ExpandableBox'
import GoToControl from './GoToControl'
import DrawRulerControl from './DrawRulerControl'
import CaptureAreaControl from './CaptureAreaControl'
import ImageOverlayControl from './ImageOverlayControl'
import LayerVisibilityControl from './LayerVisibilityControl'
import BasemapSwitcher from '../navigation/BasemapSwitcher'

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
}: any) {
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

export default ExtraMapTools
