import { Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  SHIP_CATEGORY_PALETTE,
  resolveShipCategory,
} from '@/map/layers/ship/shipIcons'
import { Button } from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import type {
  LayerCategory,
  MapEntity,
  ShipEntity,
} from '@/shared/types/entities'
import { getEntityDisplayLabel } from '../utils/entityFormatters'

export interface EntityListRowProps {
  category: LayerCategory
  item: MapEntity
  visible: boolean
  isSelected: boolean
  onFocus: (category: LayerCategory, id: string) => void
  onToggleVisibility: (category: LayerCategory, id: string) => void
}

export function EntityListRow({
  category,
  item,
  visible,
  isSelected,
  onFocus,
  onToggleVisibility,
}: EntityListRowProps) {
  const { t } = useTranslation()
  const { primary, secondaryText, secondaryMetric } = getEntityDisplayLabel(
    category,
    item
  )

  const shipColor =
    category === 'ships'
      ? SHIP_CATEGORY_PALETTE[
          resolveShipCategory((item as ShipEntity).vesselType)
        ].fill
      : null

  return (
    <div
      className={cn(
        'flex cursor-pointer items-center justify-between gap-2.5 rounded-md border-b border-white/[0.05] px-1.5 py-3 transition-colors hover:bg-white/[0.04]',
        isSelected && 'bg-[#2e90fa]/10',
        !visible && 'opacity-45'
      )}
      onClick={() => onFocus(category, item.id)}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          {shipColor && (
            <span
              className="size-[9px] shrink-0 rounded-full border border-black/40"
              style={{ background: shipColor }}
            />
          )}
          <span className="latin-digits truncate text-[0.87rem] font-bold text-foreground">
            {primary}
          </span>
        </div>
        <span className="truncate text-[0.72rem] text-[#8b929e]">
          <span className="latin-digits">{secondaryText}</span>
          {secondaryMetric && <> · {secondaryMetric}</>}
        </span>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className={cn(
          'size-7 shrink-0 text-gray-500 hover:bg-white/[0.06]',
          visible && 'text-[#1d75d8] hover:text-[#38a1f3]'
        )}
        onClick={(e) => {
          e.stopPropagation()
          onToggleVisibility(category, item.id)
        }}
        title={visible ? t('layers.hideItem') : t('layers.showItem')}
      >
        {visible ? <Eye size={16} /> : <EyeOff size={16} />}
      </Button>
    </div>
  )
}
