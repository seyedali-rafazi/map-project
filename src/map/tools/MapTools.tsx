import { useState } from 'react'
import { Toaster } from '../../shared/components/ui/Toast'
import { isDarkColor } from '../../shared/utils/color'
import './styles/map-tools.css'
import { AccordionGroupProvider } from './context/AccordionGroupContext'
import { DrawLayersProvider } from './context/DrawLayersContext'
import { LayerVisibilityProvider } from './context/LayerVisibilityContext'
import { MapToolProvider } from './context/MapToolContext'
import { ToolbarContext } from './context/ToolbarContext'
import { DrawEraseControl } from './draw/DrawEraseControl'
import { DrawLayerManagerControl } from './draw/DrawLayerManagerControl'
import { MapDrawTools } from './draw/MapDrawTools'
import { ExtraMapTools } from './extra/ExtraMapTools'
import { LayerVisibilityControl } from './extra/LayerVisibilityControl'
import { BasemapSwitcher } from './navigation/basemap/BasemapSwitcher'
import { CoordinateDisplay } from './navigation/CoordinateDisplay'
import { MapFlatViewEnforcer } from './navigation/MapFlatViewEnforcer'
import { MapNavigator } from './navigation/MapNavigator'
import { MapResizeHandler } from './navigation/MapResizeHandler'
import { MapScaleBar } from './navigation/MapScaleBar'
import { MapViewControl } from './navigation/MapViewControl'
import type { MapToolsProps } from './types/mapTools.types'
import { MapAccordion } from './ui/MapAccordion'
import { MapButton } from './ui/MapButton'
import { MapControlBox } from './ui/MapControlBox'

function MapToolsBase({
  children,
  toolbarPosition = 'top-right',
  navigatorPosition = 'top-left',
  coordinatePosition = 'bottom-left',
  viewControlPosition = 'bottom-right',
  visibility,
  initialVisibility,
  toolbarGap = 12,
  toolsConfig,
  afterDrawMode = 'modal',
  extraActions,
  activeTool,
  onActiveToolChange,
  onDrawEnd,
  onDrawStart,
  onDrawChange,
  onDrawDelete,
  onVisibilityChange,
  onLayersChange,
  showDrawTools = true,
  showExtraTools = true,
  showNavigator = true,
  showCoordinates = true,
  showScaleBar = true,
  showFullscreen = true,
  onOpenShortcuts,
  printOpenSignal,
  enforceFlatView = true,
  autoResize = true,
  homeCenter,
  homeZoom,
  showBasemapSwitcher = false,
  basemapPosition = 'navigator',
  basemapLayers,
  basemapOverlays,
  basemapSwitcherProps,
  showOsmLayers = false,
  osmLayersState,
  onOsmLayersChange,
  osmLayerItems,
  accordionBackground,
  accordionBg,
  accordionStyle,
  coordinateBackground,
  coordinateBg,
  coordinateStyle,
  navigatorBackground,
  navigatorBg,
  navigatorStyle,
  fullscreenBackground,
  fullscreenBg,
  fullscreenStyle,
  modalBackground,
  modalBg,
  modalStyle,
  popoverBackground,
  popoverBg,
  popoverStyle,
  color,
  colors,
}: MapToolsProps) {
  const [toolbarElement, setToolbarElement] = useState<HTMLDivElement | null>(
    null
  )

  const effectiveAccordionBg =
    colors?.accordion ?? accordionBackground ?? accordionBg ?? color
  const effectiveCoordinateBg =
    colors?.coordinate ?? coordinateBackground ?? coordinateBg ?? color
  const effectiveNavigatorBg =
    colors?.navigator ?? navigatorBackground ?? navigatorBg ?? color
  const effectiveFullscreenBg =
    colors?.fullscreen ?? fullscreenBackground ?? fullscreenBg ?? color
  const effectiveModalBg = colors?.modal ?? modalBackground ?? modalBg ?? color
  const effectivePopoverBg =
    colors?.popover ?? popoverBackground ?? popoverBg ?? color

  const isDarkTheme = isDarkColor(color ?? effectiveModalBg)

  return (
    <MapToolProvider
      activeTool={activeTool}
      onActiveToolChange={onActiveToolChange}
      toolsConfig={toolsConfig}
      afterDrawMode={afterDrawMode}
      extraActions={extraActions}
      onDrawEnd={onDrawEnd}
      onDrawStart={onDrawStart}
      onDrawChange={onDrawChange}
      onDrawDelete={onDrawDelete}
      themeColor={color}
      modalBackground={effectiveModalBg}
      modalStyle={modalStyle}
      popoverBackground={effectivePopoverBg}
      popoverStyle={popoverStyle}
    >
      <LayerVisibilityProvider
        visibility={visibility}
        initialVisibility={initialVisibility}
        onVisibilityChange={onVisibilityChange}
      >
        <DrawLayersProvider onLayersChange={onLayersChange}>
          <AccordionGroupProvider>
            <ToolbarContext.Provider
              value={{ toolbarElement, setToolbarElement }}
            >
              <Toaster isDark={isDarkTheme} />
              {enforceFlatView && <MapFlatViewEnforcer />}
              {autoResize && <MapResizeHandler />}

              {showNavigator && (
                <MapControlBox position={navigatorPosition}>
                  <MapNavigator
                    homeCenter={homeCenter}
                    homeZoom={homeZoom}
                    backgroundColor={effectiveNavigatorBg}
                    style={navigatorStyle}
                    {...(basemapPosition === 'navigator'
                      ? {
                          showBasemapSwitcher,
                          basemapLayers,
                          basemapOverlays,
                          basemapSwitcherProps,
                          showOsmLayers,
                          osmLayersState,
                          onOsmLayersChange,
                          osmLayerItems,
                        }
                      : {})}
                  />
                </MapControlBox>
              )}

              <MapControlBox position={toolbarPosition}>
                <div
                  ref={setToolbarElement}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: `${toolbarGap}px`,
                  }}
                >
                  {showDrawTools && (
                    <MapDrawTools
                      config={toolsConfig}
                      extraActions={extraActions}
                      accordionBackground={effectiveAccordionBg}
                      style={accordionStyle}
                    />
                  )}
                  {showExtraTools && (
                    <ExtraMapTools
                      config={toolsConfig}
                      extraActions={extraActions}
                      accordionBackground={effectiveAccordionBg}
                      style={accordionStyle}
                      printOpenSignal={printOpenSignal}
                      {...(basemapPosition === 'tools'
                        ? {
                            showBasemapSwitcher,
                            basemapLayers,
                            basemapOverlays,
                            basemapSwitcherProps,
                            showOsmLayers,
                            osmLayersState,
                            onOsmLayersChange,
                            osmLayerItems,
                          }
                        : {})}
                    />
                  )}
                </div>
              </MapControlBox>

              {(showCoordinates || showScaleBar) && (
                <MapControlBox position={coordinatePosition}>
                  <div className="mlt-bottom-hud-stack">
                    {showScaleBar && (
                      <MapScaleBar backgroundColor={effectiveCoordinateBg} />
                    )}
                    {showCoordinates && (
                      <CoordinateDisplay
                        backgroundColor={effectiveCoordinateBg}
                        style={coordinateStyle}
                      />
                    )}
                  </div>
                </MapControlBox>
              )}

              {showFullscreen && (
                <MapControlBox position={viewControlPosition}>
                  <MapViewControl
                    backgroundColor={effectiveFullscreenBg}
                    style={fullscreenStyle}
                    onOpenShortcuts={onOpenShortcuts}
                  />
                </MapControlBox>
              )}

              {children}
            </ToolbarContext.Provider>
          </AccordionGroupProvider>
        </DrawLayersProvider>
      </LayerVisibilityProvider>
    </MapToolProvider>
  )
}

export const MapTools = Object.assign(MapToolsBase, {
  Button: MapButton,
  Accordion: MapAccordion,
  ControlBox: MapControlBox,
  DrawTools: MapDrawTools,
  ExtraTools: ExtraMapTools,
  Navigator: MapNavigator,
  Coordinates: CoordinateDisplay,
  Fullscreen: MapViewControl,
  BasemapSwitcher,
  DrawLayersManager: DrawLayerManagerControl,
  DrawErase: DrawEraseControl,
  LayerVisibility: LayerVisibilityControl,
})
