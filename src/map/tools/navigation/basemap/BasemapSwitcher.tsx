import {
  useMemo,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from '../../../../shared/components/ui/Toast'
import { isDarkColor } from '../../../../shared/utils/color'
import { useMapInstance } from '../../../core/MapInstanceContext'
import type { OsmLayersState } from '../../../core/mapTypes'
import type { MapOverlayDefinition } from '../../../layers/weather/weatherOverlays'
import type { BasemapLayerOption } from '../../../overlays/basemapConfig'
import { MAX_BRIGHTNESS, MIN_BRIGHTNESS } from '../../../overlays/brightnessLayer'
import { useAccordionContext } from '../../context/AccordionContext'
import type {
  ControlMargin,
  ControlPosition,
  OsmLayerItem,
} from '../../types/mapTools.types'
import { CloseIcon, LayersIcon } from '../../ui/Icons'
import { MapControlBox } from '../../ui/MapControlBox'
import { Popover } from '../../ui/Popover'
import { BaseMapsTab } from './BaseMapsTab'
import { OsmLayersTab } from './OsmLayersTab'
import { OverlaysTab } from './OverlaysTab'
import { useBasemapEffects } from './useBasemapEffects'

const DEFAULT_OSM_LAYER_ITEMS: OsmLayerItem[] = [
  { key: 'earth', name: 'Earth / Landmass', source: 'world · earth' },
  { key: 'water', name: 'Water Bodies & Oceans', source: 'world · water' },
  { key: 'landuse', name: 'Parks & Green Landuse', source: 'world · landuse' },
  { key: 'roads', name: 'Roads & Highways', source: 'world · roads' },
  { key: 'borders', name: 'Country Borders', source: 'world · boundaries' },
  { key: 'labels', name: 'Text Labels', source: 'world · places' },
]

export interface BasemapSwitcherProps {
  layer?: BasemapLayerOption[]
  layers?: BasemapLayerOption[]
  overlay?: MapOverlayDefinition[]
  overlays?: MapOverlayDefinition[]
  defaultLayerId?: string
  activeLayerId?: string
  onLayerChange?: (layer: BasemapLayerOption) => void
  defaultOverlayIds?: string[]
  activeOverlayIds?: string[]
  onOverlayChange?: (ids: string[]) => void
  showOsmLayers?: boolean
  osmLayersState?: OsmLayersState
  onOsmLayersChange?: (next: OsmLayersState) => void
  osmLayerItems?: OsmLayerItem[]
  showBrightnessControl?: boolean
  brightness?: number
  onBrightnessChange?: (brightness: number) => void
  showDayNightControl?: boolean
  dayNightEnabled?: boolean
  onDayNightChange?: (enabled: boolean) => void
  position?: ControlPosition
  inNavigator?: boolean
  embedded?: boolean
  margin?: ControlMargin
  icon?: ReactNode
  tooltip?: string
  title?: string
  size?: number
  width?: number
  popoverPlacement?: 'auto' | 'left' | 'right' | 'top' | 'bottom'
  backgroundColor?: string
  color?: string
  style?: CSSProperties
  className?: string
  id?: string
}

type ActiveTabId = 'layers' | 'overlays' | 'osm-layers'

export function BasemapSwitcher({
  layer,
  layers,
  overlay,
  overlays,
  defaultLayerId,
  activeLayerId: controlledLayerId,
  onLayerChange,
  defaultOverlayIds = [],
  activeOverlayIds: controlledOverlayIds,
  onOverlayChange,
  showOsmLayers = false,
  osmLayersState,
  onOsmLayersChange,
  osmLayerItems = DEFAULT_OSM_LAYER_ITEMS,
  showBrightnessControl = true,
  brightness: controlledBrightness,
  onBrightnessChange,
  showDayNightControl = true,
  dayNightEnabled: controlledDayNight,
  onDayNightChange,
  position,
  inNavigator = false,
  embedded = false,
  margin,
  icon,
  tooltip,
  title,
  size,
  width,
  popoverPlacement = 'auto',
  backgroundColor,
  color,
  style,
  className = '',
  id,
}: BasemapSwitcherProps) {
  const { t } = useTranslation()
  const { isInAccordion } = useAccordionContext()
  const map = useMapInstance()

  const resolvedTooltip = tooltip ?? t('mapTools.basemap.title')
  const resolvedTitle = title ?? t('mapTools.basemap.title')

  const localizedOsmItems = useMemo<OsmLayerItem[]>(
    () =>
      osmLayerItems === DEFAULT_OSM_LAYER_ITEMS
        ? osmLayerItems.map((item) => ({
            ...item,
            name: t(`basemaps.osmLayers.${item.key}`, { defaultValue: item.name }),
          }))
        : osmLayerItems,
    [osmLayerItems, t]
  )

  const isEmbeddedInNav = inNavigator || embedded
  const isStandalone = !isEmbeddedInNav && (Boolean(position) || !isInAccordion)
  const isDark = isDarkColor(backgroundColor)
  const activeAccentColor = isDark ? '#60a5fa' : '#2563eb'

  const effectiveLayers =
    layer && layer.length > 0 ? layer : layers && layers.length > 0 ? layers : []
  const effectiveOverlays =
    overlay && overlay.length > 0
      ? overlay
      : overlays && overlays.length > 0
        ? overlays
        : []

  const defaultId =
    defaultLayerId || effectiveLayers.find((l) => l.default)?.id || null

  const [internalLayerId, setInternalLayerId] = useState<string | null>(defaultId)
  const activeLayerId =
    controlledLayerId !== undefined ? controlledLayerId : internalLayerId

  const initialOverlayIds =
    defaultOverlayIds.length > 0
      ? defaultOverlayIds
      : effectiveOverlays.filter((ov) => ov.default).map((ov) => ov.id)

  const [internalOverlayIds, setInternalOverlayIds] =
    useState<string[]>(initialOverlayIds)
  const activeOverlayIds =
    controlledOverlayIds !== undefined ? controlledOverlayIds : internalOverlayIds

  const [overlayOpacities, setOverlayOpacities] = useState<Record<string, number>>(
    () => {
      const initial: Record<string, number> = {}
      for (const ov of effectiveOverlays) {
        initial[ov.id] = ov.opacity ?? 1
      }
      return initial
    }
  )

  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const [activeTab, setActiveTab] = useState<ActiveTabId>('layers')
  const [internalOsmLayers, setInternalOsmLayers] = useState<
    Record<string, boolean>
  >(() => {
    const initial: Record<string, boolean> = {}
    for (const item of osmLayerItems) initial[item.key] = true
    return initial
  })

  const hasOsmLayers = Boolean(showOsmLayers || osmLayersState !== undefined)
  const effectiveOsmLayers = (osmLayersState ?? internalOsmLayers) as Record<
    string,
    boolean
  >
  const effectiveWidth = width ?? (hasOsmLayers ? 350 : 310)

  const [internalBrightness, setInternalBrightness] = useState(MAX_BRIGHTNESS)
  const activeBrightness =
    controlledBrightness !== undefined ? controlledBrightness : internalBrightness

  const [internalDayNight, setInternalDayNight] = useState(false)
  const activeDayNight =
    controlledDayNight !== undefined ? controlledDayNight : internalDayNight

  const {
    applyOverlay,
    removeOverlay,
    updateOverlayOpacity,
    syncBrightness,
    syncDayNight,
    activeOverlayIdsRef,
  } = useBasemapEffects({
    map,
    effectiveLayers,
    effectiveOverlays,
    activeLayerId,
    controlledLayerId,
    defaultId,
    activeOverlayIds,
    overlayOpacities,
    activeBrightness,
    activeDayNight,
  })

  const visibleOsmCount = useMemo(
    () =>
      osmLayerItems.filter((item) => effectiveOsmLayers[item.key] !== false)
        .length,
    [osmLayerItems, effectiveOsmLayers]
  )
  const allOsmVisible = visibleOsmCount === osmLayerItems.length

  const updateOsmLayers = (next: Record<string, boolean>) => {
    if (osmLayersState === undefined) {
      setInternalOsmLayers(next)
    }
    onOsmLayersChange?.(next as unknown as OsmLayersState)
  }

  const handleToggleOsmLayer = (layerKey: string) => {
    updateOsmLayers({
      ...effectiveOsmLayers,
      [layerKey]: !effectiveOsmLayers[layerKey],
    })
  }

  const handleSetAllOsmLayers = (visible: boolean) => {
    const next: Record<string, boolean> = { ...effectiveOsmLayers }
    for (const item of osmLayerItems) next[item.key] = visible
    updateOsmLayers(next)
  }

  const handleSelectLayer = (selected: BasemapLayerOption) => {
    if (!map || selected.id === activeLayerId) return

    if (controlledLayerId === undefined) {
      setInternalLayerId(selected.id)
      try {
        map.setStyle(selected.style)
      } catch (err) {
        console.error('Failed to set map style:', err)
        toast.error(t('mapTools.basemap.failedSwitch', { name: selected.name }))
        return
      }
    }

    onLayerChange?.(selected)
    toast.success(
      t('mapTools.basemap.switchedBasemap', { name: selected.name })
    )
  }

  const handleToggleOverlay = (ov: MapOverlayDefinition) => {
    const isCurrentlyActive = activeOverlayIds.includes(ov.id)
    const nextIds = isCurrentlyActive
      ? activeOverlayIds.filter((item) => item !== ov.id)
      : [...activeOverlayIds, ov.id]

    activeOverlayIdsRef.current = nextIds
    if (isCurrentlyActive) {
      removeOverlay(ov.id)
      toast.info(t('mapTools.basemap.disabledOverlay', { name: ov.name }))
    } else {
      applyOverlay(ov, overlayOpacities[ov.id] ?? 1)
      toast.success(t('mapTools.basemap.enabledOverlay', { name: ov.name }))
    }

    if (controlledOverlayIds === undefined) {
      setInternalOverlayIds(nextIds)
    }
    onOverlayChange?.(nextIds)
  }

  const handleOpacityChange = (ovId: string, value: number) => {
    setOverlayOpacities((prev) => ({ ...prev, [ovId]: value }))
    updateOverlayOpacity(ovId, value)
  }

  const handleBrightnessChange = (nextValue: number) => {
    const clamped = Math.max(
      MIN_BRIGHTNESS,
      Math.min(MAX_BRIGHTNESS, Math.round(nextValue))
    )
    if (controlledBrightness === undefined) {
      setInternalBrightness(clamped)
    }
    syncBrightness(clamped)
    onBrightnessChange?.(clamped)
  }

  const handleToggleDayNight = () => {
    const next = !activeDayNight
    if (controlledDayNight === undefined) {
      setInternalDayNight(next)
    }
    syncDayNight(next)
    onDayNightChange?.(next)
    if (next) toast.success(t('mapTools.basemap.dayNightEnabled'))
    else toast.info(t('mapTools.basemap.dayNightDisabled'))
  }

  const open = Boolean(anchorEl)
  const buttonSize = size ?? (isInAccordion ? 36 : 32)
  const activeFeatureCount = activeOverlayIds.length + (activeDayNight ? 1 : 0)

  const tabButtonStyle = (tab: ActiveTabId): CSSProperties => ({
    flex: 1,
    padding: '5px 6px',
    fontSize: '0.73rem',
    fontWeight: 600,
    whiteSpace: 'nowrap',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    backgroundColor: activeTab === tab ? '#ffffff' : 'transparent',
    color:
      activeTab === tab
        ? '#1d1d1f'
        : isDark
          ? '#cbd5e1'
          : 'var(--mlt-text-muted)',
    boxShadow: activeTab === tab ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
    transition: 'all 0.15s ease',
  })

  const buttonElement = (
    <button
      id={id}
      type="button"
      className={`mlt-icon-btn ${open ? 'active mlt-icon-btn-active' : ''} ${className}`.trim()}
      style={{
        width: buttonSize,
        height: buttonSize,
        position: 'relative',
        ...(color ? { color } : {}),
        ...(!isStandalone ? style : {}),
      }}
      onClick={(e: MouseEvent<HTMLButtonElement>) =>
        setAnchorEl(anchorEl ? null : e.currentTarget)
      }
      title={resolvedTooltip}
      aria-label={resolvedTooltip}
    >
      {icon ?? <LayersIcon size={isInAccordion ? 18 : 16} />}
      {activeFeatureCount > 0 && (
        <span
          className="mlt-button-badge"
          style={{
            position: 'absolute',
            top: 2,
            right: 2,
            background:
              activeDayNight && activeOverlayIds.length === 0
                ? '#f5b400'
                : '#2563eb',
            color: '#ffffff',
            fontSize: '9px',
            width: 14,
            height: 14,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            lineHeight: 1,
          }}
        >
          {activeFeatureCount}
        </span>
      )}
    </button>
  )

  const popoverContent = (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={() => setAnchorEl(null)}
      width={effectiveWidth}
      placement={popoverPlacement}
      backgroundColor={backgroundColor}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          minHeight: 0,
          overflowY: 'auto',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: '4px',
            borderBottom: '1px solid var(--mlt-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <LayersIcon size={16} style={{ color: '#2563eb' }} />
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
              {resolvedTitle}
            </span>
          </div>
          <button
            type="button"
            className="mlt-icon-btn"
            style={{ width: 24, height: 24, padding: 0 }}
            onClick={() => setAnchorEl(null)}
            title={t('mapTools.common.close')}
          >
            <CloseIcon size={14} />
          </button>
        </div>

        {(effectiveOverlays.length > 0 || hasOsmLayers) && (
          <div
            style={{
              display: 'flex',
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.08)'
                : 'rgba(0, 0, 0, 0.05)',
              borderRadius: '8px',
              padding: '2px',
              gap: '2px',
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('layers')}
              style={tabButtonStyle('layers')}
            >
              {t('mapTools.basemap.baseMapsTab', {
                count: effectiveLayers.length,
              })}
            </button>
            {effectiveOverlays.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('overlays')}
                style={tabButtonStyle('overlays')}
              >
                {t('mapTools.basemap.overlaysTab', {
                  active: activeOverlayIds.length,
                  total: effectiveOverlays.length,
                })}
              </button>
            )}
            {hasOsmLayers && (
              <button
                type="button"
                onClick={() => setActiveTab('osm-layers')}
                style={tabButtonStyle('osm-layers')}
              >
                {t('mapTools.basemap.osmLayersTab', {
                  visible: visibleOsmCount,
                  total: localizedOsmItems.length,
                })}
              </button>
            )}
          </div>
        )}

        {(activeTab === 'layers' ||
          (effectiveOverlays.length === 0 && !hasOsmLayers)) && (
          <BaseMapsTab
            layers={effectiveLayers}
            activeLayerId={activeLayerId}
            isDark={isDark}
            activeAccentColor={activeAccentColor}
            showBrightnessControl={showBrightnessControl}
            activeBrightness={activeBrightness}
            showDayNightControl={showDayNightControl}
            activeDayNight={activeDayNight}
            onSelectLayer={handleSelectLayer}
            onBrightnessChange={handleBrightnessChange}
            onToggleDayNight={handleToggleDayNight}
          />
        )}

        {activeTab === 'overlays' && effectiveOverlays.length > 0 && (
          <OverlaysTab
            overlays={effectiveOverlays}
            activeOverlayIds={activeOverlayIds}
            overlayOpacities={overlayOpacities}
            isDark={isDark}
            onToggleOverlay={handleToggleOverlay}
            onOpacityChange={handleOpacityChange}
          />
        )}

        {activeTab === 'osm-layers' && hasOsmLayers && (
          <OsmLayersTab
            items={localizedOsmItems}
            layersState={effectiveOsmLayers}
            allVisible={allOsmVisible}
            isDark={isDark}
            activeAccentColor={activeAccentColor}
            onToggleLayer={handleToggleOsmLayer}
            onSetAllLayers={handleSetAllOsmLayers}
          />
        )}
      </div>
    </Popover>
  )

  if (isStandalone) {
    return (
      <>
        <MapControlBox position={position ?? 'bottom-right'} margin={margin}>
          <div
            className={`mlt-panel mlt-view-control ${isDark ? 'mlt-dark' : ''}`.trim()}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '4px',
              width: 'fit-content',
              ...(backgroundColor ? { background: backgroundColor } : {}),
              ...style,
            }}
          >
            {buttonElement}
          </div>
        </MapControlBox>
        {popoverContent}
      </>
    )
  }

  return (
    <>
      {buttonElement}
      {popoverContent}
    </>
  )
}
