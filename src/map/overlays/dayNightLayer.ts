import type { Map as MapLibreMap } from 'maplibre-gl'
import {
  ensureLayerBefore,
  isMapStyleReady,
  setGeoJsonSource,
} from '../core/mapUtils'
import {
  DAY_NIGHT_BANDS,
  createDayNightGeoJSON,
} from '../utils/solarTerminator'
import { getFirstForegroundLayerId } from './brightnessLayer'

export const DAY_NIGHT_PREFIX = 'mlt-day-night-'
const DAY_NIGHT_LINE_SOURCE_ID = `${DAY_NIGHT_PREFIX}line-source`
const DAY_NIGHT_LINE_LAYER_ID = `${DAY_NIGHT_PREFIX}line`

export function removeDayNightLayersFromMap(map: MapLibreMap): void {
  if (!isMapStyleReady(map)) return
  try {
    const styleObj = map.getStyle()
    if (styleObj?.layers) {
      for (const l of styleObj.layers) {
        if (l.id.startsWith(DAY_NIGHT_PREFIX) && map.getLayer(l.id)) {
          map.removeLayer(l.id)
        }
      }
    }
    if (styleObj?.sources) {
      for (const s of Object.keys(styleObj.sources)) {
        if (s.startsWith(DAY_NIGHT_PREFIX) && map.getSource(s)) {
          map.removeSource(s)
        }
      }
    }
  } catch (err) {
    console.warn('Error removing day/night layers:', err)
  }
}

export function syncDayNightLayersOnMap(
  map: MapLibreMap,
  enabled: boolean,
  activeLayerId: string | null
): void {
  if (!isMapStyleReady(map)) return
  if (!enabled) {
    removeDayNightLayersFromMap(map)
    return
  }

  try {
    const dayNightData = createDayNightGeoJSON(new Date())
    const currentLayerId = String(activeLayerId ?? '').toLowerCase()
    const isDarkBasemap =
      currentLayerId.includes('dark') || currentLayerId.includes('blueprint')
    const fillColor = isDarkBasemap ? '#020817' : '#0b2247'
    const lineColor = isDarkBasemap
      ? 'rgba(148, 163, 184, 0.42)'
      : 'rgba(15, 38, 76, 0.34)'
    const beforeId = getFirstForegroundLayerId(map, true)

    for (const band of DAY_NIGHT_BANDS) {
      const sourceId = `${DAY_NIGHT_PREFIX}${band.id}-source`
      const layerId = `${DAY_NIGHT_PREFIX}${band.id}`
      const bandOpacity = isDarkBasemap ? band.darkOpacity : band.lightOpacity
      const bandGeoJson = dayNightData.bands[band.id]

      setGeoJsonSource(map, sourceId, bandGeoJson)

      if (!map.getLayer(layerId)) {
        map.addLayer(
          {
            id: layerId,
            type: 'fill',
            source: sourceId,
            paint: {
              'fill-color': fillColor,
              'fill-opacity': bandOpacity,
              'fill-antialias': true,
            },
          },
          beforeId
        )
      } else {
        map.setPaintProperty(layerId, 'fill-color', fillColor)
        map.setPaintProperty(layerId, 'fill-opacity', bandOpacity)
        ensureLayerBefore(map, layerId, beforeId)
      }
    }

    setGeoJsonSource(map, DAY_NIGHT_LINE_SOURCE_ID, dayNightData.terminatorLine)

    if (!map.getLayer(DAY_NIGHT_LINE_LAYER_ID)) {
      map.addLayer(
        {
          id: DAY_NIGHT_LINE_LAYER_ID,
          type: 'line',
          source: DAY_NIGHT_LINE_SOURCE_ID,
          paint: {
            'line-color': lineColor,
            'line-width': 1.25,
            'line-blur': 0.5,
          },
        },
        beforeId
      )
    } else {
      map.setPaintProperty(DAY_NIGHT_LINE_LAYER_ID, 'line-color', lineColor)
      ensureLayerBefore(map, DAY_NIGHT_LINE_LAYER_ID, beforeId)
    }
  } catch (err) {
    console.warn('Failed to sync day/night layers:', err)
  }
}
