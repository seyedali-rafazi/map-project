import type { LayerCategory, MapEntity } from '../../../shared/types/entities'

export type QueryTarget = 'all' | LayerCategory

export type QueryLogic = 'AND' | 'OR'

export type FieldOperator =
  | 'eq'
  | 'neq'
  | 'contains'
  | 'not_contains'
  | 'starts_with'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'between'
  | 'in'

export type SpatialOperator = 'within' | 'outside'

export type SpatialShapeType = 'circle' | 'rectangle' | 'polygon'

export interface RangeValue {
  min: string
  max: string
}

export interface DrawnShapeItem {
  id: string
  name: string
  tool: SpatialShapeType
  center?: [number, number]
  radiusKm?: number
  bounds?: [[number, number], [number, number]]
  ring: [number, number][]
  areaSqKm?: number
  geometry: {
    type: 'Polygon'
    coordinates: [number, number][][]
  }
}

export interface QueryConditionPayload {
  field: string
  operator: FieldOperator
  value: string | number | [number, number] | string[]
}

export interface SpatialConditionPayload {
  shapeId: string
  shapeName: string
  shapeType: SpatialShapeType
  operator: SpatialOperator
  center?: [number, number]
  radiusKm?: number
  geometry: {
    type: 'Polygon'
    coordinates: [number, number][][]
  }
}

/**
 * Backend-ready Advanced Query request payload.
 * Maps cleanly to POST /api/v1/entities/query (e.g. PostGIS ST_Within / NOT ST_Within).
 */
export interface AdvancedQueryPayload {
  target: QueryTarget
  logic: QueryLogic
  spatialLogic: QueryLogic
  keyword?: string
  conditions: QueryConditionPayload[]
  spatial: SpatialConditionPayload[]
}

export interface MatchedEntityItem {
  category: LayerCategory
  entity: MapEntity
}

export interface AdvancedQueryResponse {
  query: AdvancedQueryPayload
  totalMatched: number
  countsByCategory: Record<LayerCategory, number>
  matchedIds: Record<LayerCategory, string[]>
  items: MatchedEntityItem[]
  executedAt: string
  durationMs: number
  source: 'frontend-sample' | 'mock' | 'api'
}

export interface CommittedFilterQuery {
  payload: AdvancedQueryPayload
  requestId: number
}

export interface FilterState {
  target: QueryTarget
  keyword: string
  selectValues: Record<string, string>
  rangeValues: Record<string, RangeValue>
  filterShape: DrawnShapeItem | null
  shapeOperator: SpatialOperator
  filterDrawMode: SpatialShapeType | null
  committedQuery: CommittedFilterQuery | null
  requestNonce: number
}
