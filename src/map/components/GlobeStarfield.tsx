import { memo } from 'react'
import { cn } from '@/shared/lib/utils'

interface StarDef {
  x: number
  y: number
  r: number
  opacity: number
  fill: string
}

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

export const GlobeStarfield = memo(function GlobeStarfield({
  visible,
}: GlobeStarfieldProps) {
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(28,76,138,0.22)_0%,rgba(6,16,33,0.55)_56%,rgba(2,6,13,0.92)_100%)] transition-opacity duration-400',
        visible ? 'opacity-100' : 'opacity-0'
      )}
      aria-hidden="true"
    >
      <svg
        className="block h-full w-full"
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
