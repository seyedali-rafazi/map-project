import type { LngLatTuple } from '../core/mapUtils'

/**
 * Calculate Great Circle distance between two points [lon, lat] using Haversine formula.
 * Returns distance in kilometers.
 */
export function calculateDistanceKm(p1: LngLatTuple, p2: LngLatTuple): number {
  const R = 6371
  const dLat = ((p2[1] - p1[1]) * Math.PI) / 180
  const dLon = ((p2[0] - p1[0]) * Math.PI) / 180
  const lat1 = (p1[1] * Math.PI) / 180
  const lat2 = (p2[1] * Math.PI) / 180

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * Calculate total path distance for a line coordinate array [[lon, lat], ...].
 */
export function calculateLineDistanceKm(coordinates: LngLatTuple[]): number {
  if (!coordinates || coordinates.length < 2) return 0
  let total = 0
  for (let i = 0; i < coordinates.length - 1; i++) {
    total += calculateDistanceKm(coordinates[i], coordinates[i + 1])
  }
  return total
}

/**
 * Approximate spherical polygon area in square meters.
 */
export function calculatePolygonAreaSqM(coordinates: LngLatTuple[]): number {
  if (!coordinates || coordinates.length < 3) return 0
  const R = 6378137
  let area = 0
  const len = coordinates.length

  for (let i = 0; i < len; i++) {
    const p1 = coordinates[i]
    const p2 = coordinates[(i + 1) % len]
    const dLon = ((p2[0] - p1[0]) * Math.PI) / 180
    const lat1 = (p1[1] * Math.PI) / 180
    const lat2 = (p2[1] * Math.PI) / 180
    area += dLon * (2 + Math.sin(lat1) + Math.sin(lat2))
  }

  return (Math.abs(area) * R * R) / 4.0
}

/**
 * Generate a GeoJSON Polygon ring approximating a circle given center [lon, lat] and radius in km.
 */
export function createGeoJSONCircle(
  center: LngLatTuple,
  radiusInKm: number,
  points = 64
): LngLatTuple[] {
  const coords: LngLatTuple[] = []
  const cosLat = Math.cos((center[1] * Math.PI) / 180)
  const distanceX =
    radiusInKm / (111.32 * (Math.abs(cosLat) < 1e-6 ? 1e-6 : cosLat))
  const distanceY = radiusInKm / 110.574

  for (let i = 0; i < points; i++) {
    const theta = (i / points) * (2 * Math.PI)
    coords.push([
      center[0] + distanceX * Math.cos(theta),
      center[1] + distanceY * Math.sin(theta),
    ])
  }
  coords.push(coords[0])
  return coords
}

/**
 * Midpoint between two [lon, lat] coordinates.
 */
export function getMidpoint(pt1: LngLatTuple, pt2: LngLatTuple): LngLatTuple {
  return [(pt1[0] + pt2[0]) / 2, (pt1[1] + pt2[1]) / 2]
}

/**
 * Line segment intersection check between segment (p1->p2) and (p3->p4).
 */
export function getLineIntersection(
  p1: LngLatTuple,
  p2: LngLatTuple,
  p3: LngLatTuple,
  p4: LngLatTuple
): LngLatTuple | null {
  const denom =
    (p4[1] - p3[1]) * (p2[0] - p1[0]) - (p4[0] - p3[0]) * (p2[1] - p1[1])
  if (Math.abs(denom) < 1e-12) return null

  const ua =
    ((p4[0] - p3[0]) * (p1[1] - p3[1]) - (p4[1] - p3[1]) * (p1[0] - p3[0])) /
    denom
  const ub =
    ((p2[0] - p1[0]) * (p1[1] - p3[1]) - (p2[1] - p1[1]) * (p1[0] - p3[0])) /
    denom

  const EPS = 1e-9
  if (ua >= -EPS && ua <= 1 + EPS && ub >= -EPS && ub <= 1 + EPS) {
    const clampedUa = Math.max(0, Math.min(1, ua))
    return [
      p1[0] + clampedUa * (p2[0] - p1[0]),
      p1[1] + clampedUa * (p2[1] - p1[1]),
    ]
  }
  return null
}

function pushUniqueIntersection(results: LngLatTuple[], pt: LngLatTuple): void {
  const rounded: LngLatTuple = [
    parseFloat(pt[0].toFixed(6)),
    parseFloat(pt[1].toFixed(6)),
  ]
  if (
    !results.some(
      (existing) =>
        Math.hypot(existing[0] - rounded[0], existing[1] - rounded[1]) < 1e-5
    )
  ) {
    results.push(rounded)
  }
}

/**
 * Find all intersection points between two polylines.
 */
export function findLineIntersections(
  line1: LngLatTuple[],
  line2: LngLatTuple[]
): LngLatTuple[] {
  if (!line1 || !line2 || line1.length < 2 || line2.length < 2) return []
  const results: LngLatTuple[] = []

  for (let i = 0; i < line1.length - 1; i++) {
    for (let j = 0; j < line2.length - 1; j++) {
      const pt = getLineIntersection(
        line1[i],
        line1[i + 1],
        line2[j],
        line2[j + 1]
      )
      if (pt) pushUniqueIntersection(results, pt)
    }
  }
  return results
}

/**
 * Find all self-intersection points within a single polyline.
 */
export function findPolylineSelfIntersections(
  line: LngLatTuple[]
): LngLatTuple[] {
  if (!line || line.length < 4) return []
  const results: LngLatTuple[] = []

  for (let i = 0; i < line.length - 1; i++) {
    for (let j = i + 2; j < line.length - 1; j++) {
      if (i === 0 && j === line.length - 2) continue
      const pt = getLineIntersection(line[i], line[i + 1], line[j], line[j + 1])
      if (pt) pushUniqueIntersection(results, pt)
    }
  }
  return results
}
