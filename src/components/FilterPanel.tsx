import { useMemo } from 'react'
import { Circle, Square, Pentagon, RotateCcw, Search, X } from 'lucide-react'
import { useMapLayers } from '../context/MapLayersContext'
import { useQueryFilter } from '../context/QueryFilterContext'
import {
  FILTER_FORM_FIELDS,
  TARGET_TYPE_OPTIONS,
  getFieldUniqueValues,
} from '../query/fieldSchemas'
import type { QueryTarget, SpatialShapeType } from '../query/queryTypes'

export default function FilterPanel() {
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
            Type
          </label>
          <select
            id="flt-type-select"
            className="flt-control"
            value={target}
            onChange={(e) => setTarget(e.target.value as QueryTarget)}
          >
            {TARGET_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Keyword Search */}
        <div className="flt-field">
          <label className="flt-label" htmlFor="flt-keyword-input">
            Keyword
          </label>
          <div className="flt-search-wrap">
            <Search size={14} className="flt-search-icon" />
            <input
              id="flt-keyword-input"
              type="text"
              className="flt-control flt-control-search"
              placeholder="Name, callsign, code..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
        </div>

        {/* Dynamic Select & Range Fields */}
        {formFields.map((field) => {
          if (field.kind === 'select') {
            const options = getFieldUniqueValues(target, field.key, datasets)
            return (
              <div key={field.key} className="flt-field">
                <label className="flt-label" htmlFor={`flt-${field.key}`}>
                  {field.label}
                </label>
                <select
                  id={`flt-${field.key}`}
                  className="flt-control"
                  value={selectValues[field.key] ?? ''}
                  onChange={(e) => setSelectValue(field.key, e.target.value)}
                >
                  <option value="">All</option>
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
            return (
              <div key={field.key} className="flt-field">
                <label className="flt-label">
                  {field.label}
                  {field.unit ? ` (${field.unit})` : ''}
                </label>
                <div className="flt-range-row">
                  <input
                    type="number"
                    className="flt-control"
                    placeholder="Min"
                    value={current.min}
                    onChange={(e) =>
                      setRangeValue(field.key, 'min', e.target.value)
                    }
                  />
                  <input
                    type="number"
                    className="flt-control"
                    placeholder="Max"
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

        {/* Direct Map Area Draw (no modal, no colors) */}
        <div className="flt-field">
          <label className="flt-label">Area</label>

          <div className="flt-area-tools">
            <button
              type="button"
              className={`flt-area-btn ${
                filterDrawMode === 'circle' ? 'is-active' : ''
              }`}
              onClick={() => toggleDrawMode('circle')}
              title="Click center then radius on map"
            >
              <Circle size={13} />
              <span>Circle</span>
            </button>
            <button
              type="button"
              className={`flt-area-btn ${
                filterDrawMode === 'rectangle' ? 'is-active' : ''
              }`}
              onClick={() => toggleDrawMode('rectangle')}
              title="Click two corners on map"
            >
              <Square size={13} />
              <span>Rect</span>
            </button>
            <button
              type="button"
              className={`flt-area-btn ${
                filterDrawMode === 'polygon' ? 'is-active' : ''
              }`}
              onClick={() => toggleDrawMode('polygon')}
              title="Click points, double-click to finish"
            >
              <Pentagon size={13} />
              <span>Polygon</span>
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
                  title="Remove area"
                >
                  <X size={13} />
                </button>
              </div>

              <div className="flt-mode-switch" role="group" aria-label="Area mode">
                <button
                  type="button"
                  className={`flt-mode-btn is-within ${
                    shapeOperator === 'within' ? 'is-active' : ''
                  }`}
                  onClick={() => setShapeOperator('within')}
                >
                  Inside
                </button>
                <button
                  type="button"
                  className={`flt-mode-btn is-outside ${
                    shapeOperator === 'outside' ? 'is-active' : ''
                  }`}
                  onClick={() => setShapeOperator('outside')}
                >
                  Exclude
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flt-footer">
        {isFilterActive && activeResult && (
          <div className="flt-result-line">
            <span>{activeResult.totalMatched} matched</span>
          </div>
        )}

        <div className="flt-actions">
          <button
            type="submit"
            className="flt-apply-btn"
            disabled={isExecuting}
          >
            {isExecuting ? 'Filtering...' : 'Apply Filter'}
          </button>
          <button
            type="button"
            className="flt-reset-btn"
            onClick={resetAll}
            title="Reset filter"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>
    </form>
  )
}
