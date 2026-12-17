import {
  ALL_LAYER_CATEGORIES,
  type EntityDatasets,
  type LayerCategory,
  type MapEntity,
} from '../../../shared/types/entities'
import type {
  AdvancedQueryPayload,
  AdvancedQueryResponse,
  DrawnShapeItem,
  MatchedEntityItem,
  QueryConditionPayload,
  SpatialConditionPayload,
} from '../store/filter.types'
import { evaluateSpatialPredicate } from './spatialEvaluator'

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
  payload: AdvancedQueryPayload
): boolean {
  if (payload.keyword && payload.keyword.trim() !== '') {
    const q = payload.keyword.trim().toLowerCase()
    const searchable = Object.values(entity as unknown as Record<string, unknown>)
      .filter((v) => typeof v === 'string' || typeof v === 'number')
      .join(' ')
      .toLowerCase()
    if (!searchable.includes(q)) return false
  }

  if (payload.conditions.length > 0) {
    const attrPass =
      payload.logic === 'AND'
        ? payload.conditions.every((cond) => evaluateCondition(entity, cond))
        : payload.conditions.some((cond) => evaluateCondition(entity, cond))
    if (!attrPass) return false
  }

  if (payload.spatial.length > 0) {
    const point: [number, number] = [entity.lon, entity.lat]
    const checkSpatial = (sp: SpatialConditionPayload) => {
      const shape: DrawnShapeItem = {
        id: sp.shapeId,
        name: sp.shapeName,
        tool: sp.shapeType,
        center: sp.center,
        radiusKm: sp.radiusKm,
        ring: sp.geometry.coordinates[0] ?? [],
        geometry: sp.geometry,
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
 * Client-side mock query executor matching POST /api/v1/entities/query.
 */
export async function executeMockAdvancedQuery(
  payload: AdvancedQueryPayload,
  datasets: EntityDatasets,
  signal?: AbortSignal
): Promise<AdvancedQueryResponse> {
  const start = performance.now()

  await new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      const err = new Error('The operation was aborted.')
      err.name = 'AbortError'
      reject(err)
      return
    }
    const onAbort = () => {
      window.clearTimeout(timerId)
      const err = new Error('The operation was aborted.')
      err.name = 'AbortError'
      reject(err)
    }
    const timerId = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, 90)
    signal?.addEventListener('abort', onAbort, { once: true })
  })

  const targetCategories: readonly LayerCategory[] =
    payload.target === 'all' ? ALL_LAYER_CATEGORIES : [payload.target]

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
      if (evaluateEntity(entity, payload)) {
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
