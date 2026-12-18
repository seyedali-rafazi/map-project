import { useTranslation } from 'react-i18next'
import { Checkbox, Slider } from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import type { MapOverlayDefinition } from '../../../layers/weather/weatherOverlays'

export interface OverlaysTabProps {
  overlays: MapOverlayDefinition[]
  activeOverlayIds: string[]
  overlayOpacities: Record<string, number>
  isDark: boolean
  onToggleOverlay: (ov: MapOverlayDefinition) => void
  onOpacityChange: (ovId: string, opacity: number) => void
}

export function OverlaysTab({
  overlays,
  activeOverlayIds,
  overlayOpacities,
  isDark,
  onToggleOverlay,
  onOpacityChange,
}: OverlaysTabProps) {
  const { t } = useTranslation()
  return (
    <div className="thin-scrollbar flex max-h-[340px] flex-col gap-[7px] overflow-y-auto pe-0.5">
      {overlays.map((ov) => {
        const isChecked = activeOverlayIds.includes(ov.id)
        const opacity = overlayOpacities[ov.id] ?? 1

        return (
          <div
            key={ov.id}
            className={cn(
              'flex flex-col gap-1.5 rounded-lg border p-2 transition-all',
              isDark ? 'border-white/12' : 'border-black/10',
              isChecked &&
                (isDark
                  ? 'border-blue-500/50 bg-blue-500/12'
                  : 'border-blue-600/40 bg-blue-600/5')
            )}
          >
            <div
              className="flex cursor-pointer items-center justify-between gap-2"
              onClick={() => onToggleOverlay(ov)}
            >
              <div className="flex items-center gap-2">
                {ov.icon}
                <div>
                  <div
                    className={cn(
                      'text-[0.82rem]',
                      isChecked ? 'font-semibold' : 'font-medium',
                      isChecked && !isDark && 'text-blue-600'
                    )}
                  >
                    {ov.name}
                  </div>
                  {ov.description && (
                    <div className="text-[0.7rem] text-muted-foreground">
                      {ov.description}
                    </div>
                  )}
                </div>
              </div>

              <Checkbox
                checked={isChecked}
                onCheckedChange={() => onToggleOverlay(ov)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>

            {isChecked && (
              <div
                className="flex flex-col gap-1.5 border-t border-dashed border-border pt-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                {Array.isArray(ov.legend) && ov.legend.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ov.legend.map((stop, idx) => (
                      <span
                        key={`${ov.id}-leg-${idx}`}
                        className="inline-flex items-center gap-1 text-[0.66rem] text-muted-foreground"
                      >
                        <span
                          className="size-2 shrink-0 rounded-[2px] border border-white/22"
                          style={{ backgroundColor: stop.color }}
                        />
                        {stop.label}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <span className="min-w-[42px] text-[0.7rem] text-muted-foreground">
                    {t('mapTools.common.opacityLabel')}
                  </span>
                  <Slider
                    min={0}
                    max={1}
                    step={0.05}
                    value={[opacity]}
                    onValueChange={([val]) => {
                      if (val !== undefined) onOpacityChange(ov.id, val)
                    }}
                    className="flex-1"
                    trackClassName="h-1 bg-white/20"
                    rangeClassName="bg-blue-500"
                    thumbClassName="size-3.5 bg-blue-500"
                  />
                  <span className="min-w-8 text-end text-[0.7rem] tabular-nums text-muted-foreground">
                    {Math.round(opacity * 100)}%
                  </span>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
