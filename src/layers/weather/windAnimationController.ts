import type { GeoJSONFeature, Map as MapLibreMap } from 'maplibre-gl'

export interface OverlayRuntimeController {
  setOpacity: (opacity: number) => void
  destroy: () => void
}

interface WindParticle {
  x: number
  y: number
  age: number
  maxAge: number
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
const MAX_DPR = 1.5

function getTrailStrokeStyle(speedKt: number, alpha: number): string {
  if (speedKt >= 90) return `rgba(255, 224, 255, ${alpha})`
  if (speedKt >= 65) return `rgba(255, 244, 210, ${alpha})`
  if (speedKt >= 35) return `rgba(236, 253, 245, ${alpha})`
  return `rgba(224, 242, 254, ${alpha})`
}

/**
 * Mounts subtle Windy-style flowing wind trails driven strictly by Map Server
 * `weather_winds` vector tile features.
 * Automatically fades out during map pan/zoom so nothing sticks to the screen,
 * while native MapLibre wind-arrow symbols remain anchored to the map below aircraft icons.
 */
export function mountWindAnimation(
  map: MapLibreMap,
  sourceId: string,
  sourceLayer: string,
  initialOpacity = 0.85
): OverlayRuntimeController {
  const mapContainer = map.getContainer()
  const canvasContainer = map.getCanvasContainer()

  let userOpacity = Math.max(0, Math.min(1, initialOpacity))

  const wrapper = document.createElement('div')
  wrapper.className = 'mlt-wind-anim-wrapper'
  wrapper.style.position = 'absolute'
  wrapper.style.top = '0'
  wrapper.style.left = '0'
  wrapper.style.pointerEvents = 'none'
  wrapper.style.overflow = 'hidden'
  wrapper.style.opacity = String(userOpacity)
  wrapper.style.transition = 'opacity 0.18s ease'

  const trailCanvas = document.createElement('canvas')
  trailCanvas.style.position = 'absolute'
  trailCanvas.style.top = '0'
  trailCanvas.style.left = '0'
  trailCanvas.style.pointerEvents = 'none'

  wrapper.appendChild(trailCanvas)
  canvasContainer.appendChild(wrapper)

  const trailCtx = trailCanvas.getContext('2d')

  let width = 0
  let height = 0
  let dpr = 1
  let isMoving = false
  let isDestroyed = false
  let hasServerData = false
  let rafId = 0
  let lastFrameMs = 0
  let sourceSyncTimer = 0
  let resumeTimer = 0

  const gridVx = new Float32Array(GRID_COLS * GRID_ROWS)
  const gridVy = new Float32Array(GRID_COLS * GRID_ROWS)
  const gridSpeed = new Float32Array(GRID_COLS * GRID_ROWS)
  const gridValid = new Uint8Array(GRID_COLS * GRID_ROWS)

  let particles: WindParticle[] = []

  const spawnParticle = (p: WindParticle, randomAge: boolean) => {
    p.x = Math.random() * width
    p.y = Math.random() * height
    p.maxAge = 44 + Math.floor(Math.random() * 52)
    p.age = randomAge ? Math.floor(Math.random() * p.maxAge) : 0
  }

  const initParticles = () => {
    const area = width * height
    const targetCount = Math.max(140, Math.min(300, Math.round(area / 4500)))
    particles = new Array(targetCount)
    for (let i = 0; i < targetCount; i++) {
      const p: WindParticle = { x: 0, y: 0, age: 0, maxAge: 60 }
      spawnParticle(p, true)
      particles[i] = p
    }
  }

  const clearCanvas = () => {
    if (trailCtx) trailCtx.clearRect(0, 0, width, height)
  }

  const readServerWindPoints = (): ProjectedWindPoint[] => {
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

  const rebuildVelocityGridFromServer = () => {
    gridValid.fill(0)
    gridVx.fill(0)
    gridVy.fill(0)
    gridSpeed.fill(0)

    if (width <= 0 || height <= 0) {
      hasServerData = false
      return
    }

    const points = readServerWindPoints()
    if (points.length === 0) {
      hasServerData = false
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
      const bx = Math.floor(pt.x / cellSize)
      const by = Math.floor(pt.y / cellSize)
      const k = bucketKey(bx, by)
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
          gridVx[idx] = sumVx / sumW
          gridVy[idx] = sumVy / sumW
          gridSpeed[idx] = sumSpd / sumW
          gridValid[idx] = 1
          validCount++
        }
      }
    }

    hasServerData = validCount > 0
  }

  const sampleScreenWind = (
    x: number,
    y: number,
    out: { vx: number; vy: number; speedKt: number; valid: boolean }
  ) => {
    const gx = Math.max(0, Math.min(GRID_COLS - 1.001, (x / width) * (GRID_COLS - 1)))
    const gy = Math.max(0, Math.min(GRID_ROWS - 1.001, (y / height) * (GRID_ROWS - 1)))
    const c0 = Math.floor(gx)
    const r0 = Math.floor(gy)
    const c1 = c0 + 1
    const r1 = r0 + 1
    const fx = gx - c0
    const fy = gy - r0

    const idx00 = r0 * GRID_COLS + c0
    const idx10 = r0 * GRID_COLS + c1
    const idx01 = r1 * GRID_COLS + c0
    const idx11 = r1 * GRID_COLS + c1

    if (!gridValid[idx00] || !gridValid[idx10] || !gridValid[idx01] || !gridValid[idx11]) {
      out.valid = false
      return
    }

    const vx0 = gridVx[idx00] + (gridVx[idx10] - gridVx[idx00]) * fx
    const vx1 = gridVx[idx01] + (gridVx[idx11] - gridVx[idx01]) * fx
    const vy0 = gridVy[idx00] + (gridVy[idx10] - gridVy[idx00]) * fx
    const vy1 = gridVy[idx01] + (gridVy[idx11] - gridVy[idx01]) * fx
    const sp0 = gridSpeed[idx00] + (gridSpeed[idx10] - gridSpeed[idx00]) * fx
    const sp1 = gridSpeed[idx01] + (gridSpeed[idx11] - gridSpeed[idx01]) * fx

    out.vx = vx0 + (vx1 - vx0) * fy
    out.vy = vy0 + (vy1 - vy0) * fy
    out.speedKt = sp0 + (sp1 - sp0) * fy
    out.valid = true
  }

  const syncFromServer = (clearTrails = false) => {
    if (isDestroyed) return
    rebuildVelocityGridFromServer()
    if (clearTrails) clearCanvas()
  }

  const scheduleSourceSync = () => {
    if (sourceSyncTimer || isDestroyed || isMoving) return
    sourceSyncTimer = window.setTimeout(() => {
      sourceSyncTimer = 0
      syncFromServer(false)
    }, 80)
  }

  const resize = () => {
    const rect = mapContainer.getBoundingClientRect()
    const nextW = Math.round(rect.width)
    const nextH = Math.round(rect.height)
    if (nextW < 2 || nextH < 2) return
    const nextDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)

    width = nextW
    height = nextH
    dpr = nextDpr

    wrapper.style.width = `${width}px`
    wrapper.style.height = `${height}px`
    trailCanvas.style.width = `${width}px`
    trailCanvas.style.height = `${height}px`

    trailCanvas.width = Math.round(width * dpr)
    trailCanvas.height = Math.round(height * dpr)

    if (trailCtx) trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0)

    initParticles()
    clearCanvas()
    syncFromServer(true)
  }

  const sampleScratch = { vx: 0, vy: 0, speedKt: 0, valid: false }

  const tick = (nowMs: number) => {
    if (isDestroyed) return
    rafId = window.requestAnimationFrame(tick)

    if (
      document.hidden ||
      isMoving ||
      !hasServerData ||
      !trailCtx ||
      width <= 0 ||
      height <= 0
    ) {
      lastFrameMs = nowMs
      return
    }

    const dt = lastFrameMs ? Math.min(40, Math.max(8, nowMs - lastFrameMs)) : 16.67
    lastFrameMs = nowMs
    const dtFactor = dt / 16.67

    trailCtx.save()
    trailCtx.globalCompositeOperation = 'destination-in'
    trailCtx.fillStyle = 'rgba(0, 0, 0, 0.88)'
    trailCtx.fillRect(0, 0, width, height)
    trailCtx.restore()

    const speedStepFactor = 0.042 * dtFactor
    trailCtx.lineCap = 'round'

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i]
      p.age += 1
      if (p.age >= p.maxAge) {
        spawnParticle(p, false)
        continue
      }

      sampleScreenWind(p.x, p.y, sampleScratch)
      if (!sampleScratch.valid || sampleScratch.speedKt < 4) {
        spawnParticle(p, false)
        continue
      }

      const speedKt = sampleScratch.speedKt
      const nextX = p.x + sampleScratch.vx * speedStepFactor
      const nextY = p.y + sampleScratch.vy * speedStepFactor

      if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) {
        spawnParticle(p, false)
        continue
      }

      const lifeRatio = p.age / p.maxAge
      const lifeAlpha =
        lifeRatio < 0.15
          ? lifeRatio / 0.15
          : lifeRatio > 0.78
          ? (1 - lifeRatio) / 0.22
          : 1

      const alpha = Math.min(0.72, (0.28 + speedKt / 160) * lifeAlpha)

      trailCtx.beginPath()
      trailCtx.moveTo(p.x, p.y)
      trailCtx.lineTo(nextX, nextY)
      trailCtx.strokeStyle = getTrailStrokeStyle(speedKt, alpha)
      trailCtx.lineWidth = speedKt >= 75 ? 1.8 : speedKt >= 40 ? 1.45 : 1.1
      trailCtx.stroke()

      p.x = nextX
      p.y = nextY
    }
  }

  // Immediately hide & clear trails while panning/zooming (like Windy.com)
  const handleMoveStart = () => {
    isMoving = true
    if (resumeTimer) {
      window.clearTimeout(resumeTimer)
      resumeTimer = 0
    }
    wrapper.style.opacity = '0'
    clearCanvas()
  }

  const handleMoveEnd = () => {
    if (resumeTimer) window.clearTimeout(resumeTimer)
    resumeTimer = window.setTimeout(() => {
      resumeTimer = 0
      if (isDestroyed) return
      isMoving = false
      syncFromServer(true)
      for (let i = 0; i < particles.length; i++) {
        spawnParticle(particles[i], true)
      }
      wrapper.style.opacity = String(userOpacity)
    }, 90)
  }

  const handleSourceData = (e: { sourceId?: string }) => {
    if (e?.sourceId === sourceId) {
      scheduleSourceSync()
    }
  }

  const handleIdle = () => {
    if (!isMoving && !hasServerData) {
      syncFromServer(false)
    }
  }

  const handleResize = () => {
    resize()
  }

  let resizeObserver: ResizeObserver | null = null
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      if (!isDestroyed) resize()
    })
    resizeObserver.observe(mapContainer)
  }

  map.on('movestart', handleMoveStart)
  map.on('moveend', handleMoveEnd)
  map.on('sourcedata', handleSourceData)
  map.on('idle', handleIdle)
  map.on('resize', handleResize)

  resize()
  rafId = window.requestAnimationFrame(tick)

  return {
    setOpacity(opacity: number) {
      userOpacity = Math.max(0, Math.min(1, opacity))
      if (!isMoving) {
        wrapper.style.opacity = String(userOpacity)
      }
    },
    destroy() {
      isDestroyed = true
      if (rafId) window.cancelAnimationFrame(rafId)
      if (sourceSyncTimer) window.clearTimeout(sourceSyncTimer)
      if (resumeTimer) window.clearTimeout(resumeTimer)
      resizeObserver?.disconnect()
      map.off('movestart', handleMoveStart)
      map.off('moveend', handleMoveEnd)
      map.off('sourcedata', handleSourceData)
      map.off('idle', handleIdle)
      map.off('resize', handleResize)
      wrapper.remove()
    },
  }
}
