import type { Map as MapLibreMap } from 'maplibre-gl'
import { ensureLayerBefore, isMapStyleReady } from '../core/mapUtils'

export const BRIGHTNESS_LAYER_ID = 'mlt-brightness-overlay'
export const MIN_BRIGHTNESS = 15
export const MAX_BRIGHTNESS = 100

export function getFirstForegroundLayerId(
  map: MapLibreMap,
  includeBrightness = false
): string | undefined {
  if (!isMapStyleReady(map)) return undefined
  try {
    const styleLayers = map.getStyle()?.layers ?? []
    for (const lyr of styleLayers) {
      if (
        (includeBrightness && lyr.id === BRIGHTNESS_LAYER_ID) ||
        lyr.id.startsWith('deck-maplibre-layer-group') ||
        lyr.id.startsWith('ase-') ||
        lyr.id.startsWith('mlt-draw-')
      ) {
        return lyr.id
      }
    }
  } catch {
    return undefined
  }
  return undefined
}

export function syncBrightnessLayerOnMap(
  map: MapLibreMap,
  brightnessValue: number
): void {
  if (!isMapStyleReady(map)) return
  const clamped = Math.max(
    MIN_BRIGHTNESS,
    Math.min(MAX_BRIGHTNESS, brightnessValue)
  )
  const darkOpacity = Number(((MAX_BRIGHTNESS - clamped) / 100).toFixed(3))
  const beforeId = getFirstForegroundLayerId(map, false)

  try {
    if (darkOpacity <= 0.001) {
      if (map.getLayer(BRIGHTNESS_LAYER_ID)) {
        map.setPaintProperty(BRIGHTNESS_LAYER_ID, 'background-opacity', 0)
        map.setLayoutProperty(BRIGHTNESS_LAYER_ID, 'visibility', 'none')
      }
      return
    }

    if (!map.getLayer(BRIGHTNESS_LAYER_ID)) {
      map.addLayer(
        {
          id: BRIGHTNESS_LAYER_ID,
          type: 'background',
          layout: { visibility: 'visible' },
          paint: {
            'background-color': '#000000',
            'background-opacity': darkOpacity,
          },
        },
        beforeId
      )
    } else {
      map.setLayoutProperty(BRIGHTNESS_LAYER_ID, 'visibility', 'visible')
      map.setPaintProperty(BRIGHTNESS_LAYER_ID, 'background-opacity', darkOpacity)
      ensureLayerBefore(map, BRIGHTNESS_LAYER_ID, beforeId)
    }
  } catch (err) {
    console.warn('Failed to sync map brightness layer:', err)
  }
}
