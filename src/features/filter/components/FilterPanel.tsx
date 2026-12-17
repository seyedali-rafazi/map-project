import { useMemo, type FormEvent } from 'react'
import { RotateCcw, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAppDispatch, useAppSelector } from '../../../app/store/hooks'
import { useAllMapEntities } from '../../entities'
import {
  FILTER_FORM_FIELDS,
  TARGET_TYPE_OPTIONS,
} from '../constants/fieldSchemas'
import { useActiveFilter } from '../hooks/useActiveFilter'
import {
  selectFilterDrawMode,
  selectFilterKeyword,
  selectFilterRangeValues,
  selectFilterSelectValues,
  selectFilterShape,
  selectFilterTarget,
  selectShapeOperator,
} from '../store/filterSelectors'
import {
  clearFilterShape,
  setFilterDrawMode,
  setFilterKeyword,
  setFilterRangeValue,
  setFilterSelectValue,
  setFilterTarget,
  setShapeOperator,
} from '../store/filterSlice'
import type { QueryTarget, SpatialShapeType } from '../store/filter.types'
import { FilterAreaSection } from './FilterAreaSection'
import { FilterFieldList } from './FilterFieldList'

export function FilterPanel() {
  const { t } = useTranslation()
  const dispatch = useAppDispatch()
  const { aircrafts, airports, ships, maritimeTowers } = useAllMapEntities()

  const target = useAppSelector(selectFilterTarget)
  const keyword = useAppSelector(selectFilterKeyword)
  const selectValues = useAppSelector(selectFilterSelectValues)
  const rangeValues = useAppSelector(selectFilterRangeValues)
  const filterShape = useAppSelector(selectFilterShape)
  const shapeOperator = useAppSelector(selectShapeOperator)
  const filterDrawMode = useAppSelector(selectFilterDrawMode)

  const {
    isExecuting,
    queryError,
    activeResult,
    isFilterActive,
    runQuery,
    resetAll,
  } = useActiveFilter()

  const datasets = useMemo(
    () => ({ aircrafts, airports, ships, maritimeTowers }),
    [aircrafts, airports, ships, maritimeTowers]
  )

  const formFields = FILTER_FORM_FIELDS[target]

  const handleToggleDrawMode = (mode: SpatialShapeType) => {
    dispatch(setFilterDrawMode(filterDrawMode === mode ? null : mode))
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    runQuery()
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
            onChange={(e) =>
              dispatch(setFilterTarget(e.target.value as QueryTarget))
            }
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
              onChange={(e) => dispatch(setFilterKeyword(e.target.value))}
            />
          </div>
        </div>

        {/* Dynamic Select & Range Fields */}
        <FilterFieldList
          target={target}
          fields={formFields}
          datasets={datasets}
          selectValues={selectValues}
          rangeValues={rangeValues}
          onSelectChange={(fieldKey, value) =>
            dispatch(setFilterSelectValue({ fieldKey, value }))
          }
          onRangeChange={(fieldKey, part, value) =>
            dispatch(setFilterRangeValue({ fieldKey, part, value }))
          }
        />

        <div className="flt-divider" />

        {/* Direct Map Area Draw */}
        <FilterAreaSection
          filterDrawMode={filterDrawMode}
          filterShape={filterShape}
          shapeOperator={shapeOperator}
          onToggleDrawMode={handleToggleDrawMode}
          onClearShape={() => dispatch(clearFilterShape())}
          onOperatorChange={(op) => dispatch(setShapeOperator(op))}
        />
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

export default FilterPanel
