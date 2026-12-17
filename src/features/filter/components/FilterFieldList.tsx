import { useTranslation } from 'react-i18next'
import type { EntityDatasets } from '../../../shared/types/entities'
import {
  getFieldUniqueValues,
  type FilterFormField,
} from '../constants/fieldSchemas'
import type { QueryTarget, RangeValue } from '../store/filter.types'

export interface FilterFieldListProps {
  target: QueryTarget
  fields: FilterFormField[]
  datasets: EntityDatasets
  selectValues: Record<string, string>
  rangeValues: Record<string, RangeValue>
  onSelectChange: (fieldKey: string, value: string) => void
  onRangeChange: (fieldKey: string, part: 'min' | 'max', value: string) => void
}

export function FilterFieldList({
  target,
  fields,
  datasets,
  selectValues,
  rangeValues,
  onSelectChange,
  onRangeChange,
}: FilterFieldListProps) {
  const { t } = useTranslation()

  return (
    <>
      {fields.map((field) => {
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
                onChange={(e) => onSelectChange(field.key, e.target.value)}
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
                    onRangeChange(field.key, 'min', e.target.value)
                  }
                />
                <input
                  type="number"
                  className="flt-control"
                  placeholder={t('filter.max')}
                  value={current.max}
                  onChange={(e) =>
                    onRangeChange(field.key, 'max', e.target.value)
                  }
                />
              </div>
            </div>
          )
        }

        return null
      })}
    </>
  )
}
