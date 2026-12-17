import { useEffect } from 'react'
import { useMapInstance } from '../../core/MapInstanceContext'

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
        // Ignore version differences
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
