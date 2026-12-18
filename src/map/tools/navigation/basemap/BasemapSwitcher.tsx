import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Tabs, TabsList, TabsTrigger } from '@/shared/components/ui'
import { toast } from '@/shared/components/ui/Toast'
import { cn } from '@/shared/lib/utils'
import { isDarkColor } from '@/shared/utils/color'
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
import { ToolIconButton } from '../../ui/ToolIconButton'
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
  const effectiveOverlays = useMemo<MapOverlayDefinition[]>(
    () =>
      overlay && overlay.length > 0
        ? overlay
        : overlays && overlays.length > 0
          ? overlays
          : [],
    [overlay, overlays]
  )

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

  // Keep dynamic catalog overlays in sync when overlays arrive asynchronously or change
  const appliedDefaultOverlaysRef = useRef(initialOverlayIds.length > 0)

  useEffect(() => {
    if (effectiveOverlays.length === 0) return

    setOverlayOpacities((prev) => {
      let changed = false
      const next = { ...prev }
      for (const ov of effectiveOverlays) {
        if (next[ov.id] === undefined) {
          next[ov.id] = ov.opacity ?? 1
          changed = true
        }
      }
      return changed ? next : prev
    })

    const validIds = new Set(effectiveOverlays.map((ov) => ov.id))

    if (controlledOverlayIds === undefined) {
      if (!appliedDefaultOverlaysRef.current) {
        const defaults = effectiveOverlays
          .filter((ov) => ov.default)
          .map((ov) => ov.id)
        appliedDefaultOverlaysRef.current = true
        if (defaults.length > 0) {
          setInternalOverlayIds(defaults)
          onOverlayChange?.(defaults)
          for (const ov of effectiveOverlays) {
            if (defaults.includes(ov.id)) {
              applyOverlay(ov, ov.opacity ?? 1)
            }
          }
          return
        }
      }

      setInternalOverlayIds((prev) => {
        const removed = prev.filter((id) => !validIds.has(id))
        if (removed.length === 0) return prev
        for (const id of removed) {
          removeOverlay(id)
        }
        const pruned = prev.filter((id) => validIds.has(id))
        onOverlayChange?.(pruned)
        return pruned
      })
    }
  }, [
    effectiveOverlays,
    controlledOverlayIds,
    applyOverlay,
    removeOverlay,
    onOverlayChange,
  ])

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

  const buttonElement = (
    <ToolIconButton
      id={id}
      compact={!isInAccordion}
      light={!isDark}
      active={open}
      tooltip={resolvedTooltip}
      tooltipSide={inNavigator ? 'right' : 'left'}
      className={className}
      style={{
        width: buttonSize,
        height: buttonSize,
        ...(color ? { color } : {}),
        ...(!isStandalone ? style : {}),
      }}
      onClick={(e: MouseEvent<HTMLButtonElement>) =>
        setAnchorEl(anchorEl ? null : e.currentTarget)
      }
    >
      {icon ?? <LayersIcon size={isInAccordion ? 18 : 16} />}
      {activeFeatureCount > 0 && (
        <span
          className={cn(
            'pointer-events-none absolute top-0.5 right-0.5 flex size-3.5 items-center justify-center rounded-full text-[9px] leading-none font-bold text-white shadow-xs',
            activeDayNight && activeOverlayIds.length === 0
              ? 'bg-[#f5b400]'
              : 'bg-blue-600'
          )}
        >
          {activeFeatureCount}
        </span>
      )}
    </ToolIconButton>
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
      <div className="thin-scrollbar flex min-h-0 flex-col gap-2.5 overflow-y-auto">
        <div className="flex items-center justify-between border-b border-border pb-1.5">
          <div className="flex items-center gap-1.5">
            <LayersIcon size={16} className="text-blue-500" />
            <span className="text-[0.9rem] font-bold">{resolvedTitle}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="size-6 p-0 text-muted-foreground hover:bg-white/12 hover:text-white"
            onClick={() => setAnchorEl(null)}
            title={t('mapTools.common.close')}
          >
            <CloseIcon size={14} />
          </Button>
        </div>

        {(effectiveOverlays.length > 0 || hasOsmLayers) && (
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as ActiveTabId)}
          >
            <TabsList
              className={cn(
                'flex h-auto w-full gap-0.5 rounded-lg border-0 p-0.5',
                isDark ? 'bg-white/8' : 'bg-black/5'
              )}
            >
              <TabsTrigger
                value="layers"
                className="flex-1 rounded-md px-1.5 py-1.5 text-[0.73rem] font-semibold data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
              >
                {t('mapTools.basemap.baseMapsTab', {
                  count: effectiveLayers.length,
                })}
              </TabsTrigger>
              {effectiveOverlays.length > 0 && (
                <TabsTrigger
                  value="overlays"
                  className="flex-1 rounded-md px-1.5 py-1.5 text-[0.73rem] font-semibold data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
                >
                  {t('mapTools.basemap.overlaysTab', {
                    active: activeOverlayIds.length,
                    total: effectiveOverlays.length,
                  })}
                </TabsTrigger>
              )}
              {hasOsmLayers && (
                <TabsTrigger
                  value="osm-layers"
                  className="flex-1 rounded-md px-1.5 py-1.5 text-[0.73rem] font-semibold data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-xs"
                >
                  {t('mapTools.basemap.osmLayersTab', {
                    visible: visibleOsmCount,
                    total: localizedOsmItems.length,
                  })}
                </TabsTrigger>
              )}
            </TabsList>
          </Tabs>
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
            className={cn(
              'flex w-fit flex-col items-center rounded-[10px] border p-1 backdrop-blur-xl',
              isDark
                ? 'border-white/14 text-slate-100 shadow-[0_6px_20px_rgba(0,0,0,0.36)]'
                : 'border-white/45 bg-white/92 text-slate-900 shadow-[0_8px_30px_rgba(0,0,0,0.14)]'
            )}
            style={{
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
