import type { Feature, FeatureCollection, LineString, Point } from 'geojson'
import type { Map as MapLibreMap } from 'maplibre-gl'
import type { ThemeId } from '../core/mapTypes'
import {
  ensureLayerBefore,
  isMapStyleReady,
  setGeoJsonSource,
} from '../core/mapUtils'
import { getFirstForegroundLayerId } from './brightnessLayer'

export const GRATICULE_PREFIX = 'mlt-graticule-'
const GRATICULE_LINES_SOURCE = `${GRATICULE_PREFIX}lines-source`
const GRATICULE_LABELS_SOURCE = `${GRATICULE_PREFIX}labels-source`
export const GRATICULE_LINES_LAYER = `${GRATICULE_PREFIX}lines`
const GRATICULE_LABELS_LAYER = `${GRATICULE_PREFIX}labels`

function pickGridStep(zoom: number): number {
  if (zoom < 2.2) return 30
  if (zoom < 4.2) return 15
  if (zoom < 6.2) return 5
  if (zoom < 8.2) return 2
  if (zoom < 10.2) return 1
  if (zoom < 12.2) return 0.5
  if (zoom < 14.2) return 0.1
  return 0.05
}

function formatGridDegree(value: number, isLat: boolean): string {
  const rounded = Math.round(value * 1000) / 1000
  if (rounded === 0) return '0°'
  const abs = Math.abs(rounded)
  const dir = isLat ? (rounded > 0 ? 'N' : 'S') : rounded > 0 ? 'E' : 'W'
  const deg = Math.floor(abs)
  const minFloat = (abs - deg) * 60
  if (minFloat < 0.01) {
    return `${deg}°${dir}`
  }
  const mins = Math.round(minFloat)
  return `${deg}°${String(mins).padStart(2, '0')}'${dir}`
}

function buildGraticuleGeoJson(map: MapLibreMap): {
  lines: FeatureCollection<LineString>
  labels: FeatureCollection<Point>
} {
  const zoom = map.getZoom()
  const step = pickGridStep(zoom)

  let minLon = -180
  let maxLon = 180
  let minLat = -80
  let maxLat = 80

  if (zoom >= 3.2) {
    try {
      const bounds = map.getBounds()
      const w = bounds.getWest()
      const e = bounds.getEast()
      const s = bounds.getSouth()
      const n = bounds.getNorth()
      if (e - w > 0 && e - w < 300) {
        minLon = Math.max(-180, Math.floor((w - step) / step) * step)
        maxLon = Math.min(180, Math.ceil((e + step) / step) * step)
      }
      minLat = Math.max(-85, Math.floor((s - step) / step) * step)
      maxLat = Math.min(85, Math.ceil((n + step) / step) * step)
    } catch {
      // Use full world bounds
    }
  }

  const lineFeatures: Feature<LineString>[] = []
  const labelFeatures: Feature<Point>[] = []

  // Meridians (vertical longitude lines)
  const startLon = Math.ceil(minLon / step) * step
  const latSegmentStep = Math.max(step / 2, Math.min(5, (maxLat - minLat) / 24))

  for (let lon = startLon; lon <= maxLon + 1e-6; lon += step) {
    const cleanLon = Math.round(lon * 1000) / 1000
    if (cleanLon < -180 || cleanLon > 180) continue
    const coords: [number, number][] = []
    for (let lat = minLat; lat <= maxLat; lat += latSegmentStep) {
      coords.push([cleanLon, Math.min(maxLat, lat)])
    }
    if (coords[coords.length - 1]?.[1] !== maxLat) {
      coords.push([cleanLon, maxLat])
    }
    lineFeatures.push({
      type: 'Feature',
      properties: { kind: 'meridian', major: cleanLon % (step * 2) === 0 },
      geometry: { type: 'LineString', coordinates: coords },
    })

    // Place meridian label slightly inside top & center of viewport
    const labelLat = Math.max(
      minLat + (maxLat - minLat) * 0.14,
      Math.min(maxLat - (maxLat - minLat) * 0.14, map.getCenter().lat)
    )
    if (cleanLon !== -180) {
      labelFeatures.push({
        type: 'Feature',
        properties: { label: formatGridDegree(cleanLon, false), kind: 'meridian' },
        geometry: { type: 'Point', coordinates: [cleanLon, labelLat] },
      })
    }
  }

  // Parallels (horizontal latitude lines)
  const startLat = Math.ceil(minLat / step) * step
  const lonSegmentStep = Math.max(step / 2, Math.min(6, (maxLon - minLon) / 36))

  for (let lat = startLat; lat <= maxLat + 1e-6; lat += step) {
    const cleanLat = Math.round(lat * 1000) / 1000
    if (cleanLat < -85 || cleanLat > 85) continue
    const coords: [number, number][] = []
    for (let lon = minLon; lon <= maxLon; lon += lonSegmentStep) {
      coords.push([Math.min(maxLon, lon), cleanLat])
    }
    if (coords[coords.length - 1]?.[0] !== maxLon) {
      coords.push([maxLon, cleanLat])
    }
    lineFeatures.push({
      type: 'Feature',
      properties: { kind: 'parallel', major: cleanLat % (step * 2) === 0 },
      geometry: { type: 'LineString', coordinates: coords },
    })

    const labelLon = Math.max(
      minLon + (maxLon - minLon) * 0.12,
      Math.min(maxLon - (maxLon - minLon) * 0.12, map.getCenter().lng)
    )
    labelFeatures.push({
      type: 'Feature',
      properties: { label: formatGridDegree(cleanLat, true), kind: 'parallel' },
      geometry: { type: 'Point', coordinates: [labelLon, cleanLat] },
    })
  }

  return {
    lines: { type: 'FeatureCollection', features: lineFeatures },
    labels: { type: 'FeatureCollection', features: labelFeatures },
  }
}

function getGraticulePalette(theme: ThemeId) {
  if (theme === 'blueprint') {
    return {
      lineColor: 'rgba(0, 242, 254, 0.36)',
      textColor: '#67e8f9',
      haloColor: 'rgba(4, 16, 30, 0.9)',
    }
  }
  if (theme === 'dark') {
    return {
      lineColor: 'rgba(148, 163, 184, 0.28)',
      textColor: '#cbd5e1',
      haloColor: 'rgba(8, 12, 20, 0.88)',
    }
  }
  return {
    lineColor: 'rgba(30, 58, 138, 0.28)',
    textColor: '#1e3a8a',
    haloColor: 'rgba(255, 255, 255, 0.9)',
  }
}

export function removeGraticuleFromMap(map: MapLibreMap): void {
  if (!isMapStyleReady(map)) return
  try {
    if (map.getLayer(GRATICULE_LABELS_LAYER)) {
      map.removeLayer(GRATICULE_LABELS_LAYER)
    }
    if (map.getLayer(GRATICULE_LINES_LAYER)) {
      map.removeLayer(GRATICULE_LINES_LAYER)
    }
    if (map.getSource(GRATICULE_LABELS_SOURCE)) {
      map.removeSource(GRATICULE_LABELS_SOURCE)
    }
    if (map.getSource(GRATICULE_LINES_SOURCE)) {
      map.removeSource(GRATICULE_LINES_SOURCE)
    }
  } catch {
    // Ignore cleanup errors during style transitions
  }
}

export function syncGraticuleOnMap(
  map: MapLibreMap,
  enabled: boolean,
  theme: ThemeId
): void {
  if (!isMapStyleReady(map)) return
  if (!enabled) {
    removeGraticuleFromMap(map)
    return
  }

  try {
    const { lines, labels } = buildGraticuleGeoJson(map)
    const palette = getGraticulePalette(theme)
    const beforeId = getFirstForegroundLayerId(map, true)

    setGeoJsonSource(map, GRATICULE_LINES_SOURCE, lines)
    setGeoJsonSource(map, GRATICULE_LABELS_SOURCE, labels)

    if (!map.getLayer(GRATICULE_LINES_LAYER)) {
      map.addLayer(
        {
          id: GRATICULE_LINES_LAYER,
          type: 'line',
          source: GRATICULE_LINES_SOURCE,
          paint: {
            'line-color': palette.lineColor,
            'line-width': ['case', ['boolean', ['get', 'major'], false], 1.0, 0.65],
            'line-dasharray': [3, 3],
          },
        },
        beforeId
      )
    } else {
      map.setPaintProperty(GRATICULE_LINES_LAYER, 'line-color', palette.lineColor)
      ensureLayerBefore(map, GRATICULE_LINES_LAYER, beforeId)
    }

    if (!map.getLayer(GRATICULE_LABELS_LAYER)) {
      map.addLayer(
        {
          id: GRATICULE_LABELS_LAYER,
          type: 'symbol',
          source: GRATICULE_LABELS_SOURCE,
          layout: {
            'text-field': ['get', 'label'],
            'text-font': ['Arial Regular'],
            'text-size': 10,
            'text-padding': 18,
            'text-allow-overlap': false,
          },
          paint: {
            'text-color': palette.textColor,
            'text-halo-color': palette.haloColor,
            'text-halo-width': 1.5,
          },
        },
        beforeId
      )
    } else {
      map.setPaintProperty(GRATICULE_LABELS_LAYER, 'text-color', palette.textColor)
      map.setPaintProperty(
        GRATICULE_LABELS_LAYER,
        'text-halo-color',
        palette.haloColor
      )
      ensureLayerBefore(map, GRATICULE_LABELS_LAYER, beforeId)
    }
  } catch (err) {
    console.warn('Failed to sync graticule layer:', err)
  }
}
