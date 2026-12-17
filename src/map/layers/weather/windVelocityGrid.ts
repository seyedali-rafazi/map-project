import type { GeoJSONFeature, Map as MapLibreMap } from 'maplibre-gl'

export interface WindSample {
  vx: number
  vy: number
  speedKt: number
  valid: boolean
}

interface ProjectedWindPoint {
  x: number
  y: number
  vx: number
  vy: number
  speedKt: number
}

const GRID_COLS = 36
const GRID_ROWS = 24

function readServerWindPoints(
  map: MapLibreMap,
  sourceId: string,
  sourceLayer: string,
  width: number,
  height: number
): ProjectedWindPoint[] {
  if (!map.getSource(sourceId)) return []

  let features: GeoJSONFeature[] = []
  try {
    features = map.querySourceFeatures(sourceId, { sourceLayer })
  } catch {
    return []
  }

  if (!features || features.length === 0) return []

  const bearingRad = (map.getBearing() * Math.PI) / 180
  const cosB = Math.cos(bearingRad)
  const sinB = Math.sin(bearingRad)
  const margin = Math.max(180, Math.min(width, height) * 0.35)

  const seen = new Set<string>()
  const points: ProjectedWindPoint[] = []

  for (let i = 0; i < features.length; i++) {
    const f = features[i]
    if (f.geometry?.type !== 'Point') continue
    const coords = f.geometry.coordinates
    if (!Array.isArray(coords) || coords.length < 2) continue

    const lon = Number(coords[0])
    const lat = Number(coords[1])
    const props = f.properties ?? {}
    const u = Number(props.u_kt)
    const v = Number(props.v_kt)
    if (
      !Number.isFinite(lon) ||
      !Number.isFinite(lat) ||
      !Number.isFinite(u) ||
      !Number.isFinite(v)
    ) {
      continue
    }

    const key = `${Math.round(lon * 10)},${Math.round(lat * 10)}`
    if (seen.has(key)) continue
    seen.add(key)

    const projected = map.project([lon, lat])
    if (
      projected.x < -margin ||
      projected.x > width + margin ||
      projected.y < -margin ||
      projected.y > height + margin
    ) {
      continue
    }

    const vx = u * cosB - v * sinB
    const vy = -u * sinB - v * cosB
    const speedKt = Number.isFinite(Number(props.speed_kt))
      ? Number(props.speed_kt)
      : Math.hypot(u, v)

    points.push({ x: projected.x, y: projected.y, vx, vy, speedKt })
  }

  return points
}

/**
 * Spatial-hashed Gaussian-interpolated screen-space velocity grid built from Martin wind vector tiles.
 */
export class WindVelocityGrid {
  private readonly gridVx = new Float32Array(GRID_COLS * GRID_ROWS)
  private readonly gridVy = new Float32Array(GRID_COLS * GRID_ROWS)
  private readonly gridSpeed = new Float32Array(GRID_COLS * GRID_ROWS)
  private readonly gridValid = new Uint8Array(GRID_COLS * GRID_ROWS)
  public hasData = false

  rebuildFromServer(
    map: MapLibreMap,
    sourceId: string,
    sourceLayer: string,
    width: number,
    height: number
  ): void {
    this.gridValid.fill(0)
    this.gridVx.fill(0)
    this.gridVy.fill(0)
    this.gridSpeed.fill(0)

    if (width <= 0 || height <= 0) {
      this.hasData = false
      return
    }

    const points = readServerWindPoints(map, sourceId, sourceLayer, width, height)
    if (points.length === 0) {
      this.hasData = false
      return
    }

    const estSpacing = Math.sqrt((width * height) / Math.max(1, points.length))
    const searchRadius = Math.max(90, Math.min(480, estSpacing * 2.4))
    const searchRadiusSq = searchRadius * searchRadius
    const invTwoSigmaSq = 1 / (2 * Math.pow(searchRadius * 0.45, 2))

    const cellSize = Math.max(60, searchRadius * 0.5)
    const buckets = new Map<number, ProjectedWindPoint[]>()
    const bucketKey = (bx: number, by: number) => ((bx + 512) << 12) | (by + 512)

    for (let i = 0; i < points.length; i++) {
      const pt = points[i]
      const k = bucketKey(
        Math.floor(pt.x / cellSize),
        Math.floor(pt.y / cellSize)
      )
      let arr = buckets.get(k)
      if (!arr) {
        arr = []
        buckets.set(k, arr)
      }
      arr.push(pt)
    }

    const cellSpan = Math.ceil(searchRadius / cellSize)
    let validCount = 0

    for (let r = 0; r < GRID_ROWS; r++) {
      const sy = (r / (GRID_ROWS - 1)) * height
      const byCenter = Math.floor(sy / cellSize)
      const rowOffset = r * GRID_COLS

      for (let c = 0; c < GRID_COLS; c++) {
        const sx = (c / (GRID_COLS - 1)) * width
        const bxCenter = Math.floor(sx / cellSize)

        let sumW = 0
        let sumVx = 0
        let sumVy = 0
        let sumSpd = 0

        for (let dy = -cellSpan; dy <= cellSpan; dy++) {
          for (let dx = -cellSpan; dx <= cellSpan; dx++) {
            const list = buckets.get(bucketKey(bxCenter + dx, byCenter + dy))
            if (!list) continue
            for (let i = 0; i < list.length; i++) {
              const pt = list[i]
              const ddx = sx - pt.x
              const ddy = sy - pt.y
              const distSq = ddx * ddx + ddy * ddy
              if (distSq > searchRadiusSq) continue
              const w = Math.exp(-distSq * invTwoSigmaSq)
              sumW += w
              sumVx += pt.vx * w
              sumVy += pt.vy * w
              sumSpd += pt.speedKt * w
            }
          }
        }

        const idx = rowOffset + c
        if (sumW > 1e-6) {
          this.gridVx[idx] = sumVx / sumW
          this.gridVy[idx] = sumVy / sumW
          this.gridSpeed[idx] = sumSpd / sumW
          this.gridValid[idx] = 1
          validCount++
        }
      }
    }

    this.hasData = validCount > 0
  }

  sample(x: number, y: number, width: number, height: number, out: WindSample): void {
    const gx = Math.max(0, Math.min(GRID_COLS - 1.001, (x / width) * (GRID_COLS - 1)))
    const gy = Math.max(0, Math.min(GRID_ROWS - 1.001, (y / height) * (GRID_ROWS - 1)))
    const c0 = Math.floor(gx)
    const r0 = Math.floor(gy)
    const fx = gx - c0
    const fy = gy - r0

    const idx00 = r0 * GRID_COLS + c0
    const idx10 = idx00 + 1
    const idx01 = (r0 + 1) * GRID_COLS + c0
    const idx11 = idx01 + 1

    if (
      !this.gridValid[idx00] ||
      !this.gridValid[idx10] ||
      !this.gridValid[idx01] ||
      !this.gridValid[idx11]
    ) {
      out.valid = false
      return
    }

    const vx0 = this.gridVx[idx00] + (this.gridVx[idx10] - this.gridVx[idx00]) * fx
    const vx1 = this.gridVx[idx01] + (this.gridVx[idx11] - this.gridVx[idx01]) * fx
    const vy0 = this.gridVy[idx00] + (this.gridVy[idx10] - this.gridVy[idx00]) * fx
    const vy1 = this.gridVy[idx01] + (this.gridVy[idx11] - this.gridVy[idx01]) * fx
    const sp0 = this.gridSpeed[idx00] + (this.gridSpeed[idx10] - this.gridSpeed[idx00]) * fx
    const sp1 = this.gridSpeed[idx01] + (this.gridSpeed[idx11] - this.gridSpeed[idx01]) * fx

    out.vx = vx0 + (vx1 - vx0) * fy
    out.vy = vy0 + (vy1 - vy0) * fy
    out.speedKt = sp0 + (sp1 - sp0) * fy
    out.valid = true
  }
}
