import { useMemo, type FormEvent } from 'react'
import { RotateCcw, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAppDispatch, useAppSelector } from '@/app/store/hooks'
import { useAllMapEntities } from '@/features/entities'
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/shared/components/ui'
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
    <form
      className="flex min-h-0 flex-1 flex-col gap-3 px-3.5 pt-1 pb-3.5"
      onSubmit={handleSubmit}
    >
      <div className="thin-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pe-1">
        {/* Type Selector (Radix Select) */}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="flt-type-select" className="text-[0.72rem]">
            {t('filter.type')}
          </Label>
          <Select
            value={target}
            onValueChange={(value) =>
              dispatch(setFilterTarget(value as QueryTarget))
            }
          >
            <SelectTrigger id="flt-type-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TARGET_TYPE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {t(`filter.targets.${opt.value}`, { defaultValue: opt.label })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Keyword Search */}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="flt-keyword-input" className="text-[0.72rem]">
            {t('filter.keyword')}
          </Label>
          <div className="relative flex items-center">
            <Search
              size={14}
              className="pointer-events-none absolute start-2.5 text-gray-500"
            />
            <Input
              id="flt-keyword-input"
              type="text"
              className="latin-digits ps-[30px]"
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

        <Separator className="my-0.5 bg-white/8" />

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
      <div className="flex shrink-0 flex-col gap-2 border-t border-white/8 pt-2.5">
        {queryError && (
          <div
            className="text-center text-[0.74rem] font-medium text-red-400"
            role="alert"
          >
            {t('filter.queryError')}
          </div>
        )}

        {isFilterActive && activeResult && (
          <div className="text-center text-[0.74rem] font-semibold text-emerald-400">
            <span>
              {t('filter.matched', { count: activeResult.totalMatched })}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button
            type="submit"
            className="flex-1"
            disabled={isExecuting}
          >
            {isExecuting ? t('filter.filtering') : t('filter.applyFilter')}
          </Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                className="size-8.5 shrink-0"
                onClick={resetAll}
                aria-label={t('filter.resetFilter')}
              >
                <RotateCcw size={14} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t('filter.resetFilter')}</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </form>
  )
}

export default FilterPanel
