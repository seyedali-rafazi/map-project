import { useState, useEffect, useRef, useCallback } from 'react'
import { useMapInstance } from '../../context/MapInstanceContext'
import { useExclusiveTool, useMapTool } from '../../context/MapToolContext'
import { useLayerVisibility } from '../../context/LayerVisibilityContext'
import { useDrawLayers } from '../../context/DrawLayersContext'
import {
  calculateDistanceKm,
  createGeoJSONCircle,
} from '../../utils/geoCalculations'
import { copyToClipboard } from '../../utils/exportUtils'
import { Modal } from '../ui/Modal'
import { CircleIcon, TrashIcon, CopyIcon } from '../ui/Icons'
import ExtraActionButtons from '../ui/ExtraActionButtons'
import { toast } from '../../context/ToastContext'

const initialCircleState = {
  id: '',
  name: '',
  center: [0, 0],
  radiusKm: 1,
  fillColor: '#007aff',
  fillOpacity: 30,
  outlineColor: '#0051a8',
}

export function DrawCircleControl({ config, extraActions: propExtraActions }: any) {
  const [isCircleMode, setIsCircleMode] = useExclusiveTool('circle')
  const {
    onDrawEnd,
    onDrawDelete,
    afterDrawMode,
    extraActions: contextExtraActions,
  } = useMapTool()
  const { isToolVisible } = useLayerVisibility()
  const { addDrawnLayer, removeDrawnLayer, drawnLayers, isEraserMode } =
    useDrawLayers()
  const isEraserModeRef = useRef(isEraserMode)
  isEraserModeRef.current = isEraserMode

  const map = useMapInstance()

  const [open, setOpen] = useState(false)
  const [circleData, setCircleData] = useState<any>(initialCircleState)

  const circleDataRef = useRef([])
  const activeCenterRef = useRef(null)
  const isCircleModeRef = useRef(isCircleMode)

  useEffect(() => {
    circleDataRef.current = drawnLayers
      .filter((l) => l.tool === 'circle')
      .map((l) => ({
        id: l.id,
        name: l.name,
        center: l.coordinates || l.properties?.center || [0, 0],
        radiusKm: l.properties?.radiusKm || l.metrics?.radiusKm || 1,
        fillColor: l.properties?.fillColor || '#007aff',
        fillOpacity: Math.round((l.properties?.fillOpacity ?? 0.3) * 100),
        outlineColor: l.properties?.outlineColor || '#0051a8',
        areaSqKm: l.metrics?.areaSqKm,
      }))
  }, [drawnLayers])

  const mergedActions =
    propExtraActions || config?.extraActions || contextExtraActions

  const isMapReady = useCallback(() => {
    if (!map) return false
    try {
      const s = map.getStyle()
      return Boolean(s && s.layers)
    } catch {
      return false
    }
  }, [map])

  const initMapLayers = useCallback(() => {
    if (!isMapReady()) return

    if (!map.getSource('custom-circle-source')) {
      map.addSource('custom-circle-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('custom-circle-fill')) {
      map.addLayer({
        id: 'custom-circle-fill',
        type: 'fill',
        source: 'custom-circle-source',
        layout: {
          visibility: isToolVisible('circle') ? 'visible' : 'none',
        },
        paint: {
          'fill-color': ['get', 'fillColor'],
          'fill-opacity': ['get', 'fillOpacity'],
        },
      })
    }

    if (!map.getLayer('custom-circle-outline')) {
      map.addLayer({
        id: 'custom-circle-outline',
        type: 'line',
        source: 'custom-circle-source',
        layout: {
          visibility: isToolVisible('circle') ? 'visible' : 'none',
        },
        paint: {
          'line-color': ['get', 'outlineColor'],
          'line-width': 2.5,
        },
      })
    }
  }, [map, isToolVisible, isMapReady])

  const updateSourceData = useCallback(
    (draftCircle) => {
      if (!map) return
      initMapLayers()

      const source = map.getSource('custom-circle-source')
      if (!source) return

      const features = []
      if (draftCircle && draftCircle.center) {
        features.push({
          type: 'Feature',
          properties: {
            id: draftCircle.id || 'draft-circle',
            name: draftCircle.name || 'Draft Circle',
            fillColor: draftCircle.fillColor || '#007aff',
            fillOpacity: (draftCircle.fillOpacity ?? 30) / 100,
            outlineColor: draftCircle.outlineColor || '#007aff',
          },
          geometry: {
            type: 'Polygon',
            coordinates: [
              createGeoJSONCircle(draftCircle.center, draftCircle.radiusKm || 1),
            ],
          },
        })
      }

      source.setData({ type: 'FeatureCollection', features })
      try {
        map.triggerRepaint()
      } catch {
        // ignore
      }
    },
    [map, initMapLayers]
  )

  useEffect(() => {
    isCircleModeRef.current = isCircleMode
    if (map && map.getCanvas()) {
      map.getCanvas().style.cursor = isCircleMode ? 'crosshair' : ''
    }

    if (!isCircleMode) {
      activeCenterRef.current = null
      if (!open) {
        updateSourceData(null)
      }
    }
  }, [isCircleMode, map, updateSourceData, open])

  useEffect(() => {
    if (!map) return

    const onStyleLoad = () => {
      initMapLayers()
      updateSourceData(null)
    }

    if (isMapReady()) initMapLayers()
    map.on('style.load', onStyleLoad)
    map.on('load', onStyleLoad)

    const handleMapClick = (e) => {
      if (isEraserModeRef.current) return

      const layersToCheck = [
        map.getLayer('custom-draw-shapes-fill')
          ? 'custom-draw-shapes-fill'
          : null,
        map.getLayer('custom-circle-fill') ? 'custom-circle-fill' : null,
      ].filter(Boolean)

      if (!isCircleModeRef.current && layersToCheck.length > 0) {
        const features = map.queryRenderedFeatures(e.point, {
          layers: layersToCheck,
        })
        if (features.length > 0) {
          const clickedId = features[0].properties?.id
          const circle = circleDataRef.current.find((c) => c.id === clickedId)
          if (circle) {
            e.preventDefault()
            setCircleData(circle)
            setOpen(true)
            return
          }
        }
      }

      if (isCircleModeRef.current) {
        const point = [
          parseFloat(e.lngLat.lng.toFixed(5)),
          parseFloat(e.lngLat.lat.toFixed(5)),
        ]

        if (!activeCenterRef.current) {
          activeCenterRef.current = point
          toast.info('Move cursor and click to set circle radius')
        } else {
          const center = activeCenterRef.current
          const radiusKm = parseFloat(
            calculateDistanceKm(center, point).toFixed(2)
          )
          const effectiveRadius = Math.max(0.05, radiusKm)
          const areaSqKm = parseFloat(
            (Math.PI * effectiveRadius * effectiveRadius).toFixed(2)
          )

          const newCircle = {
            ...initialCircleState,
            id: `circle-${Date.now()}`,
            name: `Circle ${circleDataRef.current.length + 1}`,
            center,
            radiusKm: effectiveRadius,
            areaSqKm,
          }

          if (afterDrawMode === 'auto-save') {
            const circlePolygon = createGeoJSONCircle(
              newCircle.center,
              newCircle.radiusKm
            )
            const feature = {
              type: 'Feature',
              geometry: { type: 'Polygon', coordinates: [circlePolygon] },
              properties: { id: newCircle.id, name: newCircle.name },
            }
            addDrawnLayer({
              id: newCircle.id,
              name: newCircle.name,
              tool: 'circle',
              visible: true,
              coordinates: newCircle.center,
              metrics: {
                radiusKm: newCircle.radiusKm,
                areaSqKm: newCircle.areaSqKm,
              },
              properties: {
                id: newCircle.id,
                name: newCircle.name,
                fillColor: newCircle.fillColor,
                fillOpacity: newCircle.fillOpacity / 100,
                outlineColor: newCircle.outlineColor,
                center: newCircle.center,
                radiusKm: newCircle.radiusKm,
              },
              feature,
              createdAt: Date.now(),
            })
            updateSourceData(null)
            onDrawEnd?.({
              id: newCircle.id,
              tool: 'circle',
              feature,
              coordinates: newCircle.center,
              properties: { ...newCircle },
              metrics: {
                radiusKm: newCircle.radiusKm,
                areaSqKm: newCircle.areaSqKm,
              },
            })
            toast.success(`Circle created (radius ${newCircle.radiusKm} km)`)
          } else {
            setCircleData(newCircle)
            setOpen(true)
            updateSourceData(newCircle)
          }

          activeCenterRef.current = null
          setIsCircleMode(false)
        }
      }
    }

    const handleMouseMove = (e) => {
      if (!isCircleModeRef.current || !activeCenterRef.current) return
      const hoverPt = [e.lngLat.lng, e.lngLat.lat]
      const radiusKm = Math.max(
        0.05,
        calculateDistanceKm(activeCenterRef.current, hoverPt)
      )
      updateSourceData({
        ...initialCircleState,
        id: 'draft-circle',
        center: activeCenterRef.current,
        radiusKm,
      })
    }

    map.on('click', handleMapClick)
    map.on('mousemove', handleMouseMove)

    return () => {
      map.off('style.load', onStyleLoad)
      map.off('load', onStyleLoad)
      map.off('click', handleMapClick)
      map.off('mousemove', handleMouseMove)
    }
  }, [
    map,
    initMapLayers,
    updateSourceData,
    setIsCircleMode,
    afterDrawMode,
    onDrawEnd,
    addDrawnLayer,
    isMapReady,
  ])

  const handleCloseModal = () => {
    setOpen(false)
    updateSourceData(null)
  }

  const handlePropertyChange = (updates) => {
    setCircleData((prev) => {
      const next = { ...prev, ...updates }
      if (!drawnLayers.some((l) => l.id === next.id)) {
        updateSourceData(next)
      }
      return next
    })
  }

  const handleSave = () => {
    const circlePolygon = createGeoJSONCircle(
      circleData.center,
      circleData.radiusKm
    )
    const feature = {
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [circlePolygon] },
      properties: { id: circleData.id, name: circleData.name },
    }

    addDrawnLayer({
      id: circleData.id,
      name: circleData.name,
      tool: 'circle',
      visible: true,
      coordinates: circleData.center,
      metrics: { radiusKm: circleData.radiusKm, areaSqKm: circleData.areaSqKm },
      properties: {
        id: circleData.id,
        name: circleData.name,
        fillColor: circleData.fillColor,
        fillOpacity: circleData.fillOpacity / 100,
        outlineColor: circleData.outlineColor,
        center: circleData.center,
        radiusKm: circleData.radiusKm,
      },
      feature,
      createdAt: Date.now(),
    })

    updateSourceData(null)

    onDrawEnd?.({
      id: circleData.id,
      tool: 'circle',
      feature,
      coordinates: circleData.center,
      properties: { ...circleData },
      metrics: { radiusKm: circleData.radiusKm, areaSqKm: circleData.areaSqKm },
    })

    setOpen(false)
    toast.success('Circle saved')
  }

  const handleDelete = () => {
    removeDrawnLayer(circleData.id)
    updateSourceData(null)
    onDrawDelete?.({ id: circleData.id, tool: 'circle' })
    setOpen(false)
    toast.info('Circle deleted')
  }

  const isExisting = circleDataRef.current.some((c) => c.id === circleData.id)

  return (
    <>
      <button
        type="button"
        className={`mlt-icon-btn ${isCircleMode ? 'mlt-icon-btn-active' : ''}`}
        onClick={() => setIsCircleMode(!isCircleMode)}
        title={
          isCircleMode
            ? 'Click center, then move mouse and click to set radius'
            : 'Draw Custom Circle'
        }
      >
        <CircleIcon size={18} />
      </button>

      <Modal
        open={open}
        onClose={handleCloseModal}
        title={isExisting ? 'Edit Circle' : 'New Circle'}
        footer={
          <>
            {isExisting && (
              <button
                type="button"
                className="mlt-btn mlt-btn-danger"
                onClick={handleDelete}
                style={{ marginRight: 'auto' }}
              >
                <TrashIcon size={14} /> Delete
              </button>
            )}
            <button
              type="button"
              className="mlt-btn mlt-btn-secondary"
              onClick={handleCloseModal}
            >
              Cancel
            </button>
            <button
              type="button"
              className="mlt-btn mlt-btn-primary"
              onClick={handleSave}
            >
              Save
            </button>
          </>
        }
      >
        <div className="mlt-form-group">
          <label className="mlt-form-label">Name / Label</label>
          <input
            type="text"
            className="mlt-input"
            value={circleData.name}
            onChange={(e) => handlePropertyChange({ name: e.target.value })}
            placeholder="e.g. Coverage Zone"
          />
        </div>

        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#2563eb' }}>
          Radius: {circleData.radiusKm} km | Area: {circleData.areaSqKm} km²
        </div>

        <div className="mlt-form-group">
          <label className="mlt-form-label">
            Radius ({circleData.radiusKm} km)
          </label>
          <input
            type="range"
            className="mlt-slider"
            min={0.1}
            max={250}
            step={0.1}
            value={circleData.radiusKm}
            onChange={(e) => {
              const r = Number(e.target.value)
              handlePropertyChange({
                radiusKm: r,
                areaSqKm: parseFloat((Math.PI * r * r).toFixed(2)),
              })
            }}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            alignItems: 'center',
          }}
        >
          <div className="mlt-form-group">
            <label className="mlt-form-label">Fill Color</label>
            <input
              type="color"
              className="mlt-color-picker"
              value={circleData.fillColor}
              onChange={(e) =>
                handlePropertyChange({ fillColor: e.target.value })
              }
            />
          </div>

          <div className="mlt-form-group">
            <label className="mlt-form-label">Outline Color</label>
            <input
              type="color"
              className="mlt-color-picker"
              value={circleData.outlineColor}
              onChange={(e) =>
                handlePropertyChange({ outlineColor: e.target.value })
              }
            />
          </div>
        </div>

        <div className="mlt-form-group">
          <label className="mlt-form-label">
            Fill Opacity ({circleData.fillOpacity}%)
          </label>
          <input
            type="range"
            className="mlt-slider"
            min={5}
            max={100}
            value={circleData.fillOpacity}
            onChange={(e) =>
              handlePropertyChange({ fillOpacity: Number(e.target.value) })
            }
          />
        </div>

        <div
          style={{
            marginTop: '8px',
            borderTop: '1px solid var(--mlt-border)',
            paddingTop: '12px',
          }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--mlt-text-muted)',
              marginBottom: '8px',
            }}
          >
            Quick Actions:
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="mlt-btn mlt-btn-sm mlt-btn-outlined"
              onClick={() => {
                copyToClipboard(
                  JSON.stringify({
                    type: 'Feature',
                    geometry: {
                      type: 'Polygon',
                      coordinates: [
                        createGeoJSONCircle(
                          circleData.center,
                          circleData.radiusKm
                        ),
                      ],
                    },
                    properties: {
                      name: circleData.name,
                      radiusKm: circleData.radiusKm,
                      areaSqKm: circleData.areaSqKm,
                    },
                  })
                )
                toast.success('Copied Circle GeoJSON')
              }}
            >
              <CopyIcon size={13} /> Copy GeoJSON
            </button>
          </div>

          <ExtraActionButtons
            actions={mergedActions}
            context={{
              tool: 'circle',
              feature: {
                type: 'Feature',
                geometry: {
                  type: 'Polygon',
                  coordinates: [
                    createGeoJSONCircle(circleData.center, circleData.radiusKm),
                  ],
                },
                properties: { ...circleData },
              },
              coordinates: circleData.center,
              properties: { ...circleData },
              metrics: {
                radiusKm: circleData.radiusKm,
                areaSqKm: circleData.areaSqKm,
              },
              map,
              closeModal: () => setOpen(false),
            }}
          />
        </div>
      </Modal>
    </>
  )
}

export default DrawCircleControl
