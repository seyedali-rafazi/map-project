import { useEffect } from 'react'
import { useMapInstance } from '../../context/MapInstanceContext'

/**
 * Enforces flat 2D Mercator view on the MapLibre map instance (no pitch/bearing tilt).
 */
export function MapFlatViewEnforcer() {
  const map = useMapInstance()

  useEffect(() => {
    if (!map) return

    const enforceFlatView = () => {
      try {
        map.setProjection?.({ type: 'mercator' })
      } catch {
        // Projection API varies between MapLibre versions
      }

      map.setPitch(0)
      map.setBearing(0)
      map.dragRotate?.disable()
      map.touchPitch?.disable()
    }

    enforceFlatView()
    map.on('style.load', enforceFlatView)

    return () => {
      map.off('style.load', enforceFlatView)
    }
  }, [map])

  return null
}

export default MapFlatViewEnforcer
