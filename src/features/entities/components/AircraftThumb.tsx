import { getAircraftVisual } from '@/map/layers/aircraft/getAircraftVisual'
import {
  AIRCRAFT_ATLAS_URL,
  getAircraftIconMapping,
  resolveAircraftIconId,
} from '@/shared/lib/resolveAircraftIcon'

export interface AircraftThumbProps {
  aircraftType: string
  category?: string
  iconSize?: number
}

const mapping = getAircraftIconMapping()

export function AircraftThumb({
  aircraftType,
  category,
  iconSize = 110,
}: AircraftThumbProps) {
  const visual = getAircraftVisual(aircraftType)
  const iconId = resolveAircraftIconId({ aircraftType, category })
  const frame = mapping[iconId] ?? mapping.unknown ?? mapping.Unidentified
  const displaySize = Math.max(48, Math.round(iconSize * 0.72))
  const scale = frame ? displaySize / frame.width : 1

  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ background: visual.gradient }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_22%,rgba(255,255,255,0.22),transparent_55%)]" />
      {frame && (
        <div
          aria-hidden
          className="absolute right-2.5 bottom-2 -rotate-[28deg] overflow-hidden opacity-95 drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]"
          style={{ width: displaySize, height: displaySize }}
        >
          <div
            style={{
              width: frame.width,
              height: frame.height,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              backgroundImage: `url(${AIRCRAFT_ATLAS_URL})`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: `-${frame.x}px -${frame.y}px`,
            }}
          />
        </div>
      )}
    </div>
  )
}
