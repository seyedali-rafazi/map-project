import { FILTER_FORM_FIELDS } from '../constants/fieldSchemas'
import type {
  AdvancedQueryPayload,
  DrawnShapeItem,
  QueryConditionPayload,
  QueryTarget,
  RangeValue,
  SpatialConditionPayload,
  SpatialOperator,
} from '../store/filter.types'

export interface BuildFormQueryParams {
  target: QueryTarget
  keyword: string
  selectValues: Record<string, string>
  rangeValues: Record<string, RangeValue>
  filterShape: DrawnShapeItem | null
  shapeOperator: SpatialOperator
}

/**
 * Converts Filter form state into a backend-ready AdvancedQueryPayload.
 */
export function buildFormQueryPayload(
  params: BuildFormQueryParams
): AdvancedQueryPayload {
  const {
    target,
    keyword,
    selectValues,
    rangeValues,
    filterShape,
    shapeOperator,
  } = params

  const conditions: QueryConditionPayload[] = []
  const formFields = FILTER_FORM_FIELDS[target]

  for (const field of formFields) {
    if (field.kind === 'select') {
      const val = (selectValues[field.key] ?? '').trim()
      if (val) {
        conditions.push({ field: field.key, operator: 'eq', value: val })
      }
    } else if (field.kind === 'range') {
      const range = rangeValues[field.key]
      if (!range) continue
      const minStr = range.min.trim()
      const maxStr = range.max.trim()
      const minNum = minStr !== '' ? Number(minStr) : NaN
      const maxNum = maxStr !== '' ? Number(maxStr) : NaN

      if (!Number.isNaN(minNum) && !Number.isNaN(maxNum)) {
        conditions.push({
          field: field.key,
          operator: 'between',
          value: [Math.min(minNum, maxNum), Math.max(minNum, maxNum)],
        })
      } else if (!Number.isNaN(minNum)) {
        conditions.push({ field: field.key, operator: 'gte', value: minNum })
      } else if (!Number.isNaN(maxNum)) {
        conditions.push({ field: field.key, operator: 'lte', value: maxNum })
      }
    } else if (field.kind === 'text') {
      const val = (selectValues[field.key] ?? '').trim()
      if (val) {
        conditions.push({ field: field.key, operator: 'contains', value: val })
      }
    }
  }

  const spatial: SpatialConditionPayload[] = []
  if (filterShape) {
    spatial.push({
      shapeId: filterShape.id,
      shapeName: filterShape.name,
      shapeType: filterShape.tool,
      operator: shapeOperator,
      ...(filterShape.center ? { center: filterShape.center } : {}),
      ...(filterShape.radiusKm !== undefined
        ? { radiusKm: filterShape.radiusKm }
        : {}),
      geometry: filterShape.geometry,
    })
  }

  const trimmedKeyword = keyword.trim()

  return {
    target,
    logic: 'AND',
    spatialLogic: 'AND',
    ...(trimmedKeyword ? { keyword: trimmedKeyword } : {}),
    conditions,
    spatial,
  }
}
