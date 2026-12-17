import { useEffect, useRef } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import type { ThemeId } from '../core/mapTypes'
import { isMapStyleReady } from '../core/mapUtils'
import {
  GRATICULE_LINES_LAYER,
  syncGraticuleOnMap,
} from '../overlays/graticuleLayer'

export function useGraticuleLayer(
  map: MapLibreMap | null,
  enabled: boolean,
  theme: ThemeId
): void {
  const enabledRef = useRef(enabled)
  enabledRef.current = enabled

  const themeRef = useRef(theme)
  themeRef.current = theme

  useEffect(() => {
    if (!map) return

    const sync = () => {
      if (!isMapStyleReady(map)) return
      syncGraticuleOnMap(map, enabledRef.current, themeRef.current)
    }

    const handleStyleData = () => {
      if (!isMapStyleReady(map)) return
      if (enabledRef.current && !map.getLayer(GRATICULE_LINES_LAYER)) {
        sync()
      }
    }

    sync()

    map.on('load', sync)
    map.on('style.load', sync)
    map.on('styledata', handleStyleData)
    map.on('moveend', sync)
    map.on('zoomend', sync)

    return () => {
      map.off('load', sync)
      map.off('style.load', sync)
      map.off('styledata', handleStyleData)
      map.off('moveend', sync)
      map.off('zoomend', sync)
    }
  }, [map, enabled, theme])
}
