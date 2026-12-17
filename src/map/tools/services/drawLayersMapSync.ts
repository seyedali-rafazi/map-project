import type { Feature } from 'geojson'
import type { Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl'
import { isMapStyleReady, setGeoJsonSource } from '../../core/mapUtils'
import type { DrawnLayerItem } from '../types/mapTools.types'

const ERASER_INTERACTIVE_LAYERS = [
  'custom-draw-shapes-fill',
  'custom-draw-shapes-outline',
  'custom-draw-lines-layer',
  'custom-markers-layer',
  'custom-markers-base-circle',
  'custom-lines-layer',
  'custom-freedraw-layer',
  'intersection-lines-layer',
  'intersection-points-layer',
] as const

export function ensureUnifiedDrawLayers(map: MapLibreMap): void {
  if (!isMapStyleReady(map)) return

  if (!map.getSource('custom-draw-shapes-source')) {
    map.addSource('custom-draw-shapes-source', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
  }

  if (!map.getLayer('custom-draw-shapes-fill')) {
    map.addLayer({
      id: 'custom-draw-shapes-fill',
      type: 'fill',
      source: 'custom-draw-shapes-source',
      layout: { visibility: 'visible' },
      paint: {
        'fill-color': ['coalesce', ['get', 'fillColor'], '#007aff'],
        'fill-opacity': ['coalesce', ['get', 'fillOpacity'], 0.3],
      },
    })
  }

  if (!map.getLayer('custom-draw-shapes-outline')) {
    map.addLayer({
      id: 'custom-draw-shapes-outline',
      type: 'line',
      source: 'custom-draw-shapes-source',
      layout: {
        visibility: 'visible',
        'line-join': 'round',
        'line-cap': 'round',
      },
      paint: {
        'line-color': ['coalesce', ['get', 'outlineColor'], '#0051a8'],
        'line-width': ['coalesce', ['get', 'lineWidth'], 2.5],
      },
    })
  }

  if (!map.getSource('custom-draw-lines-source')) {
    map.addSource('custom-draw-lines-source', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
  }

  if (!map.getLayer('custom-draw-lines-layer')) {
    map.addLayer({
      id: 'custom-draw-lines-layer',
      type: 'line',
      source: 'custom-draw-lines-source',
      layout: {
        visibility: 'visible',
        'line-join': 'round',
        'line-cap': 'round',
      },
      paint: {
        'line-color': ['coalesce', ['get', 'color'], '#007aff'],
        'line-width': ['coalesce', ['get', 'width'], 3],
        'line-opacity': ['coalesce', ['get', 'opacity'], 1],
      },
    })
  }

  try {
    if (
      map.getLayer('custom-draw-shapes-fill') &&
      map.getLayer('custom-draw-shapes-outline')
    ) {
      map.moveLayer('custom-draw-shapes-outline')
    }
    if (map.getLayer('custom-draw-lines-layer')) {
      map.moveLayer('custom-draw-lines-layer')
    }
  } catch {
    // Ignore transient style errors
  }
}

export function syncDrawnFeaturesOnMap(
  map: MapLibreMap,
  layers: DrawnLayerItem[],
  isToolVisible: (tool: string) => boolean
): void {
  if (!isMapStyleReady(map)) return
  ensureUnifiedDrawLayers(map)

  const shapeFeatures: Feature[] = []
  const lineFeatures: Feature[] = []

  layers.forEach((item) => {
    if (!isToolVisible(item.tool) || item.visible === false || !item.feature) {
      return
    }

    const props = item.properties ?? {}
    const fillColor = (props.fillColor as string) || '#007aff'
    const fillOpacity =
      typeof props.fillOpacity === 'number' && !Number.isNaN(props.fillOpacity)
        ? props.fillOpacity
        : 0.3
    const outlineColor =
      (props.outlineColor as string) || (props.lineColor as string) || '#0051a8'
    const lineWidth =
      typeof props.lineWidth === 'number' && !Number.isNaN(props.lineWidth)
        ? props.lineWidth
        : 2.5

    const lineColor =
      (props.color as string) || (props.lineColor as string) || '#007aff'
    const lineWidthVal =
      typeof props.width === 'number' && !Number.isNaN(props.width)
        ? props.width
        : lineWidth
    const lineOpacity =
      typeof props.opacity === 'number' && !Number.isNaN(props.opacity)
        ? props.opacity
        : 1

    const feature: Feature = {
      ...item.feature,
      properties: {
        ...(item.feature.properties || {}),
        ...props,
        id: item.id,
        name: item.name,
        tool: item.tool,
        fillColor,
        fillOpacity,
        outlineColor,
        lineWidth,
        color: lineColor,
        width: lineWidthVal,
        opacity: lineOpacity,
      },
    }

    if (
      item.tool === 'rectangle' ||
      item.tool === 'circle' ||
      item.tool === 'polygon'
    ) {
      shapeFeatures.push(feature)
    } else if (
      item.tool === 'line' ||
      item.tool === 'freedraw' ||
      item.tool === 'intersection'
    ) {
      lineFeatures.push(feature)
    }
  })

  setGeoJsonSource(map, 'custom-draw-shapes-source', {
    type: 'FeatureCollection',
    features: shapeFeatures,
  })
  setGeoJsonSource(map, 'custom-draw-lines-source', {
    type: 'FeatureCollection',
    features: lineFeatures,
  })

  try {
    map.triggerRepaint()
  } catch {
    // Ignore
  }
}

export function queryDrawnLayerIdAtPoint(
  map: MapLibreMap,
  point: MapMouseEvent['point']
): string | null {
  const interactiveLayers = ERASER_INTERACTIVE_LAYERS.filter((layerId) =>
    Boolean(map.getLayer(layerId))
  )
  if (interactiveLayers.length === 0) return null

  const features = map.queryRenderedFeatures(point, {
    layers: interactiveLayers,
  })
  if (!features || features.length === 0) return null

  const clickedId = features[0].properties?.id
  return typeof clickedId === 'string' ? clickedId : null
}

export function zoomMapToDrawnLayer(
  map: MapLibreMap,
  targetLayer: DrawnLayerItem
): void {
  try {
    const coords = targetLayer.coordinates
    const geom = targetLayer.feature?.geometry

    if (targetLayer.tool === 'marker' && Array.isArray(coords) && coords.length >= 2) {
      map.flyTo({
        center: [Number(coords[0]), Number(coords[1])],
        zoom: Math.max(map.getZoom(), 12),
        essential: true,
      })
      return
    }

    let minLng = Infinity
    let maxLng = -Infinity
    let minLat = Infinity
    let maxLat = -Infinity

    const processCoord = (pt: unknown) => {
      if (!Array.isArray(pt) || pt.length < 2) return
      const lng = Number(pt[0])
      const lat = Number(pt[1])
      if (lng < minLng) minLng = lng
      if (lng > maxLng) maxLng = lng
      if (lat < minLat) minLat = lat
      if (lat > maxLat) maxLat = lat
    }

    if (geom?.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
      geom.coordinates[0].forEach(processCoord)
    } else if (geom?.type === 'LineString' && Array.isArray(geom.coordinates)) {
      geom.coordinates.forEach(processCoord)
    } else if (Array.isArray(coords)) {
      coords.forEach(processCoord)
    }

    if (
      Number.isFinite(minLng) &&
      Number.isFinite(maxLng) &&
      Number.isFinite(minLat) &&
      Number.isFinite(maxLat)
    ) {
      map.fitBounds(
        [
          [minLng, minLat],
          [maxLng, maxLat],
        ],
        { padding: 80, maxZoom: 16, duration: 900 }
      )
    } else if (
      targetLayer.tool === 'circle' &&
      Array.isArray(coords) &&
      coords.length >= 2
    ) {
      map.flyTo({
        center: [Number(coords[0]), Number(coords[1])],
        zoom: Math.max(map.getZoom(), 12),
        essential: true,
      })
    }
  } catch (err) {
    console.error('Failed to zoom to layer:', err)
  }
}
