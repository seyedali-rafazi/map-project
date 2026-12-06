import { useState, useEffect, useRef, useCallback } from 'react'
import { useMapInstance } from '../../context/MapInstanceContext'
import { useExclusiveTool, useMapTool } from '../../context/MapToolContext'
import { useLayerVisibility } from '../../context/LayerVisibilityContext'
import { useDrawLayers } from '../../context/DrawLayersContext'
import { calculateLineDistanceKm } from '../../utils/geoCalculations'
import { Popover } from '../ui/Popover'
import { FreehandIcon, TrashIcon } from '../ui/Icons'
import ExtraActionButtons from '../ui/ExtraActionButtons'
import { toast } from '../../context/ToastContext'

export function FreeDrawControl({ config, extraActions: propExtraActions }) {
  const [isDrawingMode, setIsDrawingMode] = useExclusiveTool('freedraw')
  const { onDrawEnd, extraActions: contextExtraActions } = useMapTool()
  const { isToolVisible } = useLayerVisibility()
  const { addDrawnLayer, removeDrawnLayer, drawnLayers } = useDrawLayers()

  const map = useMapInstance()

  const [lineColor, setLineColor] = useState('#ff2d55')
  const [lineWidth, setLineWidth] = useState(4)
  const [settingsAnchor, setSettingsAnchor] = useState(null)

  const isMouseDownRef = useRef(false)
  const currentCoordsRef = useRef([])
  const featuresRef = useRef([])

  useEffect(() => {
    featuresRef.current = drawnLayers
      .filter((l) => l.tool === 'freedraw')
      .map((l) => l.feature)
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

    if (!map.getSource('custom-freedraw-source')) {
      map.addSource('custom-freedraw-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: featuresRef.current },
      })
    }

    if (!map.getLayer('custom-freedraw-layer')) {
      map.addLayer({
        id: 'custom-freedraw-layer',
        type: 'line',
        source: 'custom-freedraw-source',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
          visibility: isToolVisible('freedraw') ? 'visible' : 'none',
        },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': ['get', 'width'],
        },
      })
    }

    if (!map.getSource('draft-freedraw-source')) {
      map.addSource('draft-freedraw-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('draft-freedraw-layer')) {
      map.addLayer({
        id: 'draft-freedraw-layer',
        type: 'line',
        source: 'draft-freedraw-source',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': lineColor,
          'line-width': lineWidth,
        },
      })
    }
  }, [map, isMapReady, isToolVisible, lineColor, lineWidth])

  useEffect(() => {
    if (!map || !isMapReady()) return
    try {
      if (map.getLayer('draft-freedraw-layer')) {
        map.setPaintProperty('draft-freedraw-layer', 'line-color', lineColor)
        map.setPaintProperty('draft-freedraw-layer', 'line-width', lineWidth)
      }
    } catch {
      // ignore
    }
  }, [map, isMapReady, lineColor, lineWidth])

  const updateDraft = useCallback(
    (coords) => {
      if (!map) return
      initMapLayers()
      const source = map.getSource('draft-freedraw-source')
      if (!source) return

      source.setData({
        type: 'FeatureCollection',
        features:
          coords.length > 1
            ? [
                {
                  type: 'Feature',
                  geometry: { type: 'LineString', coordinates: coords },
                  properties: {},
                },
              ]
            : [],
      })
    },
    [map, initMapLayers]
  )

  useEffect(() => {
    if (!map) return

    if (isDrawingMode) {
      map.dragPan?.disable()
      map.getCanvas().style.cursor = 'crosshair'
    } else {
      map.dragPan?.enable()
      map.getCanvas().style.cursor = ''
      updateDraft([])
      setSettingsAnchor(null)
    }

    return () => {
      try {
        map.dragPan?.enable()
      } catch {
        // ignore
      }
    }
  }, [isDrawingMode, map, updateDraft])

  useEffect(() => {
    if (!map) return

    const onStyleLoad = () => {
      initMapLayers()
    }

    if (isMapReady()) initMapLayers()
    map.on('style.load', onStyleLoad)

    const onMouseDown = (e) => {
      if (!isDrawingMode) return
      isMouseDownRef.current = true
      currentCoordsRef.current = [[e.lngLat.lng, e.lngLat.lat]]
      updateDraft(currentCoordsRef.current)
    }

    const onMouseMove = (e) => {
      if (!isDrawingMode || !isMouseDownRef.current) return
      currentCoordsRef.current.push([e.lngLat.lng, e.lngLat.lat])
      updateDraft(currentCoordsRef.current)
    }

    const onMouseUp = () => {
      if (!isDrawingMode || !isMouseDownRef.current) return
      isMouseDownRef.current = false

      if (currentCoordsRef.current.length > 1) {
        const coords = [...currentCoordsRef.current]
        const dist = calculateLineDistanceKm(coords)
        const distRounded = parseFloat(dist.toFixed(2))
        const id = `freedraw-${Date.now()}`

        const newFeature = {
          type: 'Feature',
          properties: {
            id,
            color: lineColor,
            width: lineWidth,
            distanceKm: distRounded,
          },
          geometry: {
            type: 'LineString',
            coordinates: coords,
          },
        }

        addDrawnLayer({
          id,
          name: `Freehand ${drawnLayers.filter((l) => l.tool === 'freedraw').length + 1}`,
          tool: 'freedraw',
          visible: true,
          coordinates: coords,
          metrics: { distanceKm: distRounded },
          properties: {
            id,
            color: lineColor,
            width: lineWidth,
            opacity: 1,
          },
          feature: newFeature,
          createdAt: Date.now(),
        })

        updateDraft([])

        onDrawEnd?.({
          id,
          tool: 'freedraw',
          feature: newFeature,
          coordinates: coords,
          properties: { ...newFeature.properties },
          metrics: { distanceKm: distRounded },
        })

        toast.success(`Freehand stroke added (${distRounded} km)`)
      }
      currentCoordsRef.current = []
    }

    map.on('mousedown', onMouseDown)
    map.on('mousemove', onMouseMove)
    map.on('mouseup', onMouseUp)

    return () => {
      map.off('style.load', onStyleLoad)
      map.off('mousedown', onMouseDown)
      map.off('mousemove', onMouseMove)
      map.off('mouseup', onMouseUp)
    }
  }, [
    map,
    isDrawingMode,
    lineColor,
    lineWidth,
    isMapReady,
    initMapLayers,
    updateDraft,
    onDrawEnd,
    addDrawnLayer,
    drawnLayers,
  ])

  const clearAllFreeDraw = () => {
    drawnLayers
      .filter((l) => l.tool === 'freedraw')
      .forEach((l) => removeDrawnLayer(l.id))
    toast.info('Cleared freehand drawings')
  }

  return (
    <>
      <button
        type="button"
        className={`mlt-icon-btn ${isDrawingMode ? 'mlt-icon-btn-active' : ''}`}
        onClick={(e) => {
          if (!isDrawingMode) {
            setIsDrawingMode(true)
            setSettingsAnchor(e.currentTarget)
          } else {
            setIsDrawingMode(false)
            setSettingsAnchor(null)
          }
        }}
        title={
          isDrawingMode
            ? 'Freehand Pen active (click to turn off)'
            : 'Freehand Pen Draw'
        }
      >
        <FreehandIcon size={18} />
      </button>

      <Popover
        open={Boolean(settingsAnchor)}
        anchorEl={settingsAnchor}
        onClose={() => setSettingsAnchor(null)}
        width={240}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
              Brush Settings
            </span>
            <div
              style={{
                width: Math.min(24, Math.max(10, lineWidth * 1.5)),
                height: Math.min(24, Math.max(10, lineWidth * 1.5)),
                borderRadius: '50%',
                backgroundColor: lineColor,
                border: '2px solid rgba(0,0,0,0.15)',
                boxShadow: `0 0 8px ${lineColor}66`,
              }}
              title="Stroke Preview"
            />
          </div>

          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            {['#ff2d55', '#007aff', '#34c759', '#ff9500', '#af52de', '#1c1c1e'].map(
              (c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setLineColor(c)}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    backgroundColor: c,
                    border:
                      lineColor === c
                        ? '2px solid #ffffff'
                        : '1px solid rgba(0,0,0,0.15)',
                    boxShadow:
                      lineColor === c
                        ? '0 0 0 2px var(--mlt-primary, #007aff)'
                        : 'none',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                />
              )
            )}
          </div>

          <div className="mlt-form-group">
            <label className="mlt-form-label">Custom Color</label>
            <input
              type="color"
              className="mlt-color-picker"
              value={lineColor}
              onChange={(e) => setLineColor(e.target.value)}
            />
          </div>

          <div className="mlt-form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <label className="mlt-form-label">Stroke Width</label>
              <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                {lineWidth}px
              </span>
            </div>
            <input
              type="range"
              className="mlt-slider"
              min={1}
              max={20}
              value={lineWidth}
              onChange={(e) => setLineWidth(Number(e.target.value))}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
            <button
              type="button"
              className="mlt-btn mlt-btn-danger"
              onClick={clearAllFreeDraw}
              style={{ fontSize: '0.75rem', padding: '5px 8px', flex: 1 }}
            >
              <TrashIcon size={13} /> Clear
            </button>
            <button
              type="button"
              className="mlt-btn mlt-btn-primary"
              onClick={() => setSettingsAnchor(null)}
              style={{ fontSize: '0.75rem', padding: '5px 12px' }}
            >
              Done
            </button>
          </div>

          <ExtraActionButtons
            actions={mergedActions}
            context={{
              tool: 'freedraw',
              feature: {
                type: 'FeatureCollection',
                features: featuresRef.current,
              },
              map,
              closeModal: () => setSettingsAnchor(null),
            }}
          />
        </div>
      </Popover>
    </>
  )
}

export default FreeDrawControl
