import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useMapInstance } from '../../context/MapInstanceContext'
import {
  LayersIcon,
  CloseIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
} from '../ui/Icons'
import { Popover } from '../ui/Popover'
import { MapControlBox } from '../ui/MapControlBox'
import { useAccordionContext } from '../../context/AccordionContext'
import { isDarkColor } from '../../utils/colorUtils'
import { toast } from '../../context/ToastContext'
import {
  createDayNightGeoJSON,
  DAY_NIGHT_BANDS,
} from '../../utils/solarTerminator'

const BRIGHTNESS_LAYER_ID = 'mlt-brightness-overlay'
const DAY_NIGHT_PREFIX = 'mlt-day-night-'
const DAY_NIGHT_LINE_SOURCE_ID = `${DAY_NIGHT_PREFIX}line-source`
const DAY_NIGHT_LINE_LAYER_ID = `${DAY_NIGHT_PREFIX}line`
const MIN_BRIGHTNESS = 15
const MAX_BRIGHTNESS = 100

function DimSunIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
      <line x1="3" y1="21" x2="21" y2="3" strokeWidth="2.2" />
    </svg>
  )
}

function BrightSunIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  )
}

function DayNightPreviewSvg({ enabled }: { enabled: boolean }) {
  return (
    <svg
      viewBox="0 0 160 72"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      style={{
        display: 'block',
        filter: enabled ? 'none' : 'saturate(0.55) opacity(0.82)',
        transition: 'filter 0.2s ease',
      }}
      aria-hidden="true"
    >
      {/* Ocean */}
      <rect width="160" height="72" fill="#89b5e8" />
      {/* Simplified Asia / Pacific / Americas landmasses matching FR24 preview */}
      <path
        d="M0 10 L18 6 L34 12 L48 16 L60 11 L68 18 L58 28 L46 34 L38 44 L25 46 L14 38 L0 36 Z"
        fill="#a3d59c"
      />
      <path
        d="M12 18 L34 16 L46 24 L36 32 L18 30 Z"
        fill="#cde5b0"
        opacity="0.7"
      />
      <path
        d="M84 6 L104 8 L124 6 L144 10 L160 14 L160 44 L148 52 L134 46 L124 38 L114 30 L102 26 L92 18 L78 16 Z"
        fill="#a3d59c"
      />
      <path
        d="M106 14 L132 16 L146 28 L134 38 L118 28 Z"
        fill="#cde5b0"
        opacity="0.7"
      />
      <path
        d="M142 54 L156 56 L160 66 L148 72 L138 66 Z"
        fill="#a3d59c"
      />
      {/* Layered twilight & night terminator domes */}
      <path
        d="M14 72 C 26 24, 134 24, 146 72 Z"
        fill="#1e3a6d"
        fillOpacity="0.22"
      />
      <path
        d="M24 72 C 36 31, 124 31, 136 72 Z"
        fill="#172e59"
        fillOpacity="0.24"
      />
      <path
        d="M34 72 C 46 38, 114 38, 126 72 Z"
        fill="#102246"
        fillOpacity="0.28"
      />
      {/* Subtle twilight terminator arc */}
      <path
        d="M14 72 C 26 24, 134 24, 146 72"
        fill="none"
        stroke="#60a5fa"
        strokeWidth="0.9"
        strokeOpacity="0.65"
      />
    </svg>
  )
}

const DEFAULT_OSM_LAYER_ITEMS = [
  { key: 'earth', name: 'Earth / Landmass', source: 'world · earth' },
  { key: 'water', name: 'Water Bodies & Oceans', source: 'world · water' },
  { key: 'landuse', name: 'Parks & Green Landuse', source: 'world · landuse' },
  { key: 'roads', name: 'Roads & Highways', source: 'world · roads' },
  { key: 'borders', name: 'Country Borders', source: 'world · boundaries' },
  { key: 'labels', name: 'Text Labels', source: 'world · places' },
]

export function BasemapSwitcher({
  layer,
  layers,
  overlay,
  overlays,
  defaultLayerId,
  activeLayerId: controlledLayerId,
  onLayerChange,
  defaultOverlayIds = [],
  activeOverlayIds: controlledOverlayIds,
  onOverlayChange,
  showOsmLayers = false,
  osmLayersState,
  onOsmLayersChange,
  osmLayerItems = DEFAULT_OSM_LAYER_ITEMS,
  showBrightnessControl = true,
  brightness: controlledBrightness,
  onBrightnessChange,
  showDayNightControl = true,
  dayNightEnabled: controlledDayNight,
  onDayNightChange,
  position,
  inNavigator = false,
  embedded = false,
  margin,
  icon,
  tooltip = 'Basemap & Overlays',
  title = 'Basemap & Overlays',
  size,
  width,
  popoverPlacement = 'auto',
  backgroundColor,
  color,
  style,
  className = '',
  id,
}) {
  const { isInAccordion } = useAccordionContext()
  const map = useMapInstance()

  const isEmbeddedInNav = inNavigator || embedded
  const isStandalone = !isEmbeddedInNav && (Boolean(position) || !isInAccordion)
  const isDark = isDarkColor(backgroundColor)
  const activeAccentColor = isDark ? '#60a5fa' : '#2563eb'

  const effectiveLayers =
    layer && layer.length > 0 ? layer : layers && layers.length > 0 ? layers : []

  const effectiveOverlays =
    overlay && overlay.length > 0
      ? overlay
      : overlays && overlays.length > 0
      ? overlays
      : []

  const layerWithDefault = effectiveLayers.find((l) => l.default)
  const defaultId =
    defaultLayerId || (layerWithDefault ? layerWithDefault.id : null)

  const [internalLayerId, setInternalLayerId] = useState(
    map?._mltActiveLayerId ?? defaultId
  )
  const activeLayerId =
    controlledLayerId !== undefined ? controlledLayerId : internalLayerId

  const defaultOverlayIdsFromProps = effectiveOverlays
    .filter((ov) => ov.default)
    .map((ov) => ov.id)

  const initialOverlayIds =
    defaultOverlayIds && defaultOverlayIds.length > 0
      ? defaultOverlayIds
      : defaultOverlayIdsFromProps

  const [internalOverlayIds, setInternalOverlayIds] = useState(
    map?._mltActiveOverlayIds ?? initialOverlayIds
  )
  const activeOverlayIds =
    controlledOverlayIds !== undefined ? controlledOverlayIds : internalOverlayIds

  const [overlayOpacities, setOverlayOpacities] = useState(() => {
    const initial = {}
    for (const ov of effectiveOverlays) {
      initial[ov.id] = ov.opacity ?? 1
    }
    return initial
  })

  const [anchorEl, setAnchorEl] = useState(null)
  const [activeTab, setActiveTab] = useState('layers')
  const [osmQuery, setOsmQuery] = useState('')
  const [internalOsmLayers, setInternalOsmLayers] = useState(() => {
    const initial = {}
    for (const item of osmLayerItems) {
      initial[item.key] = true
    }
    return initial
  })

  const hasOsmLayers = Boolean(showOsmLayers || osmLayersState !== undefined)
  const effectiveOsmLayers = osmLayersState ?? internalOsmLayers
  const effectiveWidth = width ?? (hasOsmLayers ? 350 : 310)

  const [internalBrightness, setInternalBrightness] = useState(
    map?._mltBrightness ?? MAX_BRIGHTNESS
  )
  const activeBrightness =
    controlledBrightness !== undefined ? controlledBrightness : internalBrightness

  const [internalDayNight, setInternalDayNight] = useState(
    Boolean(map?._mltDayNightEnabled ?? false)
  )
  const activeDayNight =
    controlledDayNight !== undefined ? controlledDayNight : internalDayNight

  const activeBrightnessRef = useRef(activeBrightness)
  activeBrightnessRef.current = activeBrightness

  const activeDayNightRef = useRef(activeDayNight)
  activeDayNightRef.current = activeDayNight

  const activeLayerIdRef = useRef(activeLayerId)
  activeLayerIdRef.current = activeLayerId

  const updateOsmLayers = (updater) => {
    const next =
      typeof updater === 'function' ? updater(effectiveOsmLayers) : updater
    if (osmLayersState === undefined) {
      setInternalOsmLayers(next)
    }
    onOsmLayersChange?.(next)
  }

  const toggleOsmLayer = (layerKey) => {
    updateOsmLayers((prev) => ({
      ...prev,
      [layerKey]: !prev[layerKey],
    }))
  }

  const setAllOsmLayers = (visible) => {
    updateOsmLayers((prev) => {
      const next = { ...prev }
      for (const item of osmLayerItems) {
        next[item.key] = visible
      }
      return next
    })
  }

  const visibleOsmCount = useMemo(
    () =>
      osmLayerItems.filter((item) => effectiveOsmLayers[item.key] !== false)
        .length,
    [osmLayerItems, effectiveOsmLayers]
  )
  const allOsmVisible = visibleOsmCount === osmLayerItems.length

  const filteredOsmItems = useMemo(() => {
    const q = osmQuery.trim().toLowerCase()
    if (!q) return osmLayerItems
    return osmLayerItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q)
    )
  }, [osmLayerItems, osmQuery])

  const activeOverlayIdsRef = useRef(activeOverlayIds)
  activeOverlayIdsRef.current = activeOverlayIds

  const overlayOpacitiesRef = useRef(overlayOpacities)
  overlayOpacitiesRef.current = overlayOpacities

  const effectiveOverlaysRef = useRef(effectiveOverlays)
  effectiveOverlaysRef.current = effectiveOverlays

  const isMapStyleReady = useCallback(() => {
    if (!map) return false
    try {
      const s = map.getStyle()
      return Boolean(s && s.layers)
    } catch {
      return false
    }
  }, [map])

  const overlayLayerBaseOpacitiesRef = useRef<Map<string, number>>(new Map())
  const overlayControllersRef = useRef<
    Map<string, { setOpacity?: (opacity: number) => void; destroy?: () => void }>
  >(new Map())

  useEffect(() => {
    const controllers = overlayControllersRef.current
    return () => {
      for (const ctrl of controllers.values()) {
        ctrl.destroy?.()
      }
      controllers.clear()
    }
  }, [])

  const getFirstOverlayAnchorLayerId = useCallback(() => {
    if (!isMapStyleReady()) return undefined
    try {
      const styleLayers = map.getStyle()?.layers ?? []
      for (const lyr of styleLayers) {
        if (
          lyr.id.startsWith(DAY_NIGHT_PREFIX) ||
          lyr.id === BRIGHTNESS_LAYER_ID ||
          lyr.id.startsWith('ase-') ||
          lyr.id.startsWith('mlt-draw-')
        ) {
          return lyr.id
        }
      }
    } catch {
      return undefined
    }
    return undefined
  }, [map, isMapStyleReady])

  const recordLayerBaseOpacity = useCallback((layerDef: any) => {
    const paint = layerDef?.paint
    if (!paint) return
    let raw: unknown
    if (layerDef.type === 'raster') raw = paint['raster-opacity']
    else if (layerDef.type === 'line') raw = paint['line-opacity']
    else if (layerDef.type === 'fill') raw = paint['fill-opacity']
    else if (layerDef.type === 'circle') raw = paint['circle-opacity']
    else if (layerDef.type === 'heatmap') raw = paint['heatmap-opacity']
    else if (layerDef.type === 'symbol')
      raw = paint['icon-opacity'] ?? paint['text-opacity']

    if (typeof raw === 'number' && Number.isFinite(raw)) {
      overlayLayerBaseOpacitiesRef.current.set(layerDef.id, raw)
    }
  }, [])

  const setLayerOpacityOnMap = useCallback(
    (lyr, opacity) => {
      if (!map || !map.getLayer(lyr.id)) return
      const base = overlayLayerBaseOpacitiesRef.current.get(lyr.id) ?? 1
      const effective = Number(Math.max(0, Math.min(1, base * opacity)).toFixed(3))
      try {
        if (lyr.type === 'raster') {
          map.setPaintProperty(lyr.id, 'raster-opacity', effective)
        } else if (lyr.type === 'line') {
          map.setPaintProperty(lyr.id, 'line-opacity', effective)
        } else if (lyr.type === 'fill') {
          map.setPaintProperty(lyr.id, 'fill-opacity', effective)
        } else if (lyr.type === 'circle') {
          map.setPaintProperty(lyr.id, 'circle-opacity', effective)
        } else if (lyr.type === 'heatmap') {
          map.setPaintProperty(lyr.id, 'heatmap-opacity', effective)
        } else if (lyr.type === 'symbol') {
          map.setPaintProperty(lyr.id, 'icon-opacity', effective)
          map.setPaintProperty(lyr.id, 'text-opacity', effective)
        }
      } catch {
        // ignore
      }
    },
    [map]
  )

  const applyOverlay = useCallback(
    async (ov, opacity) => {
      if (!isMapStyleReady()) return

      const prefix = `mlt-ovl-${ov.id}`
      const srcId = `${prefix}-source`
      const lyrId = `${prefix}-layer`

      try {
        if (typeof ov.prepare === 'function') {
          await ov.prepare(map)
          if (!isMapStyleReady() || !activeOverlayIdsRef.current.includes(ov.id)) {
            return
          }
        }

        const ensureMountEffect = () => {
          if (typeof ov.mountEffect !== 'function') return
          const existingCtrl = overlayControllersRef.current.get(ov.id)
          if (!existingCtrl) {
            const ctrl = ov.mountEffect(map, opacity)
            if (ctrl) {
              overlayControllersRef.current.set(ov.id, ctrl)
            }
          } else {
            existingCtrl.setOpacity?.(opacity)
          }
        }

        const beforeId = getFirstOverlayAnchorLayerId()

        if (ov.source && ov.layers) {
          if (!map.getSource(srcId)) {
            map.addSource(srcId, ov.source)
          }
          for (const l of ov.layers) {
            const dynamicLyrId = `${prefix}-${l.id}`
            if (!map.getLayer(dynamicLyrId)) {
              const def = { ...l, id: dynamicLyrId, source: srcId }
              recordLayerBaseOpacity(def)
              map.addLayer(def, beforeId)
              setLayerOpacityOnMap(def, opacity)
            }
          }
          ensureMountEffect()
          return
        }

        if (typeof ov.style === 'string') {
          const styleUrl = ov.style.trim()
          const isTileUrl =
            styleUrl.includes('{z}') ||
            styleUrl.endsWith('.png') ||
            styleUrl.endsWith('.jpg') ||
            styleUrl.endsWith('.webp')

          if (isTileUrl) {
            if (!map.getSource(srcId)) {
              map.addSource(srcId, {
                type: 'raster',
                tiles: [styleUrl],
                tileSize: 256,
              })
            }
            if (!map.getLayer(lyrId)) {
              map.addLayer(
                {
                  id: lyrId,
                  type: 'raster',
                  source: srcId,
                  paint: { 'raster-opacity': opacity },
                },
                beforeId
              )
            }
          } else if (styleUrl.endsWith('.json') || styleUrl.includes('/style')) {
            const response = await fetch(styleUrl)
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            const styleJson = await response.json()

            if (styleJson.sources) {
              for (const [key, spec] of Object.entries(styleJson.sources)) {
                const sId = `${prefix}-${key}`
                if (!map.getSource(sId)) {
                  map.addSource(sId, spec)
                }
              }
            }

            if (styleJson.layers && Array.isArray(styleJson.layers)) {
              for (const layerDef of styleJson.layers) {
                const lId = `${prefix}-${layerDef.id}`
                if (!map.getLayer(lId)) {
                  const copy = { ...layerDef, id: lId }
                  if (copy.source && styleJson.sources?.[copy.source]) {
                    copy.source = `${prefix}-${copy.source}`
                  }
                  recordLayerBaseOpacity(copy)
                  map.addLayer(copy, beforeId)
                  setLayerOpacityOnMap(copy, opacity)
                }
              }
            }
          } else {
            if (!map.getSource(srcId)) {
              map.addSource(srcId, {
                type: 'raster',
                tiles: [styleUrl],
                tileSize: 256,
              })
            }
            if (!map.getLayer(lyrId)) {
              map.addLayer(
                {
                  id: lyrId,
                  type: 'raster',
                  source: srcId,
                  paint: { 'raster-opacity': opacity },
                },
                beforeId
              )
            }
          }
          return
        }

        if (ov.style && typeof ov.style === 'object') {
          const spec = ov.style
          if (spec.sources) {
            for (const [key, sSpec] of Object.entries(spec.sources)) {
              const sId = `${prefix}-${key}`
              if (!map.getSource(sId)) {
                map.addSource(sId, sSpec)
              }
            }
          }
          if (spec.layers && Array.isArray(spec.layers)) {
            for (const layerDef of spec.layers) {
              const lId = `${prefix}-${layerDef.id}`
              if (!map.getLayer(lId)) {
                const copy = { ...layerDef, id: lId }
                if (copy.source && spec.sources?.[copy.source]) {
                  copy.source = `${prefix}-${copy.source}`
                }
                recordLayerBaseOpacity(copy)
                map.addLayer(copy, beforeId)
                setLayerOpacityOnMap(copy, opacity)
              }
            }
          }
          ensureMountEffect()
        }
      } catch (err) {
        console.error(`Failed to load overlay "${ov.name}":`, err)
        toast.error(`Failed to load overlay: ${ov.name}`)
      }
    },
    [
      map,
      isMapStyleReady,
      setLayerOpacityOnMap,
      getFirstOverlayAnchorLayerId,
      recordLayerBaseOpacity,
    ]
  )

  const removeOverlay = useCallback(
    (ovId) => {
      const ctrl = overlayControllersRef.current.get(ovId)
      if (ctrl) {
        ctrl.destroy?.()
        overlayControllersRef.current.delete(ovId)
      }

      if (!isMapStyleReady()) return
      const prefix = `mlt-ovl-${ovId}`

      try {
        const styleObj = map.getStyle()
        if (styleObj?.layers) {
          for (const l of styleObj.layers) {
            if (l.id.startsWith(prefix) && map.getLayer(l.id)) {
              map.removeLayer(l.id)
            }
          }
        }
        if (styleObj?.sources) {
          for (const s of Object.keys(styleObj.sources)) {
            if (s.startsWith(prefix) && map.getSource(s)) {
              map.removeSource(s)
            }
          }
        }
      } catch (err) {
        console.warn(`Error removing overlay ${ovId}:`, err)
      }
    },
    [map, isMapStyleReady]
  )

  const getFirstForegroundLayerId = useCallback(
    (includeBrightness = false) => {
      if (!isMapStyleReady()) return undefined
      try {
        const styleLayers = map.getStyle()?.layers ?? []
        for (const lyr of styleLayers) {
          if (
            (includeBrightness && lyr.id === BRIGHTNESS_LAYER_ID) ||
            lyr.id.startsWith('ase-') ||
            lyr.id.startsWith('mlt-draw-')
          ) {
            return lyr.id
          }
        }
      } catch {
        return undefined
      }
      return undefined
    },
    [map, isMapStyleReady]
  )

  const ensureLayerBefore = useCallback(
    (layerId: string, beforeId?: string) => {
      if (!beforeId || !isMapStyleReady() || !map.getLayer(layerId) || !map.getLayer(beforeId)) {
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
        // ignore ordering failures during style transitions
      }
    },
    [map, isMapStyleReady]
  )

  const syncBrightnessLayer = useCallback(
    (brightnessValue: number) => {
      if (!isMapStyleReady()) return
      const clamped = Math.max(MIN_BRIGHTNESS, Math.min(MAX_BRIGHTNESS, brightnessValue))
      const darkOpacity = Number(((MAX_BRIGHTNESS - clamped) / 100).toFixed(3))
      const beforeId = getFirstForegroundLayerId(false)

      try {
        if (darkOpacity <= 0.001) {
          if (map.getLayer(BRIGHTNESS_LAYER_ID)) {
            map.setPaintProperty(BRIGHTNESS_LAYER_ID, 'background-opacity', 0)
            map.setLayoutProperty(BRIGHTNESS_LAYER_ID, 'visibility', 'none')
          }
          return
        }

        if (!map.getLayer(BRIGHTNESS_LAYER_ID)) {
          map.addLayer(
            {
              id: BRIGHTNESS_LAYER_ID,
              type: 'background',
              layout: { visibility: 'visible' },
              paint: {
                'background-color': '#000000',
                'background-opacity': darkOpacity,
              },
            },
            beforeId
          )
        } else {
          map.setLayoutProperty(BRIGHTNESS_LAYER_ID, 'visibility', 'visible')
          map.setPaintProperty(BRIGHTNESS_LAYER_ID, 'background-opacity', darkOpacity)
          ensureLayerBefore(BRIGHTNESS_LAYER_ID, beforeId)
        }
      } catch (err) {
        console.warn('Failed to sync map brightness layer:', err)
      }
    },
    [map, isMapStyleReady, getFirstForegroundLayerId, ensureLayerBefore]
  )

  const removeDayNightLayers = useCallback(() => {
    if (!isMapStyleReady()) return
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
  }, [map, isMapStyleReady])

  const syncDayNightLayers = useCallback(
    (enabled: boolean) => {
      if (!isMapStyleReady()) return
      if (!enabled) {
        removeDayNightLayers()
        return
      }

      try {
        const dayNightData = createDayNightGeoJSON(new Date())
        const currentLayerId = String(activeLayerIdRef.current ?? '').toLowerCase()
        const isDarkBasemap =
          currentLayerId.includes('dark') || currentLayerId.includes('blueprint')
        const fillColor = isDarkBasemap ? '#020817' : '#0b2247'
        const lineColor = isDarkBasemap
          ? 'rgba(148, 163, 184, 0.42)'
          : 'rgba(15, 38, 76, 0.34)'
        const beforeId = getFirstForegroundLayerId(true)

        for (const band of DAY_NIGHT_BANDS) {
          const sourceId = `${DAY_NIGHT_PREFIX}${band.id}-source`
          const layerId = `${DAY_NIGHT_PREFIX}${band.id}`
          const bandOpacity = isDarkBasemap ? band.darkOpacity : band.lightOpacity
          const bandGeoJson = dayNightData.bands[band.id]

          const existingSrc = map.getSource(sourceId)
          if (existingSrc && typeof existingSrc.setData === 'function') {
            existingSrc.setData(bandGeoJson)
          } else if (!existingSrc) {
            map.addSource(sourceId, {
              type: 'geojson',
              data: bandGeoJson,
            })
          }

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
            ensureLayerBefore(layerId, beforeId)
          }
        }

        const existingLineSrc = map.getSource(DAY_NIGHT_LINE_SOURCE_ID)
        if (existingLineSrc && typeof existingLineSrc.setData === 'function') {
          existingLineSrc.setData(dayNightData.terminatorLine)
        } else if (!existingLineSrc) {
          map.addSource(DAY_NIGHT_LINE_SOURCE_ID, {
            type: 'geojson',
            data: dayNightData.terminatorLine,
          })
        }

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
          ensureLayerBefore(DAY_NIGHT_LINE_LAYER_ID, beforeId)
        }
      } catch (err) {
        console.warn('Failed to sync day/night layers:', err)
      }
    },
    [map, isMapStyleReady, removeDayNightLayers, getFirstForegroundLayerId, ensureLayerBefore]
  )

  const refreshActiveOverlays = useCallback(() => {
    if (!isMapStyleReady()) return

    for (const ov of effectiveOverlaysRef.current) {
      const isActive = activeOverlayIdsRef.current.includes(ov.id)
      if (isActive) {
        const opacity = overlayOpacitiesRef.current[ov.id] ?? 1
        applyOverlay(ov, opacity)
      } else {
        removeOverlay(ov.id)
      }
    }

    syncDayNightLayers(activeDayNightRef.current)
    syncBrightnessLayer(activeBrightnessRef.current)
  }, [
    isMapStyleReady,
    applyOverlay,
    removeOverlay,
    syncDayNightLayers,
    syncBrightnessLayer,
  ])

  useEffect(() => {
    if (!map) return

    const handleStyleLoad = () => {
      refreshActiveOverlays()
    }

    const handleStyleData = () => {
      if (!isMapStyleReady()) return
      if (activeDayNightRef.current && !map.getLayer(`${DAY_NIGHT_PREFIX}civil`)) {
        syncDayNightLayers(true)
      }
      if (
        activeBrightnessRef.current < MAX_BRIGHTNESS &&
        !map.getLayer(BRIGHTNESS_LAYER_ID)
      ) {
        syncBrightnessLayer(activeBrightnessRef.current)
      }
    }

    if (isMapStyleReady()) {
      refreshActiveOverlays()
    }

    map.on('load', handleStyleLoad)
    map.on('style.load', handleStyleLoad)
    map.on('styledata', handleStyleData)
    return () => {
      map.off('load', handleStyleLoad)
      map.off('style.load', handleStyleLoad)
      map.off('styledata', handleStyleData)
    }
  }, [map, isMapStyleReady, refreshActiveOverlays, syncDayNightLayers, syncBrightnessLayer])

  useEffect(() => {
    if (!map || !isMapStyleReady()) return
    syncBrightnessLayer(activeBrightness)
  }, [map, activeBrightness, activeLayerId, isMapStyleReady, syncBrightnessLayer])

  useEffect(() => {
    if (!map) return
    if (isMapStyleReady()) {
      syncDayNightLayers(activeDayNight)
    }
    if (!activeDayNight) return

    const intervalId = window.setInterval(() => {
      if (isMapStyleReady()) {
        syncDayNightLayers(true)
      }
    }, 60_000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [map, activeDayNight, activeLayerId, isMapStyleReady, syncDayNightLayers])

  const appliedDefaultLayerRef = useRef(false)

  useEffect(() => {
    if (!map || appliedDefaultLayerRef.current || controlledLayerId !== undefined) {
      return
    }
    if (!defaultId) return

    const layerToApply = effectiveLayers.find((l) => l.id === defaultId)
    if (!layerToApply) return

    appliedDefaultLayerRef.current = true

    const applyDefaultStyle = () => {
      try {
        if (map._mltCurrentStyle === layerToApply.style) return
        map._mltCurrentStyle = layerToApply.style
        map._mltActiveLayerId = layerToApply.id
        map.setStyle(layerToApply.style)
      } catch (err) {
        console.warn('Could not apply default basemap style:', err)
      }
    }

    if (map.loaded() || isMapStyleReady()) {
      applyDefaultStyle()
    } else {
      map.once('load', applyDefaultStyle)
    }
  }, [map, defaultId, effectiveLayers, controlledLayerId, isMapStyleReady])

  useEffect(() => {
    if (!map) return

    const handleBasemapChange = (e) => {
      if (e && e.layerId !== undefined) {
        setInternalLayerId(e.layerId)
      }
    }

    const handleOverlayChange = (e) => {
      if (e && e.overlayIds) {
        setInternalOverlayIds(e.overlayIds)
      }
    }

    map.on('mlt:basemapchange', handleBasemapChange)
    map.on('mlt:overlaychange', handleOverlayChange)

    return () => {
      map.off('mlt:basemapchange', handleBasemapChange)
      map.off('mlt:overlaychange', handleOverlayChange)
    }
  }, [map])

  const handleSelectLayer = (selected) => {
    if (!map || selected.id === activeLayerId) return

    if (controlledLayerId === undefined) {
      setInternalLayerId(selected.id)
      try {
        map._mltCurrentStyle = selected.style
        map._mltActiveLayerId = selected.id
        map.setStyle(selected.style)
      } catch (err) {
        console.error('Failed to set map style:', err)
        toast.error(`Failed to switch to ${selected.name}`)
        return
      }
    }

    map.fire('mlt:basemapchange', { layerId: selected.id, layer: selected })
    onLayerChange?.(selected)
    toast.success(`Switched basemap: ${selected.name}`)
  }

  const handleToggleOverlay = (ov) => {
    const isCurrentlyActive = activeOverlayIds.includes(ov.id)
    let nextIds

    if (isCurrentlyActive) {
      nextIds = activeOverlayIds.filter((item) => item !== ov.id)
      activeOverlayIdsRef.current = nextIds
      removeOverlay(ov.id)
      toast.info(`Disabled overlay: ${ov.name}`)
    } else {
      nextIds = [...activeOverlayIds, ov.id]
      activeOverlayIdsRef.current = nextIds
      const opacity = overlayOpacities[ov.id] ?? 1
      applyOverlay(ov, opacity)
      toast.success(`Enabled overlay: ${ov.name}`)
    }

    if (controlledOverlayIds === undefined) {
      setInternalOverlayIds(nextIds)
    }
    if (map) {
      map._mltActiveOverlayIds = nextIds
      map.fire('mlt:overlaychange', { overlayIds: nextIds })
    }
    onOverlayChange?.(nextIds)
  }

  const handleOpacityChange = (ovId, value) => {
    setOverlayOpacities((prev) => ({ ...prev, [ovId]: value }))
    overlayControllersRef.current.get(ovId)?.setOpacity?.(value)

    if (!isMapStyleReady()) return
    const prefix = `mlt-ovl-${ovId}`
    try {
      const styleObj = map.getStyle()
      if (styleObj?.layers) {
        for (const lyr of styleObj.layers) {
          if (lyr.id.startsWith(prefix)) {
            setLayerOpacityOnMap(lyr, value)
          }
        }
      }
    } catch (err) {
      console.warn('Could not update layer opacity:', err)
    }
  }

  const handleBrightnessChange = (nextValue: number) => {
    const clamped = Math.max(
      MIN_BRIGHTNESS,
      Math.min(MAX_BRIGHTNESS, Math.round(nextValue))
    )
    if (controlledBrightness === undefined) {
      setInternalBrightness(clamped)
    }
    if (map) {
      map._mltBrightness = clamped
    }
    syncBrightnessLayer(clamped)
    onBrightnessChange?.(clamped)
  }

  const handleToggleDayNight = () => {
    const next = !activeDayNight
    if (controlledDayNight === undefined) {
      setInternalDayNight(next)
    }
    if (map) {
      map._mltDayNightEnabled = next
    }
    syncDayNightLayers(next)
    onDayNightChange?.(next)
    if (next) {
      toast.success('Day/Night line enabled')
    } else {
      toast.info('Day/Night line disabled')
    }
  }

  const handleClickTrigger = (e) => {
    setAnchorEl(anchorEl ? null : e.currentTarget)
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  const open = Boolean(anchorEl)
  const buttonSize = size ?? (isInAccordion ? 36 : 32)
  const activeFeatureCount =
    activeOverlayIds.length + (activeDayNight ? 1 : 0)
  const brightnessProgress =
    ((activeBrightness - MIN_BRIGHTNESS) / (MAX_BRIGHTNESS - MIN_BRIGHTNESS)) *
    100

  const buttonElement = (
    <button
      id={id}
      type="button"
      className={`mlt-icon-btn ${open ? 'active mlt-icon-btn-active' : ''} ${className}`.trim()}
      style={{
        width: buttonSize,
        height: buttonSize,
        position: 'relative',
        ...(color ? { color } : {}),
        ...(!isStandalone ? style : {}),
      }}
      onClick={handleClickTrigger}
      title={tooltip}
      aria-label={tooltip}
    >
      {icon ?? <LayersIcon size={isInAccordion ? 18 : 16} />}
      {activeFeatureCount > 0 && (
        <span
          className="mlt-button-badge"
          style={{
            position: 'absolute',
            top: 2,
            right: 2,
            background: activeDayNight && activeOverlayIds.length === 0 ? '#f5b400' : '#2563eb',
            color: '#ffffff',
            fontSize: '9px',
            width: 14,
            height: 14,
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            lineHeight: 1,
          }}
        >
          {activeFeatureCount}
        </span>
      )}
    </button>
  )

  const popoverContent = (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={handleClose}
      width={effectiveWidth}
      placement={popoverPlacement}
      backgroundColor={backgroundColor}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          minHeight: 0,
          overflowY: 'auto',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: '4px',
            borderBottom: '1px solid var(--mlt-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <LayersIcon size={16} style={{ color: '#2563eb' }} />
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{title}</span>
          </div>
          <button
            type="button"
            className="mlt-icon-btn"
            style={{ width: 24, height: 24, padding: 0 }}
            onClick={handleClose}
            title="Close"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        {(effectiveOverlays.length > 0 || hasOsmLayers) && (
          <div
            style={{
              display: 'flex',
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.08)'
                : 'rgba(0, 0, 0, 0.05)',
              borderRadius: '8px',
              padding: '2px',
              gap: '2px',
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('layers')}
              style={{
                flex: 1,
                padding: '5px 6px',
                fontSize: '0.73rem',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                backgroundColor:
                  activeTab === 'layers' ? '#ffffff' : 'transparent',
                color:
                  activeTab === 'layers'
                    ? '#1d1d1f'
                    : isDark
                    ? '#cbd5e1'
                    : 'var(--mlt-text-muted)',
                boxShadow:
                  activeTab === 'layers' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              Base Maps ({effectiveLayers.length})
            </button>
            {effectiveOverlays.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('overlays')}
                style={{
                  flex: 1,
                  padding: '5px 6px',
                  fontSize: '0.73rem',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  backgroundColor:
                    activeTab === 'overlays' ? '#ffffff' : 'transparent',
                  color:
                    activeTab === 'overlays'
                      ? '#1d1d1f'
                      : isDark
                      ? '#cbd5e1'
                      : 'var(--mlt-text-muted)',
                  boxShadow:
                    activeTab === 'overlays'
                      ? '0 1px 3px rgba(0,0,0,0.1)'
                      : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                Overlays ({activeOverlayIds.length}/{effectiveOverlays.length})
              </button>
            )}
            {hasOsmLayers && (
              <button
                type="button"
                onClick={() => setActiveTab('osm-layers')}
                style={{
                  flex: 1,
                  padding: '5px 6px',
                  fontSize: '0.73rem',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  backgroundColor:
                    activeTab === 'osm-layers' ? '#ffffff' : 'transparent',
                  color:
                    activeTab === 'osm-layers'
                      ? '#1d1d1f'
                      : isDark
                      ? '#cbd5e1'
                      : 'var(--mlt-text-muted)',
                  boxShadow:
                    activeTab === 'osm-layers'
                      ? '0 1px 3px rgba(0,0,0,0.1)'
                      : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                OSM Layers ({visibleOsmCount}/{osmLayerItems.length})
              </button>
            )}
          </div>
        )}

        {(activeTab === 'layers' ||
          (effectiveOverlays.length === 0 && !hasOsmLayers)) && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  effectiveLayers.length === 3 ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)',
                gap: '7px',
              }}
            >
              {effectiveLayers.map((l) => {
                const isCurrent = l.id === activeLayerId
                const isDarkCard =
                  l.id.toLowerCase().includes('dark') ||
                  l.id.toLowerCase().includes('blueprint')

                return (
                  <div
                    key={l.id}
                    className={`mlt-basemap-card ${isCurrent ? 'active' : ''}`}
                    onClick={() => handleSelectLayer(l)}
                    style={{
                      position: 'relative',
                      borderRadius: '8px',
                      padding: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '5px',
                      border: isCurrent
                        ? '2px solid #2563eb'
                        : '1px solid var(--mlt-border)',
                      backgroundColor: isCurrent
                        ? 'rgba(37, 99, 235, 0.08)'
                        : 'rgba(0, 0, 0, 0.02)',
                      transition: 'all 0.15s ease',
                      boxShadow: isCurrent
                        ? '0 2px 8px rgba(37, 99, 235, 0.15)'
                        : 'none',
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        height: 46,
                        borderRadius: '5px',
                        background: l.thumbnail
                          ? `url(${l.thumbnail}) center/cover no-repeat`
                          : l.previewBg
                          ? l.previewBg
                          : isDarkCard
                          ? 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)'
                          : 'linear-gradient(135deg, #e2e8f0 0%, #f8fafc 100%)',
                        position: 'relative',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1px solid rgba(0,0,0,0.06)',
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          opacity: 0.2,
                          backgroundImage:
                            'linear-gradient(to right, #888 1px, transparent 1px), linear-gradient(to bottom, #888 1px, transparent 1px)',
                          backgroundSize: '12px 12px',
                        }}
                      />
                      {l.icon ? (
                        l.icon
                      ) : (
                        <LayersIcon
                          size={16}
                          style={{
                            color: isDarkCard ? '#94a3b8' : '#64748b',
                            position: 'relative',
                          }}
                        />
                      )}

                      {isCurrent && (
                        <div
                          style={{
                            position: 'absolute',
                            top: 4,
                            right: 4,
                            backgroundColor: '#2563eb',
                            borderRadius: '50%',
                            width: 15,
                            height: 15,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#ffffff',
                          }}
                        >
                          <CheckIcon size={9} strokeWidth={3} />
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        fontSize: '0.73rem',
                        fontWeight: isCurrent ? 700 : 500,
                        color: isCurrent ? activeAccentColor : 'var(--mlt-text)',
                        textAlign: 'center',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {l.name}
                    </div>
                  </div>
                )
              })}
            </div>

            {showBrightnessControl && (
              <>
                <div className="mlt-popover-divider" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        color: 'var(--mlt-text)',
                      }}
                    >
                      Brightness
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBrightnessChange(MAX_BRIGHTNESS)}
                      title={
                        activeBrightness < MAX_BRIGHTNESS
                          ? 'Click to reset brightness to 100%'
                          : 'Map brightness'
                      }
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: '1px 4px',
                        borderRadius: '4px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                        color:
                          activeBrightness < MAX_BRIGHTNESS
                            ? '#f5b400'
                            : 'var(--mlt-text-muted)',
                        cursor:
                          activeBrightness < MAX_BRIGHTNESS ? 'pointer' : 'default',
                      }}
                    >
                      {activeBrightness}%
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <button
                      type="button"
                      className="mlt-brightness-icon-btn"
                      onClick={() =>
                        handleBrightnessChange(
                          Math.max(MIN_BRIGHTNESS, activeBrightness - 15)
                        )
                      }
                      title="Darker map"
                      aria-label="Decrease map brightness"
                    >
                      <DimSunIcon size={18} />
                    </button>

                    <input
                      type="range"
                      min={MIN_BRIGHTNESS}
                      max={MAX_BRIGHTNESS}
                      step={1}
                      value={activeBrightness}
                      onChange={(e) =>
                        handleBrightnessChange(Number(e.target.value))
                      }
                      className="mlt-brightness-slider"
                      aria-label="Map brightness"
                      style={{
                        background: `linear-gradient(to right, #f5b400 0%, #f5b400 ${brightnessProgress}%, ${
                          isDark ? 'rgba(255, 255, 255, 0.22)' : '#9ca3af'
                        } ${brightnessProgress}%, ${
                          isDark ? 'rgba(255, 255, 255, 0.22)' : '#9ca3af'
                        } 100%)`,
                      }}
                    />

                    <button
                      type="button"
                      className="mlt-brightness-icon-btn"
                      onClick={() => handleBrightnessChange(MAX_BRIGHTNESS)}
                      title="Full brightness (100%)"
                      aria-label="Reset map brightness to full"
                    >
                      <BrightSunIcon size={18} />
                    </button>
                  </div>
                </div>
              </>
            )}

            {showDayNightControl && (
              <>
                <div className="mlt-popover-divider" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      color: 'var(--mlt-text-muted)',
                    }}
                  >
                    DAY/NIGHT LINE
                  </span>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <button
                      type="button"
                      className={`mlt-daynight-card ${activeDayNight ? 'is-on' : ''}`}
                      onClick={handleToggleDayNight}
                      aria-pressed={activeDayNight}
                      title={
                        activeDayNight
                          ? 'Turn off Day/Night line'
                          : 'Turn on Day/Night line'
                      }
                    >
                      <span className="mlt-daynight-preview">
                        <DayNightPreviewSvg enabled={activeDayNight} />
                      </span>
                      <span className="mlt-daynight-status">
                        {activeDayNight ? 'On' : 'Off'}
                      </span>
                    </button>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        minWidth: 0,
                      }}
                    >
                      <span
                        style={{
                          fontSize: '0.78rem',
                          lineHeight: 1.4,
                          color: 'var(--mlt-text-secondary)',
                        }}
                      >
                        See where it is day and night on the map at a glance
                      </span>
                      {activeDayNight && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '0.68rem',
                            fontWeight: 600,
                            color: '#f5b400',
                          }}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: '#f5b400',
                              flexShrink: 0,
                            }}
                          />
                          Live UTC terminator
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'overlays' && effectiveOverlays.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '7px',
              maxHeight: 340,
              overflowY: 'auto',
              paddingRight: '2px',
            }}
          >
            {effectiveOverlays.map((ov) => {
              const isChecked = activeOverlayIds.includes(ov.id)
              const opacity = overlayOpacities[ov.id] ?? 1

              return (
                <div
                  key={ov.id}
                  className={`mlt-overlay-row ${isChecked ? 'active' : ''}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    padding: '8px',
                    borderRadius: '8px',
                    border: isChecked
                      ? '1px solid rgba(37, 99, 235, 0.4)'
                      : '1px solid var(--mlt-border)',
                    backgroundColor: isChecked
                      ? 'rgba(37, 99, 235, 0.04)'
                      : 'transparent',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                    }}
                    onClick={() => handleToggleOverlay(ov)}
                  >
                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                    >
                      {ov.icon}
                      <div>
                        <div
                          style={{
                            fontSize: '0.82rem',
                            fontWeight: isChecked ? 600 : 500,
                            color: isChecked
                              ? isDark
                                ? '#f8fafc'
                                : '#2563eb'
                              : 'var(--mlt-text)',
                          }}
                        >
                          {ov.name}
                        </div>
                        {ov.description && (
                          <div
                            style={{
                              fontSize: '0.7rem',
                              color: isDark
                                ? 'rgba(226, 232, 240, 0.72)'
                                : 'var(--mlt-text-muted)',
                            }}
                          >
                            {ov.description}
                          </div>
                        )}
                      </div>
                    </div>

                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}}
                      style={{
                        cursor: 'pointer',
                        accentColor: '#2563eb',
                        width: 16,
                        height: 16,
                      }}
                    />
                  </div>

                  {isChecked && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        paddingTop: '5px',
                        borderTop: '1px dashed var(--mlt-border)',
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {Array.isArray(ov.legend) && ov.legend.length > 0 && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '6px',
                          }}
                        >
                          {ov.legend.map((stop, idx) => (
                            <span
                              key={`${ov.id}-leg-${idx}`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '0.66rem',
                                color: isDark
                                  ? 'rgba(226, 232, 240, 0.82)'
                                  : 'var(--mlt-text-muted)',
                              }}
                            >
                              <span
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '2px',
                                  backgroundColor: stop.color,
                                  border: '1px solid rgba(255,255,255,0.22)',
                                  flexShrink: 0,
                                }}
                              />
                              {stop.label}
                            </span>
                          ))}
                        </div>
                      )}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.7rem',
                            color: 'var(--mlt-text-muted)',
                            minWidth: 42,
                          }}
                        >
                          Opacity:
                        </span>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={opacity}
                          onChange={(e) =>
                            handleOpacityChange(ov.id, parseFloat(e.target.value))
                          }
                          style={{
                            flex: 1,
                            cursor: 'pointer',
                            accentColor: '#2563eb',
                            height: '4px',
                          }}
                        />
                        <span
                          style={{
                            fontSize: '0.7rem',
                            color: 'var(--mlt-text-muted)',
                            minWidth: 32,
                            textAlign: 'right',
                          }}
                        >
                          {Math.round(opacity * 100)}%
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
        {activeTab === 'osm-layers' && hasOsmLayers && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <input
                type="text"
                className="mlt-input"
                placeholder="Search OSM layers..."
                value={osmQuery}
                onChange={(e) => setOsmQuery(e.target.value)}
                style={{ flex: 1, padding: '5px 9px', fontSize: '0.78rem' }}
              />
              <button
                type="button"
                className="mlt-btn mlt-btn-secondary"
                onClick={() => setAllOsmLayers(!allOsmVisible)}
                style={{
                  fontSize: '0.72rem',
                  padding: '5px 8px',
                  whiteSpace: 'nowrap',
                }}
              >
                {allOsmVisible ? 'Hide All' : 'Show All'}
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
                maxHeight: 240,
                overflowY: 'auto',
              }}
            >
              {filteredOsmItems.length === 0 ? (
                <div
                  style={{
                    fontSize: '0.78rem',
                    color: 'var(--mlt-text-muted)',
                    textAlign: 'center',
                    padding: '12px 0',
                  }}
                >
                  No layers matching &ldquo;{osmQuery}&rdquo;
                </div>
              ) : (
                filteredOsmItems.map((item) => {
                  const isVisible = effectiveOsmLayers[item.key] !== false
                  return (
                    <div
                      key={item.key}
                      onClick={() => toggleOsmLayer(item.key)}
                      className={`mlt-overlay-row ${isVisible ? 'active' : ''}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '6px 8px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        border: isVisible
                          ? '1px solid rgba(37, 99, 235, 0.4)'
                          : '1px solid var(--mlt-border)',
                        backgroundColor: isVisible
                          ? 'rgba(37, 99, 235, 0.05)'
                          : 'transparent',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '1px',
                          minWidth: 0,
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.8rem',
                            fontWeight: isVisible ? 600 : 500,
                            color: isVisible
                              ? 'var(--mlt-text)'
                              : 'var(--mlt-text-muted)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {item.name}
                        </span>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            color: isDark
                              ? 'rgba(226, 232, 240, 0.72)'
                              : 'var(--mlt-text-muted)',
                          }}
                        >
                          {item.source}
                        </span>
                      </div>

                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          color: isVisible
                            ? activeAccentColor
                            : 'var(--mlt-text-muted)',
                          flexShrink: 0,
                          marginLeft: '8px',
                        }}
                      >
                        {isVisible ? (
                          <EyeIcon size={16} />
                        ) : (
                          <EyeOffIcon size={16} />
                        )}
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )}
      </div>
    </Popover>
  )

  if (isStandalone) {
    return (
      <>
        <MapControlBox position={position ?? 'bottom-right'} margin={margin}>
          <div
            className={`mlt-panel mlt-view-control ${isDark ? 'mlt-dark' : ''}`.trim()}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '4px',
              width: 'fit-content',
              ...(backgroundColor ? { background: backgroundColor } : {}),
              ...style,
            }}
          >
            {buttonElement}
          </div>
        </MapControlBox>
        {popoverContent}
      </>
    )
  }

  return (
    <>
      {buttonElement}
      {popoverContent}
    </>
  )
}

export default BasemapSwitcher
