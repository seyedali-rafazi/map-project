import { getAircraftVisual } from '../layers/aircraft/getAircraftVisual'
import {
  AIRCRAFT_ATLAS_URL,
  getAircraftIconMapping,
  resolveAircraftIconId,
} from '../layers/aircraft/resolveAircraftIcon'

interface AircraftThumbProps {
  aircraftType: string
  category?: string
  iconSize?: number
}

const mapping = getAircraftIconMapping()

export default function AircraftThumb({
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
      className="ase-thumb-root"
      style={{ background: visual.gradient }}
    >
      <div className="ase-thumb-glow" />
      {frame && (
        <div
          aria-hidden
          className="ase-thumb-sprite-wrap"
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
