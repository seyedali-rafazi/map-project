import {
  calculateDistanceKm,
  createGeoJSONCircle,
} from '../map-tools/utils/geoCalculations'
import type {
  DrawnShapeItem,
  SpatialOperator,
  SpatialShapeType,
} from './queryTypes'

/**
 * Ray-casting point-in-polygon check for [lon, lat] against a closed or open ring.
 * Also treats points lying on an edge (within epsilon) as inside.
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

    // Check if point lies directly on segment (i, j)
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
 * - Circles use exact Haversine great-circle distance (km) against center & radiusKm.
 * - Rectangles use exact bounding box comparison when bounds are available.
 * - Polygons (and fallback) use ray-casting point-in-polygon.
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
    const distKm = calculateDistanceKm(point, shape.center)
    return distKm <= shape.radiusKm
  }

  if (shape.tool === 'rectangle' && shape.bounds) {
    const [[minLng, minLat], [maxLng, maxLat]] = shape.bounds
    const [lon, lat] = point
    return lon >= minLng && lon <= maxLng && lat >= minLat && lat <= maxLat
  }

  return isPointInPolygon(point, shape.ring)
}

/**
 * Evaluates a spatial predicate:
 * - 'within': true when point is inside the shape (include only items inside)
 * - 'outside': true when point is NOT inside the shape (exclude items inside)
 */
export function evaluateSpatialPredicate(
  point: [number, number],
  shape: DrawnShapeItem,
  operator: SpatialOperator
): boolean {
  const inside = isPointInShape(point, shape)
  return operator === 'within' ? inside : !inside
}

function isAreaTool(tool: unknown): tool is SpatialShapeType {
  return tool === 'circle' || tool === 'rectangle' || tool === 'polygon'
}

/**
 * Normalizes a layer entry from MapTools' DrawLayersContext into a clean DrawnShapeItem.
 */
export function normalizeDrawnLayerToShape(
  raw: Record<string, any>
): DrawnShapeItem | null {
  if (!raw || !isAreaTool(raw.tool) || !raw.id) return null

  const tool: SpatialShapeType = raw.tool
  const name: string =
    raw.name ||
    raw.properties?.name ||
    `${tool.charAt(0).toUpperCase() + tool.slice(1)} ${raw.id.slice(-4)}`

  const areaSqKm =
    typeof raw.metrics?.areaSqKm === 'number' ? raw.metrics.areaSqKm : undefined

  let ring: [number, number][] = []
  const geomCoords = raw.feature?.geometry?.coordinates?.[0]
  if (Array.isArray(geomCoords) && geomCoords.length >= 3) {
    ring = geomCoords.map((pt: number[]) => [Number(pt[0]), Number(pt[1])])
  }

  let center: [number, number] | undefined
  let radiusKm: number | undefined
  let bounds: [[number, number], [number, number]] | undefined

  if (tool === 'circle') {
    const rawCenter = raw.properties?.center ?? raw.coordinates
    if (Array.isArray(rawCenter) && rawCenter.length >= 2) {
      center = [Number(rawCenter[0]), Number(rawCenter[1])]
    }
    const rawRadius = raw.properties?.radiusKm ?? raw.metrics?.radiusKm
    if (typeof rawRadius === 'number' && Number.isFinite(rawRadius)) {
      radiusKm = rawRadius
    }
    if (ring.length < 3 && center && radiusKm) {
      ring = createGeoJSONCircle(center, radiusKm) as [number, number][]
    }
  } else if (tool === 'rectangle') {
    const p1 = raw.properties?.p1 ?? raw.coordinates?.[0]
    const p2 = raw.properties?.p2 ?? raw.coordinates?.[1]
    if (
      Array.isArray(p1) &&
      p1.length >= 2 &&
      Array.isArray(p2) &&
      p2.length >= 2
    ) {
      const minLng = Math.min(Number(p1[0]), Number(p2[0]))
      const maxLng = Math.max(Number(p1[0]), Number(p2[0]))
      const minLat = Math.min(Number(p1[1]), Number(p2[1]))
      const maxLat = Math.max(Number(p1[1]), Number(p2[1]))
      bounds = [
        [minLng, minLat],
        [maxLng, maxLat],
      ]
      if (ring.length < 4) {
        ring = [
          [minLng, minLat],
          [maxLng, minLat],
          [maxLng, maxLat],
          [minLng, maxLat],
          [minLng, minLat],
        ]
      }
    }
  } else if (tool === 'polygon') {
    if (ring.length < 3) {
      const verts = raw.properties?.vertices ?? raw.coordinates
      if (Array.isArray(verts) && verts.length >= 3) {
        const mapped = verts.map(
          (pt: number[]) => [Number(pt[0]), Number(pt[1])] as [number, number]
        )
        ring = [...mapped, mapped[0]]
      }
    }
  }

  if (ring.length < 3) return null

  // Ensure closed polygon ring for valid GeoJSON
  const first = ring[0]
  const last = ring[ring.length - 1]
  const closedRing: [number, number][] =
    first[0] === last[0] && first[1] === last[1] ? ring : [...ring, first]

  return {
    id: String(raw.id),
    name,
    tool,
    center,
    radiusKm,
    bounds,
    ring: closedRing,
    areaSqKm,
    geometry: {
      type: 'Polygon',
      coordinates: [closedRing],
    },
  }
}

export function getShapeBounds(
  shape: DrawnShapeItem
): [[number, number], [number, number]] | null {
  if (shape.bounds) return shape.bounds
  if (!shape.ring || shape.ring.length === 0) return null

  let minLng = Infinity
  let maxLng = -Infinity
  let minLat = Infinity
  let maxLat = -Infinity

  for (const [lng, lat] of shape.ring) {
    if (lng < minLng) minLng = lng
    if (lng > maxLng) maxLng = lng
    if (lat < minLat) minLat = lat
    if (lat > maxLat) maxLat = lat
  }

  if (
    !Number.isFinite(minLng) ||
    !Number.isFinite(maxLng) ||
    !Number.isFinite(minLat) ||
    !Number.isFinite(maxLat)
  ) {
    return null
  }

  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ]
}
