import { useTranslation } from 'react-i18next'
import { Separator, Slider } from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import type { BasemapLayerOption } from '../../../overlays/basemapConfig'
import { MAX_BRIGHTNESS, MIN_BRIGHTNESS } from '../../../overlays/brightnessLayer'
import { CheckIcon, LayersIcon } from '../../ui/Icons'
import {
  BrightSunIcon,
  DayNightPreviewSvg,
  DimSunIcon,
} from './BasemapPreviewIcons'

export interface BaseMapsTabProps {
  layers: BasemapLayerOption[]
  activeLayerId: string | null
  isDark: boolean
  activeAccentColor: string
  showBrightnessControl: boolean
  activeBrightness: number
  showDayNightControl: boolean
  activeDayNight: boolean
  onSelectLayer: (layer: BasemapLayerOption) => void
  onBrightnessChange: (value: number) => void
  onToggleDayNight: () => void
}

export function BaseMapsTab({
  layers,
  activeLayerId,
  isDark,
  activeAccentColor,
  showBrightnessControl,
  activeBrightness,
  showDayNightControl,
  activeDayNight,
  onSelectLayer,
  onBrightnessChange,
  onToggleDayNight,
}: BaseMapsTabProps) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-3">
      <div
        className={cn(
          'grid gap-[7px]',
          layers.length === 3 ? 'grid-cols-3' : 'grid-cols-2'
        )}
      >
        {layers.map((l) => {
          const isCurrent = l.id === activeLayerId
          const isDarkCard =
            l.id.toLowerCase().includes('dark') ||
            l.id.toLowerCase().includes('blueprint')

          return (
            <div
              key={l.id}
              onClick={() => onSelectLayer(l)}
              className={cn(
                'relative flex cursor-pointer flex-col gap-1.5 rounded-lg p-1.5 transition-all',
                isDark
                  ? 'border border-white/15 bg-white/[0.04] hover:bg-white/[0.08]'
                  : 'border border-black/10 bg-black/[0.02] hover:bg-black/[0.05]',
                isCurrent &&
                  (isDark
                    ? 'border-2 border-blue-500 bg-blue-500/18 shadow-[0_2px_8px_rgba(37,99,235,0.2)]'
                    : 'border-2 border-blue-600 bg-blue-600/8 shadow-[0_2px_8px_rgba(37,99,235,0.15)]')
              )}
            >
              <div
                className="relative flex h-[46px] w-full items-center justify-center overflow-hidden rounded-[5px] border border-black/10"
                style={{
                  background: l.thumbnail
                    ? `url(${l.thumbnail}) center/cover no-repeat`
                    : l.previewBg
                      ? l.previewBg
                      : isDarkCard
                        ? 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)'
                        : 'linear-gradient(135deg, #e2e8f0 0%, #f8fafc 100%)',
                }}
              >
                <div
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, #888 1px, transparent 1px), linear-gradient(to bottom, #888 1px, transparent 1px)',
                    backgroundSize: '12px 12px',
                  }}
                />
                {l.icon ?? (
                  <LayersIcon
                    size={16}
                    className={cn(
                      'relative',
                      isDarkCard ? 'text-slate-400' : 'text-slate-500'
                    )}
                  />
                )}

                {isCurrent && (
                  <div className="absolute top-1 right-1 flex size-[15px] items-center justify-center rounded-full bg-blue-600 text-white">
                    <CheckIcon size={9} strokeWidth={3} />
                  </div>
                )}
              </div>

              <div
                className={cn(
                  'truncate text-center text-[0.73rem]',
                  isCurrent ? 'font-bold' : 'font-medium'
                )}
                style={{
                  color: isCurrent ? activeAccentColor : undefined,
                }}
              >
                {l.name}
              </div>
            </div>
          )
        })}
      </div>

      {showBrightnessControl && (
        <>
          <Separator className="bg-border" />
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[0.82rem] font-semibold">
                {t('mapTools.basemap.brightness')}
              </span>
              <button
                type="button"
                onClick={() => onBrightnessChange(MAX_BRIGHTNESS)}
                title={
                  activeBrightness < MAX_BRIGHTNESS
                    ? t('mapTools.basemap.resetBrightness')
                    : t('mapTools.basemap.mapBrightness')
                }
                className={cn(
                  'rounded border-0 bg-transparent px-1 py-0.5 text-[0.72rem] font-semibold tabular-nums',
                  activeBrightness < MAX_BRIGHTNESS
                    ? 'cursor-pointer text-[#f5b400]'
                    : 'cursor-default text-muted-foreground'
                )}
              >
                {activeBrightness}%
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onBrightnessChange(
                    Math.max(MIN_BRIGHTNESS, activeBrightness - 15)
                  )
                }
                title={t('mapTools.basemap.darkerMap')}
                aria-label={t('mapTools.basemap.decreaseBrightness')}
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-md border-0 bg-transparent text-muted-foreground transition-all hover:scale-105 hover:bg-[#f5b400]/12 hover:text-[#f5b400] active:scale-95"
              >
                <DimSunIcon size={18} />
              </button>

              <Slider
                min={MIN_BRIGHTNESS}
                max={MAX_BRIGHTNESS}
                step={1}
                value={[activeBrightness]}
                onValueChange={([val]) => {
                  if (val !== undefined) onBrightnessChange(val)
                }}
                aria-label={t('mapTools.basemap.mapBrightness')}
                trackClassName={cn(
                  'h-[7px]',
                  isDark ? 'bg-white/22' : 'bg-gray-400'
                )}
                rangeClassName="bg-[#f5b400]"
                thumbClassName="size-[19px] border-black/15 bg-white shadow-md"
              />

              <button
                type="button"
                onClick={() => onBrightnessChange(MAX_BRIGHTNESS)}
                title={t('mapTools.basemap.fullBrightness')}
                aria-label={t('mapTools.basemap.resetFullBrightness')}
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-md border-0 bg-transparent text-muted-foreground transition-all hover:scale-105 hover:bg-[#f5b400]/12 hover:text-[#f5b400] active:scale-95"
              >
                <BrightSunIcon size={18} />
              </button>
            </div>
          </div>
        </>
      )}

      {showDayNightControl && (
        <>
          <Separator className="bg-border" />
          <div className="flex flex-col gap-2">
            <span className="text-[0.72rem] font-bold tracking-[0.06em] text-muted-foreground uppercase">
              {t('mapTools.basemap.dayNightHeading')}
            </span>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onToggleDayNight}
                aria-pressed={activeDayNight}
                title={
                  activeDayNight
                    ? t('mapTools.basemap.dayNightOn')
                    : t('mapTools.basemap.dayNightOff')
                }
                className={cn(
                  'flex w-[146px] shrink-0 flex-col overflow-hidden rounded-[7px] border-2 border-border bg-transparent p-0 transition-all hover:-translate-y-0.5 hover:border-[#f5b400]/70',
                  activeDayNight &&
                    'border-[#f5b400] shadow-[0_3px_12px_rgba(245,180,0,0.28)]'
                )}
              >
                <span className="relative block h-[62px] w-full overflow-hidden">
                  <DayNightPreviewSvg enabled={activeDayNight} />
                </span>
                <span
                  className={cn(
                    'flex h-6 w-full items-center justify-center text-[0.76rem] font-bold tracking-[0.02em] transition-colors',
                    activeDayNight
                      ? 'bg-[#f5b400] text-white'
                      : isDark
                        ? 'bg-white/10 text-slate-300'
                        : 'bg-slate-400/22 text-slate-600'
                  )}
                >
                  {activeDayNight
                    ? t('mapTools.common.on')
                    : t('mapTools.common.off')}
                </span>
              </button>

              <div className="flex min-w-0 flex-col gap-1.5">
                <span className="text-[0.78rem] leading-snug text-muted-foreground">
                  {t('mapTools.basemap.dayNightDesc')}
                </span>
                {activeDayNight && (
                  <span className="inline-flex items-center gap-1.5 text-[0.68rem] font-semibold text-[#f5b400]">
                    <span className="size-1.5 shrink-0 rounded-full bg-[#f5b400]" />
                    {t('mapTools.basemap.liveUtc')}
                  </span>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
