import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  MapItemPopup,
  clearSelectedEntity,
  selectCategoryEnabled,
  selectEntity,
  selectFocusRequest,
  selectIsEntityVisibleFn,
  selectSelectedEntity,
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
  cycleCoordinateFormat,
  selectCategoryLabelsMap,
  selectCoordinateFormat,
  selectLayerDisplaySettings,
  selectMapBrightness,
  selectMapProjection,
  selectMapTheme,
  selectOsmLayers,
  selectShowDayNightLine,
  selectShowGraticule,
  selectViewportLoading,
  setMapBrightness,
  setMapProjection,
  setMapTheme,
  setOsmLayers,
  setShowDayNightLine,
  toggleDayNightLine,
  toggleGraticule,
  toggleMapProjection,
  type ThemeId,
} from '../../features/settings'
import { GlobeStarfield } from '../../map/components/GlobeStarfield'
import { MapInstanceProvider } from '../../map/core/MapInstanceContext'
import { getIdealGlobeZoom } from '../../map/core/mapUtils'
import { useEntityLayersSync } from '../../map/hooks/useEntityLayersSync'
import { useFilterShapeDraw } from '../../map/hooks/useFilterShapeDraw'
import { useGraticuleLayer } from '../../map/hooks/useGraticuleLayer'
import { useMapInstanceLifecycle } from '../../map/hooks/useMapInstanceLifecycle'
import { useMapKeyboardShortcuts } from '../../map/hooks/useMapKeyboardShortcuts'
import { useMapProjection } from '../../map/hooks/useMapProjection'
import {
  parseInitialMapUrlParams,
  useMapUrlSync,
} from '../../map/hooks/useMapUrlSync'
import { useMapViewportBbox } from '../../map/hooks/useMapViewportBbox'
import { useOsmLayersVisibility } from '../../map/hooks/useOsmLayersVisibility'
import { useMapCatalog } from '../../map/catalog'
import { MapTools, type DrawEventPayload, type ExtraAction } from '../../map/tools'
import { KeyboardShortcutsModal } from '../../map/tools/navigation/KeyboardShortcutsModal'
import { getNextCoordinateFormat } from '../../map/utils/coordinateFormats'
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

export interface MapViewportProps {
  onTogglePanel?: (panel: 'layers' | 'filter' | 'settings') => void
  onClosePanel?: () => void
}

export function MapViewport({
  onTogglePanel,
  onClosePanel,
}: MapViewportProps = {}) {
  const { t } = useTranslation()
  const dispatch = useAppDispatch()
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const [activeTool, setActiveTool] = useState<string | null>(null)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [printOpenSignal, setPrintOpenSignal] = useState(0)

  const initialUrlState = useMemo(() => parseInitialMapUrlParams(), [])

  // Settings (Redux)
  const theme = useAppSelector(selectMapTheme)
  const [selectedBasemapId, setSelectedBasemapId] = useState<string>(
    () => initialUrlState.theme ?? theme
  )
  const brightness = useAppSelector(selectMapBrightness)
  const dayNightEnabled = useAppSelector(selectShowDayNightLine)
  const projection = useAppSelector(selectMapProjection)
  const coordinateFormat = useAppSelector(selectCoordinateFormat)
  const showGraticule = useAppSelector(selectShowGraticule)
  const viewportLoading = useAppSelector(selectViewportLoading)
  const osmLayers = useAppSelector(selectOsmLayers)
  const layerSettings = useAppSelector(selectLayerDisplaySettings)
  const categoryLabels = useAppSelector(selectCategoryLabelsMap)

  // Dynamic basemaps & overlays from GET /api/v1/map/catalog (or mock)
  const {
    catalog,
    basemapLayers,
    basemapOverlays,
    defaultBasemapId,
  } = useMapCatalog(projection)

  const activeBasemap = useMemo(() => {
    if (basemapLayers.length === 0) return null
    return (
      basemapLayers.find((l) => l.id === selectedBasemapId) ??
      (defaultBasemapId
        ? basemapLayers.find((l) => l.id === defaultBasemapId)
        : null) ??
      basemapLayers[0] ??
      null
    )
  }, [basemapLayers, selectedBasemapId, defaultBasemapId])

  const activeBasemapId = activeBasemap?.id ?? selectedBasemapId
  const supportsOsmLayers = activeBasemap?.supportsOsmLayers ?? false

  // Keep UI theme synced with the resolved active basemap
  useEffect(() => {
    if (!activeBasemap?.uiTheme) return
    if (activeBasemap.uiTheme !== theme) {
      dispatch(setMapTheme(activeBasemap.uiTheme))
    }
  }, [activeBasemap?.uiTheme, theme, dispatch])

  // Entities UI (Redux) + Server Entities (TanStack Query)
  const categoryEnabled = useAppSelector(selectCategoryEnabled)
  const isItemVisible = useAppSelector(selectIsEntityVisibleFn)
  const selectedEntity = useAppSelector(selectSelectedEntity)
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

  // MapLibre instance lifecycle, projection, URL sync, viewport bbox, graticule & OSM toggles
  const mapInstance = useMapInstanceLifecycle({
    containerRef: mapContainerRef,
    theme: initialUrlState.theme ?? theme,
    projection: initialUrlState.projection ?? projection,
    serverUrl: catalog?.tileServerUrl ?? MARTIN_SERVER_URL,
    style: activeBasemap?.style,
    styleKey: activeBasemap
      ? `${activeBasemap.id}::${catalog?.tileServerUrl ?? ''}`
      : undefined,
    waitForDynamicStyle: true,
    initialCenter: initialUrlState.center ?? DEFAULT_HOME_CENTER,
    initialZoom: initialUrlState.zoom ?? DEFAULT_FLAT_ZOOM,
    initialPitch: initialUrlState.pitch ?? 0,
    initialBearing: initialUrlState.bearing ?? 0,
  })
  useMapProjection(mapInstance, mapContainerRef, projection)
  useOsmLayersVisibility(mapInstance, osmLayers, theme)
  useMapViewportBbox(mapInstance, viewportLoading)
  useGraticuleLayer(mapInstance, showGraticule, theme)

  useMapUrlSync({
    map: mapInstance,
    theme,
    projection,
    onApplyUrlTheme: (urlTheme) => {
      setSelectedBasemapId(urlTheme)
      dispatch(setMapTheme(urlTheme))
    },
    onApplyUrlProjection: (urlProj) => dispatch(setMapProjection(urlProj)),
  })

  const isGlobeMode = projection === 'globe'
  const effectiveHomeZoom = isGlobeMode
    ? getIdealGlobeZoom(mapContainerRef.current)
    : DEFAULT_FLAT_ZOOM

  const handleShortcutToggleGraticule = useCallback(() => {
    const next = !showGraticule
    dispatch(toggleGraticule())
    toast.info(
      next
        ? t('mapTools.graticule.enabled')
        : t('mapTools.graticule.disabled')
    )
  }, [dispatch, showGraticule, t])

  const handleShortcutCycleCoordFormat = useCallback(() => {
    const next = getNextCoordinateFormat(coordinateFormat)
    dispatch(cycleCoordinateFormat())
    toast.info(t('mapTools.coordinates.formatSwitched', { format: next }), {
      id: 'coord-fmt-toast',
    })
  }, [dispatch, coordinateFormat, t])

  const handleShortcutToggleDayNight = useCallback(() => {
    const next = !dayNightEnabled
    dispatch(toggleDayNightLine())
    if (next) toast.success(t('mapTools.basemap.dayNightEnabled'))
    else toast.info(t('mapTools.basemap.dayNightDisabled'))
  }, [dispatch, dayNightEnabled, t])

  const handleShortcutEscape = useCallback(() => {
    if (shortcutsOpen) {
      setShortcutsOpen(false)
      return
    }
    if (activeTool) {
      setActiveTool(null)
      return
    }
    if (filterDrawMode) {
      dispatch(setFilterDrawMode(null))
      return
    }
    dispatch(clearSelectedEntity())
    onClosePanel?.()
  }, [shortcutsOpen, activeTool, filterDrawMode, dispatch, onClosePanel])

  useMapKeyboardShortcuts({
    map: mapInstance,
    homeCenter: DEFAULT_HOME_CENTER,
    homeZoom: effectiveHomeZoom,
    theme,
    onThemeChange: (next) => {
      if (basemapLayers.length > 1) {
        const currentIdx = basemapLayers.findIndex((l) => l.id === activeBasemapId)
        const nextLayer = basemapLayers[(currentIdx + 1) % basemapLayers.length]
        if (nextLayer) {
          setSelectedBasemapId(nextLayer.id)
          if (nextLayer.uiTheme) {
            dispatch(setMapTheme(nextLayer.uiTheme))
          } else if (isThemeId(nextLayer.id)) {
            dispatch(setMapTheme(nextLayer.id))
          }
          return
        }
      }
      setSelectedBasemapId(next)
      dispatch(setMapTheme(next))
    },
    onToggleProjection: () => dispatch(toggleMapProjection()),
    onToggleGraticule: handleShortcutToggleGraticule,
    onCycleCoordFormat: handleShortcutCycleCoordFormat,
    onToggleDayNight: handleShortcutToggleDayNight,
    onOpenPrint: () => setPrintOpenSignal((n) => n + 1),
    onTogglePanel,
    onEscape: handleShortcutEscape,
    onToggleHelp: () => setShortcutsOpen((prev) => !prev),
  })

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
      selectedEntity,
      theme,
      projection,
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
      selectedEntity,
      theme,
      projection,
    ]
  )

  const handleSelectEntity = useCallback(
    (category: LayerCategory, id: string) => {
      dispatch(selectEntity({ category, id }))
    },
    [dispatch]
  )

  const handleClearSelection = useCallback(() => {
    dispatch(clearSelectedEntity())
  }, [dispatch])

  useEntityLayersSync({
    map: mapInstance,
    syncInput,
    isAnyDrawActive: Boolean(activeTool || filterDrawMode),
    onSelectEntity: handleSelectEntity,
    onClearSelection: handleClearSelection,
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

  return (
    <div
      className={
        isGlobeMode
          ? 'relative h-full w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_50%,#0b1d36_0%,#050f1f_52%,#02060d_100%)]'
          : 'relative h-full w-full overflow-hidden'
      }
    >
      <GlobeStarfield visible={isGlobeMode} />
      <div
        ref={mapContainerRef}
        dir="ltr"
        className="relative z-[1] h-full w-full"
      />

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
            enforceFlatView={false}
            homeCenter={DEFAULT_HOME_CENTER}
            homeZoom={effectiveHomeZoom}
            showScaleBar={false}
            printOpenSignal={printOpenSignal}
            onOpenShortcuts={() => setShortcutsOpen(true)}
            showBasemapSwitcher={true}
            basemapPosition="navigator"
            basemapLayers={basemapLayers}
            basemapOverlays={basemapOverlays}
            basemapSwitcherProps={{
              activeLayerId: activeBasemapId,
              onLayerChange: (layer) => {
                setSelectedBasemapId(layer.id)
                if (layer.uiTheme) {
                  dispatch(setMapTheme(layer.uiTheme))
                } else if (isThemeId(layer.id)) {
                  dispatch(setMapTheme(layer.id))
                }
              },
              brightness,
              onBrightnessChange: (next) => dispatch(setMapBrightness(next)),
              dayNightEnabled,
              onDayNightChange: (enabled) =>
                dispatch(setShowDayNightLine(enabled)),
            }}
            showOsmLayers={supportsOsmLayers}
            osmLayersState={supportsOsmLayers ? osmLayers : undefined}
            onOsmLayersChange={(next) => dispatch(setOsmLayers(next))}
            color={toolsSurfaceColor}
            coordinateBackground={toolsSurfaceColor}
            onDrawEnd={handleDrawEnd}
          >
            <KeyboardShortcutsModal
              open={shortcutsOpen}
              onClose={() => setShortcutsOpen(false)}
            />
          </MapTools>
        )}
      </MapInstanceProvider>
    </div>
  )
}
