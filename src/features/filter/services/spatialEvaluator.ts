import { calculateDistanceKm } from '../../../map/utils/geoCalculations'
import type { DrawnShapeItem, SpatialOperator } from '../store/filter.types'

/**
 * Ray-casting point-in-polygon check for [lon, lat] against a closed or open ring.
 * Treats points lying on an edge (within epsilon) as inside.
 */
export function isPointInPolygon(
  point: [number, number],
  ring: [number, number][]
): boolean {
  if (!ring || ring.length < 3) return false
  const [px, py] = point
  const EPS = 1e-9

  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]

    const minX = Math.min(xi, xj) - EPS
    const maxX = Math.max(xi, xj) + EPS
    const minY = Math.min(yi, yj) - EPS
    const maxY = Math.max(yi, yj) + EPS
    if (px >= minX && px <= maxX && py >= minY && py <= maxY) {
      const cross = (px - xi) * (yj - yi) - (py - yi) * (xj - xi)
      if (Math.abs(cross) < EPS) {
        return true
      }
    }

    const intersects =
      yi > py !== yj > py &&
      px < ((xj - xi) * (py - yi)) / (yj - yi) + xi
    if (intersects) {
      inside = !inside
    }
  }

  return inside
}

/**
 * Determines whether a [lon, lat] point falls inside a drawn shape.
 */
export function isPointInShape(
  point: [number, number],
  shape: DrawnShapeItem
): boolean {
  if (
    shape.tool === 'circle' &&
    shape.center &&
    typeof shape.radiusKm === 'number' &&
    Number.isFinite(shape.radiusKm)
  ) {
    return calculateDistanceKm(point, shape.center) <= shape.radiusKm
  }

  if (shape.tool === 'rectangle' && shape.bounds) {
    const [[minLng, minLat], [maxLng, maxLat]] = shape.bounds
    const [lon, lat] = point
    return lon >= minLng && lon <= maxLng && lat >= minLat && lat <= maxLat
  }

  return isPointInPolygon(point, shape.ring)
}

export function evaluateSpatialPredicate(
  point: [number, number],
  shape: DrawnShapeItem,
  operator: SpatialOperator
): boolean {
  const inside = isPointInShape(point, shape)
  return operator === 'within' ? inside : !inside
}
