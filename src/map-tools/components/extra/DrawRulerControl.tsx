import { useState, useEffect, useRef, useCallback } from 'react'
import { useMapInstance } from '../../context/MapInstanceContext'
import { useExclusiveTool, useMapTool } from '../../context/MapToolContext'
import { useLayerVisibility } from '../../context/LayerVisibilityContext'
import {
  calculateDistanceKm,
  calculateLineDistanceKm,
  getMidpoint,
} from '../../utils/geoCalculations'
import { copyToClipboard } from '../../utils/exportUtils'
import { Modal } from '../ui/Modal'
import { RulerIcon, TrashIcon, CopyIcon, CheckIcon } from '../ui/Icons'
import ExtraActionButtons from '../ui/ExtraActionButtons'
import { toast } from '../../context/ToastContext'

export function DrawRulerControl({ config, extraActions: propExtraActions }: any) {
  const [isRulerMode, setIsRulerMode] = useExclusiveTool('ruler')
  const { onDrawEnd, extraActions: contextExtraActions } = useMapTool()
  const { isToolVisible } = useLayerVisibility()

  const map = useMapInstance()

  const [open, setOpen] = useState(false)
  const [totalKm, setTotalKm] = useState(0)
  const [hasEnoughPoints, setHasEnoughPoints] = useState(false)

  const coordinatesRef = useRef([])
  const cursorPointRef = useRef(null)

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

    if (!map.getSource('ruler-line-source')) {
      map.addSource('ruler-line-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getSource('ruler-label-source')) {
      map.addSource('ruler-label-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getSource('ruler-points-source')) {
      map.addSource('ruler-points-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('ruler-line-layer')) {
      map.addLayer({
        id: 'ruler-line-layer',
        type: 'line',
        source: 'ruler-line-source',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
          visibility: isToolVisible('ruler') ? 'visible' : 'none',
        },
        paint: {
          'line-color': '#ff3b30',
          'line-width': 3,
          'line-dasharray': [2, 2],
        },
      })
    }

    if (!map.getLayer('ruler-points-layer')) {
      map.addLayer({
        id: 'ruler-points-layer',
        type: 'circle',
        source: 'ruler-points-source',
        layout: {
          visibility: isToolVisible('ruler') ? 'visible' : 'none',
        },
        paint: {
          'circle-radius': 5,
          'circle-color': '#ffffff',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ff3b30',
        },
      })
    }

    if (!map.getLayer('ruler-label-layer')) {
      map.addLayer({
        id: 'ruler-label-layer',
        type: 'symbol',
        source: 'ruler-label-source',
        layout: {
          'text-field': ['get', 'distance'],
          'text-font': ['Arial Bold'],
          'text-size': 12,
          'text-offset': [0, -1.2],
          'text-anchor': 'center',
          'text-allow-overlap': true,
          visibility: isToolVisible('ruler') ? 'visible' : 'none',
        },
        paint: {
          'text-color': '#ffffff',
          'text-halo-color': '#ff3b30',
          'text-halo-width': 3,
        },
      })
    }
  }, [map, isToolVisible, isMapReady])

  const updateMapData = useCallback(() => {
    if (!map) return
    initMapLayers()

    const lineSource = map.getSource('ruler-line-source')
    const labelSource = map.getSource('ruler-label-source')
    const ptSource = map.getSource('ruler-points-source')

    const activePoints = [...coordinatesRef.current]
    if (cursorPointRef.current && isRulerMode) {
      activePoints.push(cursorPointRef.current)
    }

    if (lineSource) {
      lineSource.setData({
        type: 'FeatureCollection',
        features:
          activePoints.length > 1
            ? [
                {
                  type: 'Feature',
                  geometry: { type: 'LineString', coordinates: activePoints },
                  properties: {},
                },
              ]
            : [],
      })
    }

    if (ptSource) {
      ptSource.setData({
        type: 'FeatureCollection',
        features: activePoints.map((pt) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: pt },
          properties: {},
        })),
      })
    }

    if (labelSource) {
      const labelFeatures = []
      let runningDist = 0

      for (let i = 0; i < activePoints.length - 1; i++) {
        const p1 = activePoints[i]
        const p2 = activePoints[i + 1]
        const segDist = calculateDistanceKm(p1, p2)
        runningDist += segDist

        labelFeatures.push({
          type: 'Feature',
          properties: {
            distance: `${segDist.toFixed(2)} km`,
          },
          geometry: {
            type: 'Point',
            coordinates: getMidpoint(p1, p2),
          },
        })
      }

      if (activePoints.length > 1) {
        const lastPt = activePoints[activePoints.length - 1]
        labelFeatures.push({
          type: 'Feature',
          properties: {
            distance: `Total: ${runningDist.toFixed(2)} km`,
          },
          geometry: {
            type: 'Point',
            coordinates: lastPt,
          },
        })
      }

      labelSource.setData({
        type: 'FeatureCollection',
        features: labelFeatures,
      })
    }
  }, [map, isRulerMode, initMapLayers])

  const finishMeasurement = useCallback(() => {
    if (coordinatesRef.current.length > 1) {
      const dist = calculateLineDistanceKm(coordinatesRef.current)
      const roundedDist = parseFloat(dist.toFixed(2))
      setTotalKm(roundedDist)
      setOpen(true)

      onDrawEnd?.({
        id: `ruler-${Date.now()}`,
        tool: 'ruler',
        feature: {
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: coordinatesRef.current,
          },
          properties: { distanceKm: roundedDist },
        },
        coordinates: coordinatesRef.current,
        properties: { distanceKm: roundedDist },
        metrics: { distanceKm: roundedDist },
      })

      toast.success(`Measurement finished: ${roundedDist} km`)
    }

    cursorPointRef.current = null
    setHasEnoughPoints(false)
    setIsRulerMode(false)
    updateMapData()
  }, [onDrawEnd, setIsRulerMode, updateMapData])

  useEffect(() => {
    if (!map) return
    if (isRulerMode) {
      map.getCanvas().style.cursor = 'crosshair'
    } else {
      map.getCanvas().style.cursor = ''
      cursorPointRef.current = null
      setHasEnoughPoints(false)
      updateMapData()
    }
  }, [isRulerMode, map, updateMapData])

  useEffect(() => {
    if (!map) return

    const onStyleLoad = () => {
      initMapLayers()
      updateMapData()
    }

    if (isMapReady()) initMapLayers()
    map.on('style.load', onStyleLoad)

    const handleMapClick = (e) => {
      if (!isRulerMode) return
      const point = [e.lngLat.lng, e.lngLat.lat]
      coordinatesRef.current.push(point)
      if (coordinatesRef.current.length >= 2) {
        setHasEnoughPoints(true)
      }
      updateMapData()
    }

    const handleMouseMove = (e) => {
      if (!isRulerMode || coordinatesRef.current.length === 0) return
      cursorPointRef.current = [e.lngLat.lng, e.lngLat.lat]
      updateMapData()
    }

    const handleDblClick = (e) => {
      if (!isRulerMode) return
      e.preventDefault()
      finishMeasurement()
    }

    map.on('click', handleMapClick)
    map.on('mousemove', handleMouseMove)
    map.on('dblclick', handleDblClick)

    return () => {
      map.off('style.load', onStyleLoad)
      map.off('click', handleMapClick)
      map.off('mousemove', handleMouseMove)
      map.off('dblclick', handleDblClick)
    }
  }, [map, isRulerMode, isMapReady, initMapLayers, updateMapData, finishMeasurement])

  const clearRuler = () => {
    coordinatesRef.current = []
    cursorPointRef.current = null
    setHasEnoughPoints(false)
    updateMapData()
    setOpen(false)
    toast.info('Cleared ruler measurement')
  }

  return (
    <>
      <button
        type="button"
        className={`mlt-icon-btn ${isRulerMode ? 'mlt-icon-btn-active' : ''}`}
        onClick={() => setIsRulerMode(!isRulerMode)}
        title={
          isRulerMode
            ? 'Click points to measure distance. Double click or checkmark to finish'
            : 'Distance Ruler'
        }
      >
        <RulerIcon size={18} />
      </button>

      {isRulerMode && hasEnoughPoints && (
        <button
          type="button"
          className="mlt-icon-btn"
          onClick={finishMeasurement}
          title="Finish Measurement"
          style={{
            width: 32,
            height: 32,
            backgroundColor: '#10b981',
            color: '#ffffff',
            boxShadow: '0 2px 6px rgba(16, 185, 129, 0.4)',
          }}
        >
          <CheckIcon size={16} />
        </button>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Distance Measurement"
        footer={
          <>
            <button
              type="button"
              className="mlt-btn mlt-btn-danger"
              onClick={clearRuler}
              style={{ marginRight: 'auto' }}
            >
              <TrashIcon size={14} /> Clear
            </button>
            <button
              type="button"
              className="mlt-btn mlt-btn-primary"
              onClick={() => setOpen(false)}
            >
              Close
            </button>
          </>
        }
      >
        <div
          style={{
            fontSize: '1.5rem',
            fontWeight: 700,
            color: '#2563eb',
            marginBottom: '4px',
          }}
        >
          {totalKm} km
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--mlt-text-muted)' }}>
          Points measured: {coordinatesRef.current.length}
        </div>

        <div
          style={{
            marginTop: '12px',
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
                copyToClipboard(`${totalKm} km`)
                toast.success('Distance copied to clipboard')
              }}
            >
              <CopyIcon size={13} /> Copy Distance
            </button>
          </div>

          <ExtraActionButtons
            actions={mergedActions}
            context={{
              tool: 'ruler',
              feature: {
                type: 'Feature',
                geometry: {
                  type: 'LineString',
                  coordinates: coordinatesRef.current,
                },
                properties: { distanceKm: totalKm },
              },
              coordinates: coordinatesRef.current,
              metrics: { distanceKm: totalKm },
              map,
              closeModal: () => setOpen(false),
            }}
          />
        </div>
      </Modal>
    </>
  )
}

export default DrawRulerControl
