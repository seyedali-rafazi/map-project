import type { LayerCategory, MapEntity } from '../types/entities'
import {
  FILTER_FORM_FIELDS,
  getFieldSchema,
  type EntityDatasets,
} from './fieldSchemas'
import { evaluateSpatialPredicate } from './spatialUtils'
import type {
  AdvancedQueryPayload,
  AdvancedQueryResponse,
  DrawnShapeItem,
  FieldCondition,
  MatchedEntityItem,
  QueryConditionPayload,
  QueryLogic,
  QueryTarget,
  SpatialCondition,
  SpatialConditionPayload,
  SpatialOperator,
} from './queryTypes'

const ALL_CATEGORIES: LayerCategory[] = [
  'aircrafts',
  'airports',
  'ships',
  'maritimeTowers',
]

/**
 * Converts clean Filter form state (Type + select/range fields + keyword + shape)
 * into a standardized backend-ready AdvancedQueryPayload.
 */
export function buildFormQueryPayload(params: {
  target: QueryTarget
  keyword: string
  selectValues: Record<string, string>
  rangeValues: Record<string, { min: string; max: string }>
  selectedShapeId: string
  shapeOperator: SpatialOperator
  shapesById: Map<string, DrawnShapeItem>
}): AdvancedQueryPayload {
  const {
    target,
    keyword,
    selectValues,
    rangeValues,
    selectedShapeId,
    shapeOperator,
    shapesById,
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
  if (selectedShapeId) {
    const shape = shapesById.get(selectedShapeId)
    if (shape) {
      spatial.push({
        shapeId: shape.id,
        shapeName: shape.name,
        shapeType: shape.tool,
        operator: shapeOperator,
        ...(shape.center ? { center: shape.center } : {}),
        ...(shape.radiusKm !== undefined ? { radiusKm: shape.radiusKm } : {}),
        geometry: shape.geometry,
      })
    }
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

/**
 * Serializes UI builder state into a clean, backend-ready AdvancedQueryPayload JSON object.
 */
export function buildQueryPayload(params: {
  target: QueryTarget
  logic: QueryLogic
  spatialLogic: QueryLogic
  fieldConditions: FieldCondition[]
  spatialConditions: SpatialCondition[]
  shapesById: Map<string, DrawnShapeItem>
}): AdvancedQueryPayload {
  const {
    target,
    logic,
    spatialLogic,
    fieldConditions,
    spatialConditions,
    shapesById,
  } = params

  const conditions: QueryConditionPayload[] = []

  for (const cond of fieldConditions) {
    if (!cond.enabled) continue
    const schema = getFieldSchema(target, cond.field)
    const rawVal = cond.value.trim()

    if (cond.operator === 'between') {
      const fromNum = Number(rawVal)
      const toNum = Number((cond.valueTo ?? '').trim())
      if (
        rawVal === '' ||
        (cond.valueTo ?? '').trim() === '' ||
        Number.isNaN(fromNum) ||
        Number.isNaN(toNum)
      ) {
        continue
      }
      conditions.push({
        field: cond.field,
        operator: 'between',
        value: [Math.min(fromNum, toNum), Math.max(fromNum, toNum)],
      })
      continue
    }

    if (rawVal === '') continue

    if (cond.operator === 'in') {
      const tokens = rawVal
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
      if (tokens.length === 0) continue
      conditions.push({
        field: cond.field,
        operator: 'in',
        value: tokens,
      })
      continue
    }

    if (schema?.type === 'number') {
      const num = Number(rawVal)
      if (Number.isNaN(num)) continue
      conditions.push({
        field: cond.field,
        operator: cond.operator,
        value: num,
      })
      continue
    }

    conditions.push({
      field: cond.field,
      operator: cond.operator,
      value: rawVal,
    })
  }

  const spatial: SpatialConditionPayload[] = []
  for (const sp of spatialConditions) {
    if (!sp.enabled) continue
    const shape = shapesById.get(sp.shapeId)
    if (!shape) continue
    spatial.push({
      shapeId: shape.id,
      shapeName: shape.name,
      shapeType: shape.tool,
      operator: sp.operator,
      ...(shape.center ? { center: shape.center } : {}),
      ...(shape.radiusKm !== undefined ? { radiusKm: shape.radiusKm } : {}),
      geometry: shape.geometry,
    })
  }

  return {
    target,
    logic,
    spatialLogic,
    conditions,
    spatial,
  }
}

function evaluateCondition(
  entity: MapEntity,
  cond: QueryConditionPayload
): boolean {
  const raw = (entity as unknown as Record<string, unknown>)[cond.field]
  if (raw === undefined || raw === null) return false

  const op = cond.operator

  if (op === 'between' && Array.isArray(cond.value) && cond.value.length === 2) {
    const num = Number(raw)
    if (Number.isNaN(num)) return false
    const [minVal, maxVal] = cond.value as [number, number]
    return num >= minVal && num <= maxVal
  }

  if (op === 'in' && Array.isArray(cond.value)) {
    const entityStr = String(raw).toLowerCase()
    return (cond.value as string[]).some(
      (token) => token.toLowerCase() === entityStr
    )
  }

  if (op === 'gt' || op === 'gte' || op === 'lt' || op === 'lte') {
    const num = Number(raw)
    const targetNum = Number(cond.value)
    if (Number.isNaN(num) || Number.isNaN(targetNum)) return false
    if (op === 'gt') return num > targetNum
    if (op === 'gte') return num >= targetNum
    if (op === 'lt') return num < targetNum
    return num <= targetNum
  }

  if (typeof cond.value === 'number' && typeof raw === 'number') {
    if (op === 'eq') return raw === cond.value
    if (op === 'neq') return raw !== cond.value
  }

  const a = String(raw).toLowerCase()
  const b = String(cond.value).toLowerCase()

  switch (op) {
    case 'eq':
      return a === b
    case 'neq':
      return a !== b
    case 'contains':
      return a.includes(b)
    case 'not_contains':
      return !a.includes(b)
    case 'starts_with':
      return a.startsWith(b)
    default:
      return true
  }
}

function evaluateEntity(
  entity: MapEntity,
  payload: AdvancedQueryPayload,
  shapesById: Map<string, DrawnShapeItem>
): boolean {
  // 0. Optional free-text keyword search
  if (payload.keyword && payload.keyword.trim() !== '') {
    const q = payload.keyword.trim().toLowerCase()
    const searchable = Object.values(entity as unknown as Record<string, unknown>)
      .filter((v) => typeof v === 'string' || typeof v === 'number')
      .join(' ')
      .toLowerCase()
    if (!searchable.includes(q)) return false
  }

  // 1. Evaluate field / attribute conditions
  if (payload.conditions.length > 0) {
    const attrPass =
      payload.logic === 'AND'
        ? payload.conditions.every((cond) => evaluateCondition(entity, cond))
        : payload.conditions.some((cond) => evaluateCondition(entity, cond))
    if (!attrPass) return false
  }

  // 2. Evaluate spatial / shape conditions
  if (payload.spatial.length > 0) {
    const point: [number, number] = [entity.lon, entity.lat]
    const checkSpatial = (sp: SpatialConditionPayload) => {
      const shape = shapesById.get(sp.shapeId)
      if (!shape) {
        // Fallback: reconstruct temporary shape from payload geometry
        const fallbackShape: DrawnShapeItem = {
          id: sp.shapeId,
          name: sp.shapeName,
          tool: sp.shapeType,
          center: sp.center,
          radiusKm: sp.radiusKm,
          ring: sp.geometry.coordinates[0] ?? [],
          geometry: sp.geometry,
        }
        return evaluateSpatialPredicate(point, fallbackShape, sp.operator)
      }
      return evaluateSpatialPredicate(point, shape, sp.operator)
    }

    const spatialPass =
      payload.spatialLogic === 'AND'
        ? payload.spatial.every(checkSpatial)
        : payload.spatial.some(checkSpatial)
    if (!spatialPass) return false
  }

  return true
}

/**
 * Sample client-side query executor simulating an async backend endpoint (POST /api/v1/entities/query).
 * When a real backend is available, replace the body of this function with a fetch() call.
 */
export async function executeMockAdvancedQuery(
  payload: AdvancedQueryPayload,
  datasets: EntityDatasets,
  shapesById: Map<string, DrawnShapeItem>
): Promise<AdvancedQueryResponse> {
  const start = performance.now()

  // Brief simulated network latency so the UX matches a real backend request
  await new Promise((resolve) => setTimeout(resolve, 90))

  const targetCategories: LayerCategory[] =
    payload.target === 'all' ? ALL_CATEGORIES : [payload.target]

  const matchedIds: Record<LayerCategory, string[]> = {
    aircrafts: [],
    airports: [],
    ships: [],
    maritimeTowers: [],
  }
  const countsByCategory: Record<LayerCategory, number> = {
    aircrafts: 0,
    airports: 0,
    ships: 0,
    maritimeTowers: 0,
  }
  const items: MatchedEntityItem[] = []

  for (const category of targetCategories) {
    const list = datasets[category]
    for (const entity of list) {
      if (evaluateEntity(entity, payload, shapesById)) {
        matchedIds[category].push(entity.id)
        countsByCategory[category] += 1
        items.push({ category, entity })
      }
    }
  }

  const durationMs = Math.max(1, Math.round(performance.now() - start))

  return {
    query: payload,
    totalMatched: items.length,
    countsByCategory,
    matchedIds,
    items,
    executedAt: new Date().toISOString(),
    durationMs,
    source: 'frontend-sample',
  }
}
