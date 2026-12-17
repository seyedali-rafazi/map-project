import { Circle, Pentagon, Square, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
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

  return (
    <div className="flt-field">
      <label className="flt-label">{t('filter.area')}</label>

      <div className="flt-area-tools">
        <button
          type="button"
          className={`flt-area-btn ${filterDrawMode === 'circle' ? 'is-active' : ''}`}
          onClick={() => onToggleDrawMode('circle')}
          title={t('filter.circleHint')}
        >
          <Circle size={13} />
          <span>{t('filter.circle')}</span>
        </button>
        <button
          type="button"
          className={`flt-area-btn ${filterDrawMode === 'rectangle' ? 'is-active' : ''}`}
          onClick={() => onToggleDrawMode('rectangle')}
          title={t('filter.rectHint')}
        >
          <Square size={13} />
          <span>{t('filter.rect')}</span>
        </button>
        <button
          type="button"
          className={`flt-area-btn ${filterDrawMode === 'polygon' ? 'is-active' : ''}`}
          onClick={() => onToggleDrawMode('polygon')}
          title={t('filter.polygonHint')}
        >
          <Pentagon size={13} />
          <span>{t('filter.polygon')}</span>
        </button>
      </div>

      {filterShape && (
        <>
          <div className="flt-shape-chip">
            <span className="flt-shape-chip-name">{filterShape.name}</span>
            <button
              type="button"
              className="flt-shape-clear"
              onClick={onClearShape}
              title={t('filter.removeArea')}
            >
              <X size={13} />
            </button>
          </div>

          <div
            className="flt-mode-switch"
            role="group"
            aria-label={t('filter.areaMode')}
          >
            <button
              type="button"
              className={`flt-mode-btn is-within ${
                shapeOperator === 'within' ? 'is-active' : ''
              }`}
              onClick={() => onOperatorChange('within')}
            >
              {t('filter.inside')}
            </button>
            <button
              type="button"
              className={`flt-mode-btn is-outside ${
                shapeOperator === 'outside' ? 'is-active' : ''
              }`}
              onClick={() => onOperatorChange('outside')}
            >
              {t('filter.exclude')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
