import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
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
  const [cameraAngles, setCameraAngles] = useState({ bearing: 0, pitch: 0 })
  const suppressNextClickRef = useRef(false)

  useEffect(() => {
    if (!map) return

    const syncAngles = () => {
      const nextBearing = map.getBearing()
      const nextPitch = map.getPitch()
      setCameraAngles((prev) =>
        Math.abs(prev.bearing - nextBearing) < 0.05 &&
        Math.abs(prev.pitch - nextPitch) < 0.05
          ? prev
          : { bearing: nextBearing, pitch: nextPitch }
      )
    }

    syncAngles()
    map.on('rotate', syncAngles)
    map.on('pitch', syncAngles)
    map.on('moveend', syncAngles)

    return () => {
      map.off('rotate', syncAngles)
      map.off('pitch', syncAngles)
      map.off('moveend', syncAngles)
    }
  }, [map])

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
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false
      return
    }
    map.stop()
    map.resetNorthPitch({
      duration: 500,
      essential: true,
    })
  }

  const handleCompassPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!map || e.button !== 0) return
    e.stopPropagation()

    const startX = e.clientX
    const startY = e.clientY
    const startBearing = map.getBearing()
    const startPitch = map.getPitch()
    const maxPitch = map.getMaxPitch()
    let dragged = false

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX
      const dy = moveEvent.clientY - startY

      if (!dragged && Math.hypot(dx, dy) > 5) {
        dragged = true
      }

      if (!dragged) return

      const nextBearing = startBearing + dx * 0.6
      const nextPitch = Math.max(0, Math.min(maxPitch, startPitch - dy * 0.45))

      map.jumpTo({
        bearing: nextBearing,
        pitch: nextPitch,
      })
    }

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)

      if (dragged) {
        suppressNextClickRef.current = true
        window.setTimeout(() => {
          suppressNextClickRef.current = false
        }, 0)
      }
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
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
        onPointerDown={handleCompassPointerDown}
        className="cursor-grab touch-none select-none active:cursor-grabbing"
        tooltip={t('mapTools.navigator.resetNorth')}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="will-change-transform"
          style={{
            transform: `perspective(42px) rotateX(${Math.min(cameraAngles.pitch * 0.55, 40)}deg)`,
          }}
        >
          <circle
            cx="12"
            cy="12"
            r="9.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeOpacity="0.8"
          />
          <path
            d="M12 2.8V4.4M12 19.6V21.2M2.8 12H4.4M19.6 12H21.2"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeOpacity="0.45"
          />
          <g
            style={{
              transform: `rotate(${-cameraAngles.bearing}deg)`,
              transformOrigin: '12px 12px',
            }}
          >
            <polygon points="12,4.6 14.6,12 12,11.1 9.4,12" fill="#ef4444" />
            <polygon
              points="12,19.4 14.6,12 12,12.9 9.4,12"
              fill="currentColor"
              fillOpacity="0.65"
            />
            <circle cx="12" cy="12" r="1.25" fill="currentColor" />
          </g>
        </svg>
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
