import { Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  SHIP_CATEGORY_PALETTE,
  resolveShipCategory,
} from '../../../map/layers/ship/shipIcons'
import type {
  LayerCategory,
  MapEntity,
  ShipEntity,
} from '../../../shared/types/entities'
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
      className={`drawer-list-row ${isSelected ? 'is-selected' : ''}`}
      style={{ opacity: visible ? 1 : 0.45 }}
      onClick={() => onFocus(category, item.id)}
    >
      <div className="drawer-row-text">
        <div className="drawer-row-title-wrap">
          {shipColor && (
            <span
              className="theme-swatch-dot"
              style={{
                background: shipColor,
                borderColor: 'rgba(0,0,0,0.4)',
                width: 9,
                height: 9,
              }}
            />
          )}
          <span className="drawer-row-title">{primary}</span>
        </div>
        <span className="drawer-row-sub">
          <span className="latin-digits">{secondaryText}</span>
          {secondaryMetric && <> · {secondaryMetric}</>}
        </span>
      </div>
      <button
        type="button"
        className={`row-eye-btn ${visible ? 'is-visible' : ''}`}
        onClick={(e) => {
          e.stopPropagation()
          onToggleVisibility(category, item.id)
        }}
        title={visible ? t('layers.hideItem') : t('layers.showItem')}
      >
        {visible ? <Eye size={16} /> : <EyeOff size={16} />}
      </button>
    </div>
  )
}
