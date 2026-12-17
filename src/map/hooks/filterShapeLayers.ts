import type { Feature, FeatureCollection } from 'geojson'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { isMapStyleReady, setGeoJsonSource, type LngLatTuple } from '../core/mapUtils'

const DRAFT_SOURCE_ID = 'ase-filter-draft-source'
const DRAFT_FILL_ID = 'ase-filter-draft-fill'
const DRAFT_OUTLINE_ID = 'ase-filter-draft-outline'
const DRAFT_POINTS_SOURCE_ID = 'ase-filter-draft-points-source'
const DRAFT_POINTS_LAYER_ID = 'ase-filter-draft-points-layer'

const SHAPE_SOURCE_ID = 'ase-query-spatial-source'
const SHAPE_FILL_ID = 'ase-query-spatial-fill'
const SHAPE_OUTLINE_ID = 'ase-query-spatial-outline'

export interface FilterCommittedShape {
  id: string
  geometry: {
    type: 'Polygon'
    coordinates: LngLatTuple[][]
  }
}

export function syncCommittedFilterShape(
  map: MapLibreMap,
  shape: FilterCommittedShape | null,
  operator: 'within' | 'outside'
): void {
  if (!isMapStyleReady(map)) return

  const data: FeatureCollection = {
    type: 'FeatureCollection',
    features: shape
      ? [
          {
            type: 'Feature',
            geometry: shape.geometry,
            properties: { id: shape.id, operator },
          },
        ]
      : [],
  }

  setGeoJsonSource(map, SHAPE_SOURCE_ID, data)

  if (!map.getLayer(SHAPE_FILL_ID)) {
    map.addLayer({
      id: SHAPE_FILL_ID,
      type: 'fill',
      source: SHAPE_SOURCE_ID,
      paint: {
        'fill-color': [
          'case',
          ['==', ['get', 'operator'], 'outside'],
          '#ef4444',
          '#10b981',
        ],
        'fill-opacity': 0.14,
      },
    })
  }

  if (!map.getLayer(SHAPE_OUTLINE_ID)) {
    map.addLayer({
      id: SHAPE_OUTLINE_ID,
      type: 'line',
      source: SHAPE_SOURCE_ID,
      paint: {
        'line-color': [
          'case',
          ['==', ['get', 'operator'], 'outside'],
          '#ef4444',
          '#10b981',
        ],
        'line-width': 2.5,
        'line-dasharray': [2.5, 1.5],
      },
    })
  }
}

export function ensureFilterDraftLayers(map: MapLibreMap): void {
  if (!isMapStyleReady(map)) return

  if (!map.getSource(DRAFT_SOURCE_ID)) {
    map.addSource(DRAFT_SOURCE_ID, {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
  }

  if (!map.getSource(DRAFT_POINTS_SOURCE_ID)) {
    map.addSource(DRAFT_POINTS_SOURCE_ID, {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
  }

  if (!map.getLayer(DRAFT_FILL_ID)) {
    map.addLayer({
      id: DRAFT_FILL_ID,
      type: 'fill',
      source: DRAFT_SOURCE_ID,
      filter: ['==', ['geometry-type'], 'Polygon'],
      paint: {
        'fill-color': '#38bdf8',
        'fill-opacity': 0.16,
      },
    })
  }

  if (!map.getLayer(DRAFT_OUTLINE_ID)) {
    map.addLayer({
      id: DRAFT_OUTLINE_ID,
      type: 'line',
      source: DRAFT_SOURCE_ID,
      paint: {
        'line-color': '#38bdf8',
        'line-width': 2,
        'line-dasharray': [2, 1.5],
      },
    })
  }

  if (!map.getLayer(DRAFT_POINTS_LAYER_ID)) {
    map.addLayer({
      id: DRAFT_POINTS_LAYER_ID,
      type: 'circle',
      source: DRAFT_POINTS_SOURCE_ID,
      paint: {
        'circle-radius': 4.5,
        'circle-color': '#ffffff',
        'circle-stroke-width': 2,
        'circle-stroke-color': '#38bdf8',
      },
    })
  }
}

export function updateFilterDraftData(
  map: MapLibreMap,
  features: Feature[],
  points: LngLatTuple[] = []
): void {
  if (!isMapStyleReady(map)) return
  ensureFilterDraftLayers(map)
  setGeoJsonSource(map, DRAFT_SOURCE_ID, {
    type: 'FeatureCollection',
    features,
  })
  setGeoJsonSource(map, DRAFT_POINTS_SOURCE_ID, {
    type: 'FeatureCollection',
    features: points.map((pt, idx) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: pt },
      properties: { idx },
    })),
  })
}
