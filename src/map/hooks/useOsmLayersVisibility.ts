import { useEffect } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import type { OsmLayersState, ThemeId } from '../core/mapTypes'

export function useOsmLayersVisibility(
  map: MapLibreMap | null,
  layersState: OsmLayersState,
  theme: ThemeId
): void {
  useEffect(() => {
    if (!map) return

    const apply = () => {
      const setVis = (layerId: string, visible: boolean) => {
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(
            layerId,
            'visibility',
            visible ? 'visible' : 'none'
          )
        }
      }

      setVis('osm-earth', layersState.earth)
      setVis('osm-landuse', layersState.landuse)
      setVis('osm-water', layersState.water)
      setVis('osm-boundaries', layersState.borders)
      setVis('osm-roads', layersState.roads)
      setVis('osm-country-labels', layersState.labels)
      setVis('osm-city-labels', layersState.labels)
    }

    if (map.isStyleLoaded()) {
      apply()
    } else {
      map.once('styledata', apply)
    }
  }, [map, layersState, theme])
}
