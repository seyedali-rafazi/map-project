import { useState, type CSSProperties, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Separator } from '@/shared/components/ui'
import { toast } from '@/shared/components/ui/Toast'
import { cn } from '@/shared/lib/utils'
import { isDarkColor } from '@/shared/utils/color'
import { useMapInstance } from '../../core/MapInstanceContext'
import type { OsmLayersState } from '../../core/mapTypes'
import type { MapOverlayDefinition } from '../../layers/weather/weatherOverlays'
import type { BasemapLayerOption } from '../../overlays/basemapConfig'
import type {
  BasemapSwitcherPassThroughProps,
  OsmLayerItem,
} from '../types/mapTools.types'
import {
  BoxZoomIcon,
  CompassIcon,
  GpsIcon,
  HomeIcon,
  MinusIcon,
  PlusIcon,
} from '../ui/Icons'
import { ToolIconButton } from '../ui/ToolIconButton'
import { BasemapSwitcher } from './basemap/BasemapSwitcher'

export interface MapNavigatorProps {
  homeCenter?: [number, number]
  homeZoom?: number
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

export function MapNavigator({
  homeCenter = [51.389, 35.6892],
  homeZoom = 4.5,
  backgroundColor,
  style,
  className = '',
  showBasemapSwitcher = false,
  basemapLayers,
  basemapOverlays,
  basemapSwitcherProps,
  showOsmLayers = false,
  osmLayersState,
  onOsmLayersChange,
  osmLayerItems,
  children,
}: MapNavigatorProps) {
  const { t } = useTranslation()
  const isDark = isDarkColor(backgroundColor)
  const map = useMapInstance()

  const [isLocating, setIsLocating] = useState(false)
  const [isBoxZoom, setIsBoxZoom] = useState(false)

  const handleFlyHome = () => {
    if (!map) return
    map.flyTo({
      center: homeCenter,
      zoom: homeZoom,
      pitch: 0,
      bearing: 0,
      essential: true,
    })
    toast.info(t('mapTools.navigator.returnedHome'))
  }

  const handleResetBearing = () => {
    if (!map) return
    map.resetNorth({ duration: 500 })
    map.setPitch(0)
  }

  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      toast.error(t('mapTools.navigator.geoNotSupported'))
      return
    }

    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false)
        const { longitude, latitude } = pos.coords
        if (map) {
          map.flyTo({
            center: [longitude, latitude],
            zoom: 14,
            essential: true,
          })
          toast.success(t('mapTools.navigator.locatedPosition'))
        }
      },
      (err) => {
        setIsLocating(false)
        toast.error(t('mapTools.navigator.geoError', { message: err.message }))
      },
      { timeout: 10000 }
    )
  }

  const handleToggleBoxZoom = () => {
    if (!map) return
    const next = !isBoxZoom
    setIsBoxZoom(next)

    if (next) {
      map.boxZoom?.enable()
      toast.info(t('mapTools.navigator.boxZoomHint'))
    } else {
      map.boxZoom?.disable()
    }
  }

  const divider = (
    <Separator
      className={cn('my-0.5 w-[70%]', isDark ? 'bg-white/12' : 'bg-black/10')}
    />
  )

  return (
    <div
      className={cn(
        'flex w-fit flex-col items-center gap-[3px] rounded-[14px] border p-1 backdrop-blur-xl',
        isDark
          ? 'border-white/14 text-slate-100 shadow-[0_6px_20px_rgba(0,0,0,0.36)]'
          : 'border-white/45 bg-white/92 text-slate-900 shadow-[0_8px_30px_rgba(0,0,0,0.14)]',
        className
      )}
      style={{
        ...(backgroundColor ? { background: backgroundColor } : {}),
        ...style,
      }}
    >
      <ToolIconButton
        compact
        light={!isDark}
        tooltipSide="right"
        onClick={handleFlyHome}
        tooltip={t('mapTools.navigator.flyHome')}
      >
        <HomeIcon size={16} />
      </ToolIconButton>

      <ToolIconButton
        compact
        light={!isDark}
        tooltipSide="right"
        onClick={handleResetBearing}
        tooltip={t('mapTools.navigator.resetNorth')}
      >
        <CompassIcon size={16} />
      </ToolIconButton>

      {divider}

      <ToolIconButton
        compact
        light={!isDark}
        tooltipSide="right"
        onClick={() => map?.zoomIn()}
        tooltip={t('mapTools.navigator.zoomIn')}
      >
        <PlusIcon size={16} />
      </ToolIconButton>

      <ToolIconButton
        compact
        light={!isDark}
        tooltipSide="right"
        onClick={() => map?.zoomOut()}
        tooltip={t('mapTools.navigator.zoomOut')}
      >
        <MinusIcon size={16} />
      </ToolIconButton>

      {divider}

      <ToolIconButton
        compact
        light={!isDark}
        tooltipSide="right"
        active={isLocating}
        onClick={handleLocateUser}
        disabled={isLocating}
        tooltip={t('mapTools.navigator.locateMe')}
      >
        <GpsIcon size={16} />
      </ToolIconButton>

      <ToolIconButton
        compact
        light={!isDark}
        tooltipSide="right"
        active={isBoxZoom}
        onClick={handleToggleBoxZoom}
        tooltip={
          isBoxZoom
            ? t('mapTools.navigator.boxZoomActive')
            : t('mapTools.navigator.boxZoom')
        }
      >
        <BoxZoomIcon size={16} />
      </ToolIconButton>

      {(showBasemapSwitcher ||
        basemapLayers ||
        basemapOverlays ||
        basemapSwitcherProps ||
        showOsmLayers) && (
        <>
          {divider}
          <BasemapSwitcher
            inNavigator
            layer={basemapLayers}
            overlay={basemapOverlays}
            showOsmLayers={showOsmLayers}
            osmLayersState={osmLayersState}
            onOsmLayersChange={onOsmLayersChange}
            osmLayerItems={osmLayerItems}
            backgroundColor={backgroundColor}
            {...basemapSwitcherProps}
          />
        </>
      )}

      {children && (
        <>
          {divider}
          {children}
        </>
      )}
    </div>
  )
}
