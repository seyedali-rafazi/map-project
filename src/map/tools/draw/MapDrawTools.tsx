import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Separator } from '@/shared/components/ui'
import type { ExtraAction, ToolsConfigMap } from '../types/mapTools.types'
import { ExpandableBox } from '../ui/ExpandableBox'
import { DrawIcon } from '../ui/Icons'
import { DrawCircleControl } from './DrawCircleControl'
import { DrawEraseControl } from './DrawEraseControl'
import { DrawLayerManagerControl } from './DrawLayerManagerControl'
import { DrawLineControl } from './DrawLineControl'
import { DrawMarkerControl } from './DrawMarkerControl'
import { DrawPolygonControl } from './DrawPolygonControl'
import { DrawRectangleControl } from './DrawRectangleControl'
import { FreeDrawControl } from './FreeDrawControl'
import { IntersectionControl } from './IntersectionControl'

export interface MapDrawToolsProps {
  id?: string
  config?: ToolsConfigMap
  extraActions?: ExtraAction[]
  accordionBackground?: string
  backgroundColor?: string
  style?: CSSProperties
  className?: string
}

export function MapDrawTools({
  id = 'draw',
  config,
  extraActions,
  accordionBackground,
  backgroundColor,
  style,
  className,
}: MapDrawToolsProps) {
  const { t } = useTranslation()
  return (
    <ExpandableBox
      id={id}
      accordionText={t('mapTools.accordions.draw')}
      accordionIcon={<DrawIcon size={18} />}
      backgroundColor={accordionBackground ?? backgroundColor}
      style={style}
      className={className}
    >
      {config?.marker?.visible !== false && (
        <DrawMarkerControl
          config={config?.marker}
          extraActions={extraActions}
        />
      )}
      {config?.line?.visible !== false && (
        <DrawLineControl config={config?.line} extraActions={extraActions} />
      )}
      {config?.freedraw?.visible !== false && (
        <FreeDrawControl
          config={config?.freedraw}
          extraActions={extraActions}
        />
      )}
      {config?.rectangle?.visible !== false && (
        <DrawRectangleControl
          config={config?.rectangle}
          extraActions={extraActions}
        />
      )}
      {config?.polygon?.visible !== false && (
        <DrawPolygonControl
          config={config?.polygon}
          extraActions={extraActions}
        />
      )}
      {config?.circle?.visible !== false && (
        <DrawCircleControl
          config={config?.circle}
          extraActions={extraActions}
        />
      )}
      {(config?.intersection?.visible ?? config?.line?.visible) !== false && (
        <IntersectionControl
          config={config?.intersection ?? config?.line}
          extraActions={extraActions}
        />
      )}
      <Separator className="my-1 w-3/5 bg-white/12" />
      {config?.erase?.visible !== false && (
        <DrawEraseControl config={config?.erase} />
      )}
      {config?.layerManager?.visible !== false && (
        <DrawLayerManagerControl config={config?.layerManager} />
      )}
    </ExpandableBox>
  )
}
