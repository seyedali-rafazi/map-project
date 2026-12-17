import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  MapItemPopup,
  selectCategoryEnabled,
  selectEntity,
  selectFocusRequest,
  selectIsEntityVisibleFn,
  useEntityLookup,
} from '../../features/entities'
import {
  ActiveFilterBanner,
  selectFilterDrawMode,
  selectFilterShape,
  selectShapeOperator,
  setFilterDrawMode,
  setFilterShape,
  useActiveFilter,
} from '../../features/filter'
import {
  selectCategoryLabelsMap,
  selectLayerDisplaySettings,
  selectMapBrightness,
  selectMapProjection,
  selectMapTheme,
  selectOsmLayers,
  selectShowDayNightLine,
  setMapBrightness,
  setMapTheme,
  setOsmLayers,
  setShowDayNightLine,
  type ThemeId,
} from '../../features/settings'
import { GlobeStarfield } from '../../map/components/GlobeStarfield'
import { MapInstanceProvider } from '../../map/core/MapInstanceContext'
import { getIdealGlobeZoom } from '../../map/core/mapUtils'
import { useEntityLayersSync } from '../../map/hooks/useEntityLayersSync'
import { useFilterShapeDraw } from '../../map/hooks/useFilterShapeDraw'
import { useMapInstanceLifecycle } from '../../map/hooks/useMapInstanceLifecycle'
import { useMapProjection } from '../../map/hooks/useMapProjection'
import { useOsmLayersVisibility } from '../../map/hooks/useOsmLayersVisibility'
import {
  buildBasemapLayers,
  buildBasemapOverlays,
} from '../../map/overlays/basemapConfig'
import { MapTools, type DrawEventPayload, type ExtraAction } from '../../map/tools'
import { toast } from '../../shared/components/ui/Toast'
import type { LayerCategory } from '../../shared/types/entities'
import { copyToClipboard, downloadGeoJSON } from '../../shared/utils/export'
import { MARTIN_SERVER_URL } from '../config/env'
import { useAppDispatch, useAppSelector } from '../store/hooks'

const DEFAULT_HOME_CENTER: [number, number] = [51.389, 35.689]
const DEFAULT_FLAT_ZOOM = 4.5

function isThemeId(value: string): value is ThemeId {
  return value === 'osm' || value === 'dark' || value === 'blueprint'
}

export function MapViewport() {
  const { t } = useTranslation()
  const dispatch = useAppDispatch()
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const [activeTool, setActiveTool] = useState<string | null>(null)

  // Settings (Redux)
  const theme = useAppSelector(selectMapTheme)
  const brightness = useAppSelector(selectMapBrightness)
  const dayNightEnabled = useAppSelector(selectShowDayNightLine)
  const projection = useAppSelector(selectMapProjection)
  const osmLayers = useAppSelector(selectOsmLayers)
  const layerSettings = useAppSelector(selectLayerDisplaySettings)
  const categoryLabels = useAppSelector(selectCategoryLabelsMap)

  // Entities UI (Redux) + Server Entities (TanStack Query)
  const categoryEnabled = useAppSelector(selectCategoryEnabled)
  const isItemVisible = useAppSelector(selectIsEntityVisibleFn)
  const focusRequest = useAppSelector(selectFocusRequest)
  const { aircrafts, airports, ships, maritimeTowers, getEntityData } =
    useEntityLookup()

  // Filter UI (Redux) + Server Filter Results (TanStack Query)
  const filterShape = useAppSelector(selectFilterShape)
  const shapeOperator = useAppSelector(selectShapeOperator)
  const filterDrawMode = useAppSelector(selectFilterDrawMode)
  const {
    activeResult,
    isFilterActive,
    clearFilter,
    isEntityMatchingFilter,
    isCategoryAllowedByFilter,
  } = useActiveFilter()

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
        dispatch(setFilterDrawMode(null))
      }
    },
    [dispatch, filterDrawMode]
  )

  // MapLibre instance lifecycle, projection & OSM vector layer toggles
  const mapInstance = useMapInstanceLifecycle({
    containerRef: mapContainerRef,
    theme,
    projection,
    serverUrl: MARTIN_SERVER_URL,
    initialCenter: DEFAULT_HOME_CENTER,
    initialZoom: DEFAULT_FLAT_ZOOM,
  })
  useMapProjection(mapInstance, mapContainerRef, projection)
  useOsmLayersVisibility(mapInstance, osmLayers, theme)

  // Compose entity visibility with active query filter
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

  const syncInput = useMemo(
    () => ({
      aircrafts,
      airports,
      ships,
      maritimeTowers,
      categoryEnabled: effectiveCategoryEnabled,
      categoryLabels,
      layerSettings,
      isItemVisible: effectiveIsItemVisible,
      theme,
    }),
    [
      aircrafts,
      airports,
      ships,
      maritimeTowers,
      effectiveCategoryEnabled,
      categoryLabels,
      layerSettings,
      effectiveIsItemVisible,
      theme,
    ]
  )

  const handleSelectEntity = useCallback(
    (category: LayerCategory, id: string) => {
      dispatch(selectEntity({ category, id }))
    },
    [dispatch]
  )

  useEntityLayersSync({
    map: mapInstance,
    syncInput,
    isAnyDrawActive: Boolean(activeTool || filterDrawMode),
    onSelectEntity: handleSelectEntity,
    focusRequest,
    getEntityData,
  })

  // Direct lightweight drawing & rendering for Filter spatial area
  useFilterShapeDraw({
    map: mapInstance,
    drawMode: filterDrawMode,
    onDrawModeChange: (mode) => dispatch(setFilterDrawMode(mode)),
    shape: filterShape,
    shapeOperator,
    onShapeComplete: (shape) => dispatch(setFilterShape(shape)),
    theme,
  })

  const basemapLayers = useMemo(
    () => buildBasemapLayers(MARTIN_SERVER_URL, projection),
    [projection]
  )

  const basemapOverlays = useMemo(
    () => buildBasemapOverlays(MARTIN_SERVER_URL),
    []
  )

  const extraActions = useMemo<ExtraAction[]>(
    () => [
      {
        id: 'export-geojson',
        label: t('map.exportGeoJson'),
        variant: 'contained',
        onClick: ({ tool, feature }) => {
          if (!feature) return
          downloadGeoJSON(feature, `${tool}-${Date.now()}.geojson`)
          toast.success(t('map.exportedGeoJson'))
        },
      },
      {
        id: 'copy-coords',
        label: t('map.copyCoords'),
        variant: 'outlined',
        onClick: ({ coordinates }) => {
          void copyToClipboard(JSON.stringify(coordinates))
          toast.success(t('map.coordsCopied'))
        },
      },
    ],
    [t]
  )

  const handleDrawEnd = useCallback((event: DrawEventPayload) => {
    const metricText = event.metrics?.areaSqKm
      ? ` (${event.metrics.areaSqKm} km²)`
      : event.metrics?.distanceKm
        ? ` (${event.metrics.distanceKm} km)`
        : event.metrics?.radiusKm
          ? ` (r: ${event.metrics.radiusKm} km)`
          : ''
    console.debug('MapTools draw end:', event.tool, metricText)
  }, [])

  const toolsSurfaceColor =
    theme === 'blueprint'
      ? 'rgba(6, 26, 48, 0.92)'
      : 'rgba(40, 42, 46, 0.92)'

  const isGlobeMode = projection === 'globe'

  return (
    <div className={`map-wrapper ${isGlobeMode ? 'is-globe-mode' : ''}`}>
      <GlobeStarfield visible={isGlobeMode} />
      <div ref={mapContainerRef} className="map-container" />

      {isFilterActive && activeResult && (
        <ActiveFilterBanner
          totalMatched={activeResult.totalMatched}
          onClear={clearFilter}
        />
      )}

      <MapItemPopup map={mapInstance} />

      <MapInstanceProvider map={mapInstance}>
        {mapInstance && (
          <MapTools
            activeTool={activeTool}
            onActiveToolChange={handleMapToolsChange}
            afterDrawMode="modal"
            extraActions={extraActions}
            enforceFlatView={!isGlobeMode}
            homeCenter={DEFAULT_HOME_CENTER}
            homeZoom={
              isGlobeMode
                ? getIdealGlobeZoom(mapContainerRef.current)
                : DEFAULT_FLAT_ZOOM
            }
            showBasemapSwitcher={true}
            basemapPosition="navigator"
            basemapLayers={basemapLayers}
            basemapOverlays={basemapOverlays}
            basemapSwitcherProps={{
              activeLayerId: theme,
              onLayerChange: (layer) => {
                if (isThemeId(layer.id)) {
                  dispatch(setMapTheme(layer.id))
                }
              },
              brightness,
              onBrightnessChange: (next) => dispatch(setMapBrightness(next)),
              dayNightEnabled,
              onDayNightChange: (enabled) =>
                dispatch(setShowDayNightLine(enabled)),
            }}
            showOsmLayers={true}
            osmLayersState={osmLayers}
            onOsmLayersChange={(next) => dispatch(setOsmLayers(next))}
            color={toolsSurfaceColor}
            coordinateBackground={toolsSurfaceColor}
            onDrawEnd={handleDrawEnd}
          />
        )}
      </MapInstanceProvider>
    </div>
  )
}
