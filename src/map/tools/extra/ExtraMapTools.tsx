import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Grid3X3 } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/app/store/hooks'
import { selectShowGraticule, toggleGraticule } from '@/features/settings'
import { Separator } from '@/shared/components/ui'
import { toast } from '@/shared/components/ui/Toast'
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
import { ToolIconButton } from '../ui/ToolIconButton'
import { CaptureAreaControl } from './CaptureAreaControl'
import { DrawRulerControl } from './DrawRulerControl'
import { GoToControl } from './GoToControl'
import { ImageOverlayControl } from './ImageOverlayControl'
import { LayerVisibilityControl } from './LayerVisibilityControl'
import { MapPrintControl } from './MapPrintControl'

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
  printOpenSignal?: number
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
  printOpenSignal,
  children,
}: ExtraMapToolsProps) {
  const { t } = useTranslation()
  const dispatch = useAppDispatch()
  const showGraticule = useAppSelector(selectShowGraticule)

  const effectiveBg = accordionBackground ?? backgroundColor
  const hasBasemap =
    showBasemapSwitcher ||
    Boolean(basemapLayers) ||
    Boolean(basemapOverlays) ||
    Boolean(basemapSwitcherProps) ||
    showOsmLayers

  const handleToggleGraticule = () => {
    const next = !showGraticule
    dispatch(toggleGraticule())
    if (next) {
      toast.success(t('mapTools.graticule.enabled'))
    } else {
      toast.info(t('mapTools.graticule.disabled'))
    }
  }

  return (
    <ExpandableBox
      id={id}
      accordionText={t('mapTools.accordions.tool')}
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

      <Separator className="my-1 w-3/5 bg-white/12" />

      <ToolIconButton
        active={showGraticule}
        onClick={handleToggleGraticule}
        tooltip={t('mapTools.graticule.title')}
      >
        <Grid3X3 size={18} />
      </ToolIconButton>

      <MapPrintControl openSignal={printOpenSignal} />

      {hasBasemap && (
        <>
          <Separator className="my-1 w-3/5 bg-white/12" />
          <BasemapSwitcher
            embedded
            icon={<MapIcon size={18} />}
            tooltip={t('mapTools.basemap.title')}
            title={t('mapTools.basemap.title')}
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
