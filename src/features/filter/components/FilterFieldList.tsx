import { useTranslation } from 'react-i18next'
import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui'
import type { EntityDatasets } from '@/shared/types/entities'
import {
  getFieldUniqueValues,
  type FilterFormField,
} from '../constants/fieldSchemas'
import type { QueryTarget, RangeValue } from '../store/filter.types'

const ALL_SENTINEL = '__all__'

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
          const currentVal = selectValues[field.key] || ALL_SENTINEL
          return (
            <div key={field.key} className="flex flex-col gap-1.5">
              <Label htmlFor={`flt-${field.key}`} className="text-[0.72rem]">
                {fieldLabel}
              </Label>
              <Select
                value={currentVal}
                onValueChange={(value) =>
                  onSelectChange(field.key, value === ALL_SENTINEL ? '' : value)
                }
              >
                <SelectTrigger id={`flt-${field.key}`} className="latin-digits">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_SENTINEL}>{t('filter.all')}</SelectItem>
                  {options.map((opt) => (
                    <SelectItem
                      key={opt}
                      value={opt}
                      className="latin-digits"
                    >
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )
        }

        if (field.kind === 'range') {
          const current = rangeValues[field.key] ?? { min: '', max: '' }
          const translatedUnit = field.unit
            ? t(`filter.units.${field.unit}`, { defaultValue: field.unit })
            : ''
          return (
            <div key={field.key} className="flex flex-col gap-1.5">
              <Label className="text-[0.72rem]">
                {fieldLabel}
                {translatedUnit ? ` (${translatedUnit})` : ''}
              </Label>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="number"
                  placeholder={t('filter.min')}
                  value={current.min}
                  onChange={(e) =>
                    onRangeChange(field.key, 'min', e.target.value)
                  }
                />
                <Input
                  type="number"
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
