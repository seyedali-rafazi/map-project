import { memo } from 'react'

interface StarDef {
  x: number
  y: number
  r: number
  opacity: number
  fill: string
}

/**
 * Deterministic seeded PRNG (Mulberry32) so the starfield renders identically
 * on every mount with zero runtime allocations or external network assets.
 */
function createStars(count: number): StarDef[] {
  let seed = 0x5f3759df
  const nextRand = () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  const palette = ['#ffffff', '#e6f1ff', '#cfe6ff', '#f8fafc', '#dbeafe']
  const stars: StarDef[] = []

  for (let i = 0; i < count; i++) {
    const tier = nextRand()
    const r =
      tier > 0.94
        ? 1.45 + nextRand() * 0.65
        : tier > 0.68
          ? 0.9 + nextRand() * 0.45
          : 0.45 + nextRand() * 0.4
    const opacity =
      tier > 0.94
        ? 0.78 + nextRand() * 0.22
        : tier > 0.68
          ? 0.45 + nextRand() * 0.35
          : 0.18 + nextRand() * 0.3

    stars.push({
      x: Number((nextRand() * 1920).toFixed(1)),
      y: Number((nextRand() * 1080).toFixed(1)),
      r: Number(r.toFixed(2)),
      opacity: Number(opacity.toFixed(2)),
      fill: palette[Math.floor(nextRand() * palette.length)],
    })
  }

  return stars
}

const STARS = createStars(320)

export interface GlobeStarfieldProps {
  visible: boolean
}

const GlobeStarfield = memo(function GlobeStarfield({
  visible,
}: GlobeStarfieldProps) {
  return (
    <div
      className={`globe-starfield ${visible ? 'is-visible' : ''}`}
      aria-hidden="true"
    >
      <svg
        className="globe-starfield-svg"
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
      >
        {STARS.map((star, idx) => (
          <circle
            key={idx}
            cx={star.x}
            cy={star.y}
            r={star.r}
            fill={star.fill}
            fillOpacity={star.opacity}
          />
        ))}
      </svg>
    </div>
  )
})

export default GlobeStarfield
