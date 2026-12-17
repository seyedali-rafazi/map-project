import type { FeatureCollection } from 'geojson'
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'

export type LngLatTuple = [number, number]

/**
 * Single canonical guard checking whether a MapLibre map instance has a loaded style with layers.
 */
export function isMapStyleReady(map: MapLibreMap | null | undefined): boolean {
  if (!map) return false
  try {
    const style = map.getStyle()
    return Boolean(style && style.layers)
  } catch {
    return false
  }
}

export interface GeoJsonSourceOptions {
  cluster?: boolean
  clusterMaxZoom?: number
  clusterRadius?: number
}

/**
 * Upserts a GeoJSON source on a MapLibre map instance.
 */
export function setGeoJsonSource(
  map: MapLibreMap,
  sourceId: string,
  data: FeatureCollection,
  options?: GeoJsonSourceOptions
): void {
  const existing = map.getSource(sourceId) as GeoJSONSource | undefined
  if (existing && typeof existing.setData === 'function') {
    existing.setData(data)
  } else if (!existing) {
    map.addSource(sourceId, {
      type: 'geojson',
      data,
      ...(options?.cluster
        ? {
            cluster: true,
            clusterMaxZoom: options.clusterMaxZoom ?? 6,
            clusterRadius: options.clusterRadius ?? 46,
          }
        : {}),
    })
  }
}

/**
 * Moves `layerId` below `beforeId` when both exist and `layerId` is currently above `beforeId`.
 */
export function ensureLayerBefore(
  map: MapLibreMap,
  layerId: string,
  beforeId?: string
): void {
  if (
    !beforeId ||
    !isMapStyleReady(map) ||
    !map.getLayer(layerId) ||
    !map.getLayer(beforeId)
  ) {
    return
  }
  try {
    const layersList = map.getStyle()?.layers ?? []
    const layerIdx = layersList.findIndex((l) => l.id === layerId)
    const beforeIdx = layersList.findIndex((l) => l.id === beforeId)
    if (layerIdx !== -1 && beforeIdx !== -1 && layerIdx > beforeIdx) {
      map.moveLayer(layerId, beforeId)
    }
  } catch {
    // Ignore ordering errors during style transitions
  }
}

/**
 * Computes an ideal globe zoom level based on viewport container dimensions.
 */
export function getIdealGlobeZoom(container: HTMLDivElement | null): number {
  if (!container) return 1.85
  const rect = container.getBoundingClientRect()
  const minDim = Math.min(rect.width || 900, rect.height || 700)
  const targetDiameterPx = minDim * 0.72
  const zoom = Math.log2((targetDiameterPx * Math.PI) / 512)
  return Number(Math.max(1.2, Math.min(2.35, zoom)).toFixed(2))
}

export function roundCoord(lng: number, lat: number): LngLatTuple {
  return [parseFloat(lng.toFixed(5)), parseFloat(lat.toFixed(5))]
}

export function buildRectRing(
  p1: LngLatTuple,
  p2: LngLatTuple
): LngLatTuple[] {
  const [lng1, lat1] = p1
  const [lng2, lat2] = p2
  return [
    [lng1, lat1],
    [lng2, lat1],
    [lng2, lat2],
    [lng1, lat2],
    [lng1, lat1],
  ]
}
