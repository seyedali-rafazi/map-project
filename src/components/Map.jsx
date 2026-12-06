import { useEffect, useMemo, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { createMapStyle } from '../style/mapStyle'
import {
  MapInstanceProvider,
  MapTools,
  downloadGeoJSON,
  copyToClipboard,
  toast,
} from '../map-tools'

maplibregl.setWorkerUrl(workerUrl)

export default function Map({
  theme,
  onThemeChange,
  serverUrl,
  layersState,
  setLayersState,
}) {
  const mapContainer = useRef(null)
  const mapRef = useRef(null)
  const [mapInstance, setMapInstance] = useState(null)
  const [activeTool, setActiveTool] = useState(null)

  // Initialize MapLibre GL map
  useEffect(() => {
    if (!mapContainer.current) return

    const initialStyle = createMapStyle({ themeKey: theme, serverUrl })

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: initialStyle,
      center: [51.389, 35.689],
      zoom: 4.5,
      attributionControl: false,
      canvasContextAttributes: {
        preserveDrawingBuffer: true,
        antialias: true,
      },
    })

    mapRef.current = map
    setMapInstance(map)

    map.on('error', (e) => {
      console.warn('MapLibre event:', e.error?.message || e)
    })

    return () => {
      setMapInstance(null)
      map.remove()
    }
  }, [])

  // Update style when theme changes
  useEffect(() => {
    if (!mapRef.current) return
    const newStyle = createMapStyle({ themeKey: theme, serverUrl })
    mapRef.current.setStyle(newStyle)
  }, [theme, serverUrl])

  // Apply offline OSM layer visibility toggles
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const apply = () => {
      const applyLayerVisibility = (layerId, visible) => {
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none')
        }
      }

      applyLayerVisibility('osm-earth', layersState.earth)
      applyLayerVisibility('osm-landuse', layersState.landuse)
      applyLayerVisibility('osm-water', layersState.water)
      applyLayerVisibility('osm-boundaries', layersState.borders)
      applyLayerVisibility('osm-roads', layersState.roads)
      applyLayerVisibility('osm-country-labels', layersState.labels)
      applyLayerVisibility('osm-city-labels', layersState.labels)
    }

    if (map.isStyleLoaded()) {
      apply()
    } else {
      map.once('styledata', apply)
    }
  }, [layersState, theme])

  // Offline basemaps matching MapStack's local Martin styles
  const basemapLayers = useMemo(
    () => [
      {
        id: 'osm',
        name: 'OSM Classic',
        description: 'Offline OpenStreetMap classic cartography',
        previewBg: 'linear-gradient(135deg, #a5bfdd 0%, #f2efe9 60%, #cdebb0 100%)',
        style: createMapStyle({ themeKey: 'osm', serverUrl }),
      },
      {
        id: 'dark',
        name: 'Modern Dark',
        description: 'High-contrast dark vector theme',
        previewBg: 'linear-gradient(135deg, #080c14 0%, #141d2e 70%, #38bdf8 100%)',
        style: createMapStyle({ themeKey: 'dark', serverUrl }),
      },
      {
        id: 'blueprint',
        name: 'Cyber Blueprint',
        description: 'Futuristic grid & neon vectors',
        previewBg: 'linear-gradient(135deg, #04101e 0%, #09213d 70%, #00f2fe 100%)',
        style: createMapStyle({ themeKey: 'blueprint', serverUrl }),
      },
    ],
    [serverUrl]
  )

  // Offline PostGIS overlays served locally by Martin
  const basemapOverlays = useMemo(
    () => [
      {
        id: 'postgis-countries',
        name: 'PostGIS Country Polygons',
        description: 'Local PostgreSQL countries vector layer',
        opacity: 0.35,
        source: {
          type: 'vector',
          tiles: [`${serverUrl}/countries/{z}/{x}/{y}`],
          minzoom: 0,
          maxzoom: 14,
        },
        layers: [
          {
            id: 'fill',
            type: 'fill',
            'source-layer': 'countries',
            paint: {
              'fill-color': '#38bdf8',
              'fill-opacity': 0.35,
            },
          },
          {
            id: 'outline',
            type: 'line',
            'source-layer': 'countries',
            paint: {
              'line-color': '#0284c7',
              'line-width': 1.4,
              'line-opacity': 0.85,
            },
          },
        ],
      },
    ],
    [serverUrl]
  )

  // Extra actions available inside drawing modals
  const extraActions = useMemo(
    () => [
      {
        id: 'export-geojson',
        label: 'Export GeoJSON',
        variant: 'contained',
        onClick: ({ tool, feature }) => {
          if (!feature) return
          downloadGeoJSON(feature, `${tool}-${Date.now()}.geojson`)
          toast.success('Exported GeoJSON file')
        },
      },
      {
        id: 'copy-coords',
        label: 'Copy Coords',
        variant: 'outlined',
        onClick: ({ coordinates }) => {
          copyToClipboard(JSON.stringify(coordinates))
          toast.success('Coordinates copied to clipboard')
        },
      },
    ],
    []
  )

  const handleActiveToolChange = (nextTool) => {
    setActiveTool(nextTool)
  }

  const toolsSurfaceColor =
    theme === 'blueprint'
      ? 'rgba(6, 26, 48, 0.92)'
      : 'rgba(40, 42, 46, 0.92)'

  return (
    <div className="map-wrapper">
      <div ref={mapContainer} className="map-container" />

      <MapInstanceProvider map={mapInstance}>
        {mapInstance && (
          <MapTools
            activeTool={activeTool}
            onActiveToolChange={handleActiveToolChange}
            afterDrawMode="modal"
            extraActions={extraActions}
            homeCenter={[51.389, 35.689]}
            homeZoom={4.5}
            showBasemapSwitcher={true}
            basemapPosition="navigator"
            basemapLayers={basemapLayers}
            basemapOverlays={basemapOverlays}
            basemapSwitcherProps={{
              activeLayerId: theme,
              onLayerChange: (layer) => onThemeChange?.(layer.id),
            }}
            showOsmLayers={true}
            osmLayersState={layersState}
            onOsmLayersChange={setLayersState}
            color={toolsSurfaceColor}
            coordinateBackground={toolsSurfaceColor}
            onDrawEnd={(event) => {
              const metricText = event.metrics?.areaSqKm
                ? ` (${event.metrics.areaSqKm} km²)`
                : event.metrics?.distanceKm
                ? ` (${event.metrics.distanceKm} km)`
                : event.metrics?.radiusKm
                ? ` (r: ${event.metrics.radiusKm} km)`
                : ''
              console.debug('MapTools draw end:', event.tool, metricText)
            }}
          />
        )}
      </MapInstanceProvider>
    </div>
  )
}
