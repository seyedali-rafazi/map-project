import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { X } from 'lucide-react'
import { createMapStyle, type ThemeId } from '../style/mapStyle'
import {
  MapInstanceProvider,
  MapTools,
  downloadGeoJSON,
  copyToClipboard,
  toast,
} from '../map-tools'
import { useMapLayers } from '../context/MapLayersContext'
import { useQueryFilter } from '../context/QueryFilterContext'
import { useAppSelector } from '../store/hooks'
import {
  INTERACTIVE_LAYER_IDS,
  getCategoryFromLayerId,
  isMapStyleReady,
  syncEntitiesOnMap,
} from '../layers/syncMockLayers'
import { createMapServerWeatherOverlays } from '../layers/weather/createMapServerWeatherOverlays'
import { useFilterShapeDraw } from '../query/useFilterShapeDraw'
import type { LayerCategory } from '../types/entities'
import MapItemPopup from './MapItemPopup'

maplibregl.setWorkerUrl(workerUrl)

export interface OsmLayersState {
  earth: boolean
  water: boolean
  landuse: boolean
  roads: boolean
  borders: boolean
  labels: boolean
}

export interface MapProps {
  theme: ThemeId
  onThemeChange?: (theme: ThemeId) => void
  brightness?: number
  onBrightnessChange?: (brightness: number) => void
  dayNightEnabled?: boolean
  onDayNightChange?: (enabled: boolean) => void
  serverUrl: string
  layersState: OsmLayersState
  setLayersState: (next: OsmLayersState) => void
}

export default function Map({
  theme,
  onThemeChange,
  brightness = 100,
  onBrightnessChange,
  dayNightEnabled = false,
  onDayNightChange,
  serverUrl,
  layersState,
  setLayersState,
}: MapProps) {
  const mapContainer = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const isFirstThemeRef = useRef(true)
  const lastFocusNonceRef = useRef(0)
  const [mapInstance, setMapInstance] = useState<maplibregl.Map | null>(null)
  const [activeTool, setActiveTool] = useState<string | null>(null)

  const layerSettings = useAppSelector((state) => state.settings.layers)

  const {
    aircrafts,
    airports,
    ships,
    maritimeTowers,
    categoryEnabled,
    categoryLabels,
    itemVisibility,
    isItemVisible,
    selectEntity,
    focusRequest,
    getEntityData,
  } = useMapLayers()

  const {
    filterShape,
    setFilterShape,
    shapeOperator,
    filterDrawMode,
    setFilterDrawMode,
    activeResult,
    isFilterActive,
    clearFilter,
    isEntityMatchingFilter,
    isCategoryAllowedByFilter,
  } = useQueryFilter()

  // Keep MapTools and Filter area drawing mutually exclusive
  useEffect(() => {
    if (filterDrawMode && activeTool) {
      setActiveTool(null)
    }
  }, [filterDrawMode, activeTool])

  const handleMapToolsChange = useCallback(
    (nextTool: string | null) => {
      setActiveTool(nextTool)
      if (nextTool && filterDrawMode) {
        setFilterDrawMode(null)
      }
    },
    [filterDrawMode, setFilterDrawMode]
  )

  const isAnyDrawActiveRef = useRef(false)
  isAnyDrawActiveRef.current = Boolean(activeTool || filterDrawMode)

  const effectiveCategoryEnabled = useMemo<Record<LayerCategory, boolean>>(
    () =>
      isFilterActive
        ? {
            aircrafts:
              categoryEnabled.aircrafts &&
              isCategoryAllowedByFilter('aircrafts'),
            airports:
              categoryEnabled.airports && isCategoryAllowedByFilter('airports'),
            ships: categoryEnabled.ships && isCategoryAllowedByFilter('ships'),
            maritimeTowers:
              categoryEnabled.maritimeTowers &&
              isCategoryAllowedByFilter('maritimeTowers'),
          }
        : categoryEnabled,
    [categoryEnabled, isFilterActive, isCategoryAllowedByFilter]
  )

  const effectiveIsItemVisible = useCallback(
    (category: LayerCategory, id: string) => {
      if (!isItemVisible(category, id)) return false
      if (isFilterActive && !isEntityMatchingFilter(category, id)) return false
      return true
    },
    [isItemVisible, isFilterActive, isEntityMatchingFilter]
  )

  const syncPayloadRef = useRef({
    aircrafts,
    airports,
    ships,
    maritimeTowers,
    categoryEnabled: effectiveCategoryEnabled,
    categoryLabels,
    layerSettings,
    isItemVisible: effectiveIsItemVisible,
    theme,
  })
  syncPayloadRef.current = {
    aircrafts,
    airports,
    ships,
    maritimeTowers,
    categoryEnabled: effectiveCategoryEnabled,
    categoryLabels,
    layerSettings,
    isItemVisible: effectiveIsItemVisible,
    theme,
  }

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

  // Update style when theme changes (skip initial mount)
  useEffect(() => {
    if (!mapRef.current) return
    if (isFirstThemeRef.current) {
      isFirstThemeRef.current = false
      return
    }
    const newStyle = createMapStyle({ themeKey: theme, serverUrl })
    mapRef.current.setStyle(newStyle)
  }, [theme, serverUrl])

  // Register & interact with asemanha-style entity layers
  useEffect(() => {
    if (!mapInstance) return

    const handleStyleReady = () => {
      if (!isMapStyleReady(mapInstance)) return
      void syncEntitiesOnMap(mapInstance, syncPayloadRef.current)
    }

    const handleStyleData = () => {
      if (!isMapStyleReady(mapInstance)) return
      if (!mapInstance.getLayer('ase-aircrafts-icon')) {
        void syncEntitiesOnMap(mapInstance, syncPayloadRef.current)
      }
    }

    if (isMapStyleReady(mapInstance)) {
      handleStyleReady()
    }
    mapInstance.on('load', handleStyleReady)
    mapInstance.on('style.load', handleStyleReady)
    mapInstance.on('styledata', handleStyleData)

    const handleEntityClick = (e: maplibregl.MapMouseEvent) => {
      if (isAnyDrawActiveRef.current) return

      const existing = INTERACTIVE_LAYER_IDS.filter((id) =>
        Boolean(mapInstance.getLayer(id))
      )
      if (existing.length === 0) return

      const features = mapInstance.queryRenderedFeatures(e.point, {
        layers: existing,
      })
      if (!features || features.length === 0) return

      const top = features[0]
      const category = getCategoryFromLayerId(top.layer?.id)
      const entityId = top.properties?.id as string | undefined
      if (category && entityId) {
        selectEntity(category, entityId)
      }
    }

    const handleMouseEnter = () => {
      if (!isAnyDrawActiveRef.current) {
        mapInstance.getCanvas().style.cursor = 'pointer'
      }
    }

    const handleMouseLeave = () => {
      if (!isAnyDrawActiveRef.current) {
        mapInstance.getCanvas().style.cursor = ''
      }
    }

    mapInstance.on('click', handleEntityClick)
    for (const layerId of INTERACTIVE_LAYER_IDS) {
      mapInstance.on('mouseenter', layerId, handleMouseEnter)
      mapInstance.on('mouseleave', layerId, handleMouseLeave)
    }

    return () => {
      mapInstance.off('load', handleStyleReady)
      mapInstance.off('style.load', handleStyleReady)
      mapInstance.off('styledata', handleStyleData)
      mapInstance.off('click', handleEntityClick)
      for (const layerId of INTERACTIVE_LAYER_IDS) {
        mapInstance.off('mouseenter', layerId, handleMouseEnter)
        mapInstance.off('mouseleave', layerId, handleMouseLeave)
      }
    }
  }, [mapInstance, selectEntity])

  // Sync entity layers whenever context state or active query filter changes
  useEffect(() => {
    if (!isMapStyleReady(mapInstance)) return
    void syncEntitiesOnMap(mapInstance!, {
      aircrafts,
      airports,
      ships,
      maritimeTowers,
      categoryEnabled: effectiveCategoryEnabled,
      categoryLabels,
      layerSettings,
      isItemVisible: effectiveIsItemVisible,
      theme,
    })
  }, [
    mapInstance,
    aircrafts,
    airports,
    ships,
    maritimeTowers,
    effectiveCategoryEnabled,
    categoryLabels,
    layerSettings,
    itemVisibility,
    effectiveIsItemVisible,
    isFilterActive,
    activeResult,
    theme,
  ])

  // Direct lightweight drawing & rendering for Filter spatial area (no modals, no color picker)
  useFilterShapeDraw({
    map: mapInstance,
    drawMode: filterDrawMode,
    onDrawModeChange: setFilterDrawMode,
    shape: filterShape,
    shapeOperator,
    onShapeComplete: setFilterShape,
    theme,
  })

  // Fly to focused entity (modeled after asemanha-main MapFocusController)
  useEffect(() => {
    if (
      !mapInstance ||
      !focusRequest ||
      focusRequest.nonce === lastFocusNonceRef.current
    ) {
      return
    }
    const entity = getEntityData(focusRequest.category, focusRequest.id)
    if (!entity) return

    lastFocusNonceRef.current = focusRequest.nonce
    mapInstance.flyTo({
      center: [entity.lon, entity.lat],
      zoom: Math.max(mapInstance.getZoom(), 7),
      duration: 1400,
      essential: true,
    })
  }, [mapInstance, focusRequest, getEntityData])

  // Apply offline OSM layer visibility toggles
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const apply = () => {
      const applyLayerVisibility = (layerId: string, visible: boolean) => {
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(
            layerId,
            'visibility',
            visible ? 'visible' : 'none'
          )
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
        previewBg:
          'linear-gradient(135deg, #a5bfdd 0%, #f2efe9 60%, #cdebb0 100%)',
        style: createMapStyle({ themeKey: 'osm', serverUrl }),
      },
      {
        id: 'dark',
        name: 'Modern Dark',
        description: 'High-contrast dark vector theme',
        previewBg:
          'linear-gradient(135deg, #080c14 0%, #141d2e 70%, #38bdf8 100%)',
        style: createMapStyle({ themeKey: 'dark', serverUrl }),
      },
      {
        id: 'blueprint',
        name: 'Cyber Blueprint',
        description: 'Futuristic grid & neon vectors',
        previewBg:
          'linear-gradient(135deg, #04101e 0%, #09213d 70%, #00f2fe 100%)',
        style: createMapStyle({ themeKey: 'blueprint', serverUrl }),
      },
    ],
    [serverUrl]
  )

  // Offline Map Server (PostGIS / Martin) weather & vector overlays
  const basemapOverlays = useMemo(
    () => [
      ...createMapServerWeatherOverlays(serverUrl),
      {
        id: 'postgis-countries',
        name: 'PostGIS Country Polygons',
        description: 'Local PostgreSQL countries vector layer',
        opacity: 1,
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

  const extraActions = useMemo(
    () => [
      {
        id: 'export-geojson',
        label: 'Export GeoJSON',
        variant: 'contained',
        onClick: ({ tool, feature }: { tool: string; feature?: unknown }) => {
          if (!feature) return
          downloadGeoJSON(feature, `${tool}-${Date.now()}.geojson`)
          toast.success('Exported GeoJSON file')
        },
      },
      {
        id: 'copy-coords',
        label: 'Copy Coords',
        variant: 'outlined',
        onClick: ({ coordinates }: { coordinates?: unknown }) => {
          copyToClipboard(JSON.stringify(coordinates))
          toast.success('Coordinates copied to clipboard')
        },
      },
    ],
    []
  )

  const toolsSurfaceColor =
    theme === 'blueprint'
      ? 'rgba(6, 26, 48, 0.92)'
      : 'rgba(40, 42, 46, 0.92)'

  return (
    <div className="map-wrapper">
      <div ref={mapContainer} className="map-container" />

      {isFilterActive && activeResult && (
        <div className="map-filter-banner">
          <span className="map-filter-banner-dot" />
          <span>{activeResult.totalMatched} matched</span>
          <button
            type="button"
            className="map-filter-banner-close"
            onClick={clearFilter}
            title="Clear filter"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <MapItemPopup map={mapInstance} />

      <MapInstanceProvider map={mapInstance}>
        {mapInstance && (
          <MapTools
            activeTool={activeTool}
            onActiveToolChange={handleMapToolsChange}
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
              onLayerChange: (layer: { id: ThemeId }) => onThemeChange?.(layer.id),
              brightness,
              onBrightnessChange,
              dayNightEnabled,
              onDayNightChange,
            }}
            showOsmLayers={true}
            osmLayersState={layersState}
            onOsmLayersChange={setLayersState}
            color={toolsSurfaceColor}
            coordinateBackground={toolsSurfaceColor}
            onDrawEnd={(event: {
              tool: string
              metrics?: Record<string, unknown>
            }) => {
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
