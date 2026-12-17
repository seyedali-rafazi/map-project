import { useEffect, useRef } from 'react'
import { useMapInstance } from '../../core/MapInstanceContext'

/**
 * Automatically debounces resize calls to MapLibre when window or container size changes.
 */
export function MapResizeHandler() {
  const map = useMapInstance()
  const debounceRef = useRef<number | null>(null)

  useEffect(() => {
    if (!map) return

    const scheduleResize = () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current)
      }
      debounceRef.current = window.setTimeout(() => {
        try {
          if (map.getContainer()) {
            map.resize()
          }
        } catch {
          // Ignore if map was removed
        }
        debounceRef.current = null
      }, 100)
    }

    window.addEventListener('resize', scheduleResize)

    let resizeObserver: ResizeObserver | null = null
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
