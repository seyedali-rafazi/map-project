import { useMemo } from 'react'
import { Circle, Square, Pentagon, RotateCcw, Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useMapLayers } from '../context/MapLayersContext'
import { useQueryFilter } from '../context/QueryFilterContext'
import {
  FILTER_FORM_FIELDS,
  TARGET_TYPE_OPTIONS,
  getFieldUniqueValues,
} from '../query/fieldSchemas'
import type { QueryTarget, SpatialShapeType } from '../query/queryTypes'

export default function FilterPanel() {
  const { t } = useTranslation()
  const { aircrafts, airports, ships, maritimeTowers } = useMapLayers()

  const {
    target,
    setTarget,
    keyword,
    setKeyword,
    selectValues,
    setSelectValue,
    rangeValues,
    setRangeValue,
    filterShape,
    clearFilterShape,
    shapeOperator,
    setShapeOperator,
    filterDrawMode,
    setFilterDrawMode,
    isExecuting,
    queryError,
    activeResult,
    isFilterActive,
    runQuery,
    resetAll,
  } = useQueryFilter()

  const datasets = useMemo(
    () => ({ aircrafts, airports, ships, maritimeTowers }),
    [aircrafts, airports, ships, maritimeTowers]
  )

  const formFields = FILTER_FORM_FIELDS[target]

  const toggleDrawMode = (mode: SpatialShapeType) => {
    setFilterDrawMode(filterDrawMode === mode ? null : mode)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void runQuery()
  }

  return (
    <form className="drawer-body flt-form" onSubmit={handleSubmit}>
      <div className="flt-fields-scroll">
        {/* Type Selector */}
        <div className="flt-field">
          <label className="flt-label" htmlFor="flt-type-select">
            {t('filter.type')}
          </label>
          <select
            id="flt-type-select"
            className="flt-control"
            value={target}
            onChange={(e) => setTarget(e.target.value as QueryTarget)}
          >
            {TARGET_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {t(`filter.targets.${opt.value}`, { defaultValue: opt.label })}
              </option>
            ))}
          </select>
        </div>

        {/* Keyword Search */}
        <div className="flt-field">
          <label className="flt-label" htmlFor="flt-keyword-input">
            {t('filter.keyword')}
          </label>
          <div className="flt-search-wrap">
            <Search size={14} className="flt-search-icon" />
            <input
              id="flt-keyword-input"
              type="text"
              className="flt-control flt-control-search"
              placeholder={t('filter.keywordPlaceholder')}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
        </div>

        {/* Dynamic Select & Range Fields */}
        {formFields.map((field) => {
          const fieldLabel = t(`filter.fields.${field.key}`, {
            defaultValue: field.label,
          })

          if (field.kind === 'select') {
            const options = getFieldUniqueValues(target, field.key, datasets)
            return (
              <div key={field.key} className="flt-field">
                <label className="flt-label" htmlFor={`flt-${field.key}`}>
                  {fieldLabel}
                </label>
                <select
                  id={`flt-${field.key}`}
                  className="flt-control latin-digits"
                  value={selectValues[field.key] ?? ''}
                  onChange={(e) => setSelectValue(field.key, e.target.value)}
                >
                  <option value="">{t('filter.all')}</option>
                  {options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            )
          }

          if (field.kind === 'range') {
            const current = rangeValues[field.key] ?? { min: '', max: '' }
            const translatedUnit = field.unit
              ? t(`filter.units.${field.unit}`, { defaultValue: field.unit })
              : ''
            return (
              <div key={field.key} className="flt-field">
                <label className="flt-label">
                  {fieldLabel}
                  {translatedUnit ? ` (${translatedUnit})` : ''}
                </label>
                <div className="flt-range-row">
                  <input
                    type="number"
                    className="flt-control"
                    placeholder={t('filter.min')}
                    value={current.min}
                    onChange={(e) =>
                      setRangeValue(field.key, 'min', e.target.value)
                    }
                  />
                  <input
                    type="number"
                    className="flt-control"
                    placeholder={t('filter.max')}
                    value={current.max}
                    onChange={(e) =>
                      setRangeValue(field.key, 'max', e.target.value)
                    }
                  />
                </div>
              </div>
            )
          }

          return null
        })}

        <div className="flt-divider" />

        {/* Direct Map Area Draw */}
        <div className="flt-field">
          <label className="flt-label">{t('filter.area')}</label>

          <div className="flt-area-tools">
            <button
              type="button"
              className={`flt-area-btn ${
                filterDrawMode === 'circle' ? 'is-active' : ''
              }`}
              onClick={() => toggleDrawMode('circle')}
              title={t('filter.circleHint')}
            >
              <Circle size={13} />
              <span>{t('filter.circle')}</span>
            </button>
            <button
              type="button"
              className={`flt-area-btn ${
                filterDrawMode === 'rectangle' ? 'is-active' : ''
              }`}
              onClick={() => toggleDrawMode('rectangle')}
              title={t('filter.rectHint')}
            >
              <Square size={13} />
              <span>{t('filter.rect')}</span>
            </button>
            <button
              type="button"
              className={`flt-area-btn ${
                filterDrawMode === 'polygon' ? 'is-active' : ''
              }`}
              onClick={() => toggleDrawMode('polygon')}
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
                  onClick={clearFilterShape}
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
                  onClick={() => setShapeOperator('within')}
                >
                  {t('filter.inside')}
                </button>
                <button
                  type="button"
                  className={`flt-mode-btn is-outside ${
                    shapeOperator === 'outside' ? 'is-active' : ''
                  }`}
                  onClick={() => setShapeOperator('outside')}
                >
                  {t('filter.exclude')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flt-footer">
        {queryError && (
          <div className="flt-error-line" role="alert">
            {t('filter.queryError')}
          </div>
        )}

        {isFilterActive && activeResult && (
          <div className="flt-result-line">
            <span>
              {t('filter.matched', { count: activeResult.totalMatched })}
            </span>
          </div>
        )}

        <div className="flt-actions">
          <button
            type="submit"
            className="flt-apply-btn"
            disabled={isExecuting}
          >
            {isExecuting ? t('filter.filtering') : t('filter.applyFilter')}
          </button>
          <button
            type="button"
            className="flt-reset-btn"
            onClick={resetAll}
            title={t('filter.resetFilter')}
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>
    </form>
  )
}
