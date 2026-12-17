import type { Map as MapLibreMap } from 'maplibre-gl'
import { WindVelocityGrid, type WindSample } from './windVelocityGrid'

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
  Object.assign(wrapper.style, {
    position: 'absolute',
    top: '0',
    left: '0',
    pointerEvents: 'none',
    overflow: 'hidden',
    opacity: String(userOpacity),
    transition: 'opacity 0.18s ease',
  })

  const trailCanvas = document.createElement('canvas')
  Object.assign(trailCanvas.style, {
    position: 'absolute',
    top: '0',
    left: '0',
    pointerEvents: 'none',
  })

  wrapper.appendChild(trailCanvas)
  canvasContainer.appendChild(wrapper)

  const trailCtx = trailCanvas.getContext('2d')
  const velocityGrid = new WindVelocityGrid()

  let width = 0
  let height = 0
  let dpr = 1
  let isMoving = false
  let isDestroyed = false
  let rafId = 0
  let lastFrameMs = 0
  let sourceSyncTimer = 0
  let resumeTimer = 0
  let particles: WindParticle[] = []

  const spawnParticle = (p: WindParticle, randomAge: boolean) => {
    p.x = Math.random() * width
    p.y = Math.random() * height
    p.maxAge = 44 + Math.floor(Math.random() * 52)
    p.age = randomAge ? Math.floor(Math.random() * p.maxAge) : 0
  }

  const initParticles = () => {
    const targetCount = Math.max(140, Math.min(300, Math.round((width * height) / 4500)))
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

  const syncFromServer = (clearTrails = false) => {
    if (isDestroyed) return
    velocityGrid.rebuildFromServer(map, sourceId, sourceLayer, width, height)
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

    width = nextW
    height = nextH
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)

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

  const sampleScratch: WindSample = { vx: 0, vy: 0, speedKt: 0, valid: false }

  const tick = (nowMs: number) => {
    if (isDestroyed) return
    rafId = window.requestAnimationFrame(tick)

    if (
      document.hidden ||
      isMoving ||
      !velocityGrid.hasData ||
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

      velocityGrid.sample(p.x, p.y, width, height, sampleScratch)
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
    if (!isMoving && !velocityGrid.hasData) {
      syncFromServer(false)
    }
  }

  const handleResize = () => resize()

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
