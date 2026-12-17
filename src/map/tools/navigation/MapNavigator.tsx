import { useState, type CSSProperties, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from '../../../shared/components/ui/Toast'
import { isDarkColor } from '../../../shared/utils/color'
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
    <div
      style={{
        width: '70%',
        height: '1px',
        backgroundColor: 'var(--mlt-border)',
        margin: '2px 0',
      }}
    />
  )

  return (
    <div
      className={`mlt-panel mlt-navigator ${isDark ? 'mlt-dark' : ''} ${className}`.trim()}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '4px',
        gap: '3px',
        width: 'fit-content',
        ...(backgroundColor ? { background: backgroundColor } : {}),
        ...style,
      }}
    >
      <button
        type="button"
        className="mlt-icon-btn"
        style={{ width: 32, height: 32 }}
        onClick={handleFlyHome}
        title={t('mapTools.navigator.flyHome')}
      >
        <HomeIcon size={16} />
      </button>

      <button
        type="button"
        className="mlt-icon-btn"
        style={{ width: 32, height: 32 }}
        onClick={handleResetBearing}
        title={t('mapTools.navigator.resetNorth')}
      >
        <CompassIcon size={16} />
      </button>

      {divider}

      <button
        type="button"
        className="mlt-icon-btn"
        style={{ width: 32, height: 32 }}
        onClick={() => map?.zoomIn()}
        title={t('mapTools.navigator.zoomIn')}
      >
        <PlusIcon size={16} />
      </button>

      <button
        type="button"
        className="mlt-icon-btn"
        style={{ width: 32, height: 32 }}
        onClick={() => map?.zoomOut()}
        title={t('mapTools.navigator.zoomOut')}
      >
        <MinusIcon size={16} />
      </button>

      {divider}

      <button
        type="button"
        className={`mlt-icon-btn ${isLocating ? 'mlt-icon-btn-active' : ''}`}
        style={{ width: 32, height: 32 }}
        onClick={handleLocateUser}
        disabled={isLocating}
        title={t('mapTools.navigator.locateMe')}
      >
        <GpsIcon size={16} />
      </button>

      <button
        type="button"
        className={`mlt-icon-btn ${isBoxZoom ? 'mlt-icon-btn-active' : ''}`}
        style={{ width: 32, height: 32 }}
        onClick={handleToggleBoxZoom}
        title={
          isBoxZoom
            ? t('mapTools.navigator.boxZoomActive')
            : t('mapTools.navigator.boxZoom')
        }
      >
        <BoxZoomIcon size={16} />
      </button>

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
