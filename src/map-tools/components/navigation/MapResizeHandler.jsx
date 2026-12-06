import { useEffect, useRef } from 'react'
import { useMapInstance } from '../../context/MapInstanceContext'

/**
 * Automatically debounces resize calls to MapLibre when window or container size changes.
 */
export function MapResizeHandler() {
  const map = useMapInstance()
  const debounceRef = useRef(null)

  useEffect(() => {
    if (!map) return

    const scheduleResize = () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current)
      }
      debounceRef.current = window.setTimeout(() => {
        try {
          if (!map._removed && map.getContainer()) {
            map.resize()
          }
        } catch {
          // ignore
        }
        debounceRef.current = null
      }, 100)
    }

    window.addEventListener('resize', scheduleResize)

    let resizeObserver = null
    if (typeof ResizeObserver !== 'undefined' && map.getContainer()) {
      resizeObserver = new ResizeObserver(scheduleResize)
      resizeObserver.observe(map.getContainer())
    }

    return () => {
      window.removeEventListener('resize', scheduleResize)
      resizeObserver?.disconnect()
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current)
      }
    }
  }, [map])

  return null
}

export default MapResizeHandler
