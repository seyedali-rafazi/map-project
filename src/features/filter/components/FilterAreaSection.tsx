import { Circle, Pentagon, Square, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  Button,
  Label,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import type {
  DrawnShapeItem,
  SpatialOperator,
  SpatialShapeType,
} from '../store/filter.types'

export interface FilterAreaSectionProps {
  filterDrawMode: SpatialShapeType | null
  filterShape: DrawnShapeItem | null
  shapeOperator: SpatialOperator
  onToggleDrawMode: (mode: SpatialShapeType) => void
  onClearShape: () => void
  onOperatorChange: (operator: SpatialOperator) => void
}

export function FilterAreaSection({
  filterDrawMode,
  filterShape,
  shapeOperator,
  onToggleDrawMode,
  onClearShape,
  onOperatorChange,
}: FilterAreaSectionProps) {
  const { t } = useTranslation()

  const drawButtons: Array<{
    mode: SpatialShapeType
    icon: React.ReactNode
    label: string
    hint: string
  }> = [
    {
      mode: 'circle',
      icon: <Circle size={13} />,
      label: t('filter.circle'),
      hint: t('filter.circleHint'),
    },
    {
      mode: 'rectangle',
      icon: <Square size={13} />,
      label: t('filter.rect'),
      hint: t('filter.rectHint'),
    },
    {
      mode: 'polygon',
      icon: <Pentagon size={13} />,
      label: t('filter.polygon'),
      hint: t('filter.polygonHint'),
    },
  ]

  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-[0.72rem]">{t('filter.area')}</Label>

      <div className="grid grid-cols-3 gap-1.5">
        {drawButtons.map((btn) => {
          const active = filterDrawMode === btn.mode
          return (
            <Tooltip key={btn.mode}>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn(
                    'h-8 gap-1 border-white/10 bg-surface px-1.5 text-[0.74rem] font-medium text-slate-300 hover:bg-[#26292d] hover:text-white',
                    active &&
                      'border-primary bg-primary/22 text-blue-400 hover:bg-primary/30 hover:text-blue-300'
                  )}
                  onClick={() => onToggleDrawMode(btn.mode)}
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>{btn.hint}</TooltipContent>
            </Tooltip>
          )
        })}
      </div>

      {filterShape && (
        <>
          <div className="mt-0.5 flex h-8 items-center justify-between rounded-[7px] border border-white/10 bg-[#23262a] px-2.5">
            <span className="truncate text-[0.78rem] font-medium text-foreground">
              {filterShape.name}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="size-5 rounded-[5px] text-muted-foreground hover:bg-red-500/20 hover:text-red-400"
              onClick={onClearShape}
              title={t('filter.removeArea')}
            >
              <X size={13} />
            </Button>
          </div>

          <div
            className="mt-0.5 grid grid-cols-2 gap-1.5"
            role="group"
            aria-label={t('filter.areaMode')}
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={cn(
                'h-[30px] border-white/10 bg-surface text-[0.75rem] font-semibold text-muted-foreground hover:text-foreground',
                shapeOperator === 'within' &&
                  'border-emerald-500/55 bg-emerald-500/16 text-emerald-400 hover:bg-emerald-500/22 hover:text-emerald-300'
              )}
              onClick={() => onOperatorChange('within')}
            >
              {t('filter.inside')}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={cn(
                'h-[30px] border-white/10 bg-surface text-[0.75rem] font-semibold text-muted-foreground hover:text-foreground',
                shapeOperator === 'outside' &&
                  'border-red-500/55 bg-red-500/16 text-red-400 hover:bg-red-500/22 hover:text-red-300'
              )}
              onClick={() => onOperatorChange('outside')}
            >
              {t('filter.exclude')}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
