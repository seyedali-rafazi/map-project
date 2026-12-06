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

  const setLayerOpacityOnMap = useCallback(
    (lyr, opacity) => {
      if (!map || !map.getLayer(lyr.id)) return
      try {
        if (lyr.type === 'raster') {
          map.setPaintProperty(lyr.id, 'raster-opacity', opacity)
        } else if (lyr.type === 'line') {
          map.setPaintProperty(lyr.id, 'line-opacity', opacity)
        } else if (lyr.type === 'fill') {
          map.setPaintProperty(lyr.id, 'fill-opacity', opacity)
        } else if (lyr.type === 'circle') {
          map.setPaintProperty(lyr.id, 'circle-opacity', opacity)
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
        if (ov.source && ov.layers) {
          if (!map.getSource(srcId)) {
            map.addSource(srcId, ov.source)
          }
          for (const l of ov.layers) {
            const dynamicLyrId = `${prefix}-${l.id}`
            if (!map.getLayer(dynamicLyrId)) {
              const def = { ...l, id: dynamicLyrId, source: srcId }
              map.addLayer(def)
              setLayerOpacityOnMap(def, opacity)
            }
          }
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
              map.addLayer({
                id: lyrId,
                type: 'raster',
                source: srcId,
                paint: { 'raster-opacity': opacity },
              })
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
                  map.addLayer(copy)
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
              map.addLayer({
                id: lyrId,
                type: 'raster',
                source: srcId,
                paint: { 'raster-opacity': opacity },
              })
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
                map.addLayer(copy)
              }
            }
          }
        }
      } catch (err) {
        console.error(`Failed to load overlay "${ov.name}":`, err)
        toast.error(`Failed to load overlay: ${ov.name}`)
      }
    },
    [map, isMapStyleReady, setLayerOpacityOnMap]
  )

  const removeOverlay = useCallback(
    (ovId) => {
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
  }, [isMapStyleReady, applyOverlay, removeOverlay])

  useEffect(() => {
    if (!map) return

    const handleStyleLoad = () => {
      refreshActiveOverlays()
    }

    if (isMapStyleReady()) {
      refreshActiveOverlays()
    }

    map.on('style.load', handleStyleLoad)
    return () => {
      map.off('style.load', handleStyleLoad)
    }
  }, [map, isMapStyleReady, refreshActiveOverlays])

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
      removeOverlay(ov.id)
      toast.info(`Disabled overlay: ${ov.name}`)
    } else {
      nextIds = [...activeOverlayIds, ov.id]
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

  const handleClickTrigger = (e) => {
    setAnchorEl(anchorEl ? null : e.currentTarget)
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  const open = Boolean(anchorEl)
  const buttonSize = size ?? (isInAccordion ? 36 : 32)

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
      {activeOverlayIds.length > 0 && (
        <span
          className="mlt-button-badge"
          style={{
            position: 'absolute',
            top: 2,
            right: 2,
            background: '#2563eb',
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
          {activeOverlayIds.length}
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
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '8px',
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
                      padding: '8px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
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
                        height: 52,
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
                          size={18}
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
                            width: 16,
                            height: 16,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#ffffff',
                          }}
                        >
                          <CheckIcon size={10} strokeWidth={3} />
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        fontSize: '0.78rem',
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
          </div>
        )}

        {activeTab === 'overlays' && effectiveOverlays.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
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
                        alignItems: 'center',
                        gap: '8px',
                        paddingTop: '4px',
                        borderTop: '1px dashed var(--mlt-border)',
                      }}
                      onClick={(e) => e.stopPropagation()}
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
