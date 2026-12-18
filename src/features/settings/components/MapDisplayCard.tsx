import { SlidersHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  COORDINATE_FORMATS,
  type CoordinateFormat,
} from '@/map/utils/coordinateFormats'
import { Button, Card, Label, Switch } from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'

export interface MapDisplayCardProps {
  coordinateFormat: CoordinateFormat
  showScaleBar: boolean
  showGraticule: boolean
  viewportLoading: boolean
  onCoordinateFormatChange: (fmt: CoordinateFormat) => void
  onToggleScaleBar: () => void
  onToggleGraticule: () => void
  onToggleViewportLoading: () => void
}

export function MapDisplayCard({
  coordinateFormat,
  showScaleBar,
  showGraticule,
  viewportLoading,
  onCoordinateFormatChange,
  onToggleScaleBar,
  onToggleGraticule,
  onToggleViewportLoading,
}: MapDisplayCardProps) {
  const { t } = useTranslation()

  const toggleRows = [
    {
      id: 'scaleBar',
      label: t('settings.mapDisplay.scaleBar'),
      checked: showScaleBar,
      onToggle: onToggleScaleBar,
    },
    {
      id: 'graticule',
      label: t('settings.mapDisplay.graticule'),
      checked: showGraticule,
      onToggle: onToggleGraticule,
    },
    {
      id: 'viewportLoading',
      label: t('settings.mapDisplay.viewportLoading'),
      checked: viewportLoading,
      onToggle: onToggleViewportLoading,
    },
  ]

  return (
    <Card className="flex flex-col gap-2.5 px-3.5 py-3">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center text-primary">
            <SlidersHorizontal size={17} />
          </span>
          <span className="text-[0.88rem] font-medium text-foreground/95">
            {t('settings.mapDisplay.title')}
          </span>
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            {t('settings.mapDisplay.coordinateFormat')}
          </span>
          <div
            className="grid grid-cols-4 gap-1.5"
            role="group"
            aria-label={t('settings.mapDisplay.coordinateFormat')}
          >
            {COORDINATE_FORMATS.map((fmt) => (
              <Button
                key={fmt}
                type="button"
                variant="outline"
                size="xs"
                className={cn(
                  'h-auto rounded-lg border-white/10 bg-white/[0.03] px-1 py-1.5 text-[0.72rem] font-medium text-[var(--rail-text)] hover:bg-white/[0.07] hover:text-slate-100',
                  coordinateFormat === fmt &&
                    'border-[var(--rail-accent-border)] bg-[var(--rail-accent-bg)] font-semibold text-[var(--rail-accent)] hover:bg-[var(--rail-accent-bg)] hover:text-[var(--rail-accent)]'
                )}
                onClick={() => onCoordinateFormatChange(fmt)}
                aria-pressed={coordinateFormat === fmt}
              >
                {fmt}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 pt-0.5">
          {toggleRows.map((row) => (
            <Label
              key={row.id}
              className="flex w-full cursor-pointer items-center justify-between gap-2.5"
            >
              <span className="text-[0.8rem] font-medium text-muted-foreground">
                {row.label}
              </span>
              <Switch checked={row.checked} onCheckedChange={row.onToggle} />
            </Label>
          ))}
        </div>
      </div>
    </Card>
  )
}
