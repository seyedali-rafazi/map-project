import type { LayerCategory, MapEntity } from '../types/entities'

export type QueryTarget = 'all' | LayerCategory

export type QueryLogic = 'AND' | 'OR'

export type FieldDataType = 'string' | 'number' | 'enum'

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

export interface FieldSchema {
  key: string
  label: string
  type: FieldDataType
  unit?: string
  placeholder?: string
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

export interface FieldCondition {
  id: string
  field: string
  operator: FieldOperator
  value: string
  valueTo?: string
  enabled: boolean
}

export interface SpatialCondition {
  id: string
  shapeId: string
  operator: SpatialOperator
  enabled: boolean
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
 * Designed to map cleanly to POST /api/v1/entities/query (e.g. PostGIS ST_Within / NOT ST_Within).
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
