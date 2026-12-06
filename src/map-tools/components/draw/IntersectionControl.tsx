import { useState, useEffect, useRef, useCallback } from 'react'
import { useMapInstance } from '../../context/MapInstanceContext'
import { useExclusiveTool, useMapTool } from '../../context/MapToolContext'
import { useLayerVisibility } from '../../context/LayerVisibilityContext'
import { useDrawLayers } from '../../context/DrawLayersContext'
import { useAccordionContext } from '../../context/AccordionContext'
import {
  findLineIntersections,
  findPolylineSelfIntersections,
  calculateLineDistanceKm,
} from '../../utils/geoCalculations'
import { copyToClipboard } from '../../utils/exportUtils'
import { Popover } from '../ui/Popover'
import {
  SplitIcon,
  CopyIcon,
  TrashIcon,
  CheckIcon,
  NavigationIcon,
} from '../ui/Icons'
import ExtraActionButtons from '../ui/ExtraActionButtons'
import { toast } from '../../context/ToastContext'

export function IntersectionControl({ config, extraActions: propExtraActions }: any) {
  const [isIntersectMode, setIsIntersectMode] =
    useExclusiveTool('intersection')
  const { onDrawEnd, extraActions: contextExtraActions } = useMapTool()
  const { isToolVisible } = useLayerVisibility()
  const { addDrawnLayer, removeDrawnLayer, drawnLayers, isEraserMode } =
    useDrawLayers()
  const { backgroundColor } = useAccordionContext()

  const isEraserModeRef = useRef(isEraserMode)
  isEraserModeRef.current = isEraserMode

  const map = useMapInstance()

  const buttonRef = useRef(null)
  const [anchorEl, setAnchorEl] = useState(null)
  const [intersections, setIntersections] = useState([])
  const [hasEnoughPoints, setHasEnoughPoints] = useState(false)

  const currentLineCoordsRef = useRef([])
  const hoverCoordRef = useRef(null)
  const isIntersectModeRef = useRef(isIntersectMode)
  isIntersectModeRef.current = isIntersectMode

  const mergedActions =
    propExtraActions || config?.extraActions || contextExtraActions

  useEffect(() => {
    if (buttonRef.current && !anchorEl) {
      setAnchorEl(buttonRef.current)
    }
  }, [anchorEl])

  const isMapReady = useCallback(() => {
    if (!map) return false
    try {
      const s = map.getStyle()
      return Boolean(s && s.layers)
    } catch {
      return false
    }
  }, [map])

  const bringLayersToFront = useCallback(() => {
    if (!map || !isMapReady()) return
    const layersToElevate = [
      'custom-draw-lines-layer',
      'draft-intersection-layer',
      'draft-intersection-handles-layer',
      'intersection-points-pulse',
      'intersection-points-halo',
      'intersection-points-layer',
      'intersection-points-center',
    ]
    layersToElevate.forEach((layerId) => {
      try {
        if (map.getLayer(layerId)) {
          map.moveLayer(layerId)
        }
      } catch {
        // ignore
      }
    })
  }, [map, isMapReady])

  const initMapLayers = useCallback(() => {
    if (!isMapReady()) return

    if (!map.getSource('draft-intersection-source')) {
      map.addSource('draft-intersection-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('draft-intersection-layer')) {
      map.addLayer({
        id: 'draft-intersection-layer',
        type: 'line',
        source: 'draft-intersection-source',
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
          visibility: 'visible',
        },
        paint: {
          'line-color': '#ff9500',
          'line-width': 4,
          'line-opacity': 0.95,
          'line-dasharray': [3, 2],
        },
      })
    }

    if (!map.getSource('draft-intersection-handles-source')) {
      map.addSource('draft-intersection-handles-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('draft-intersection-handles-layer')) {
      map.addLayer({
        id: 'draft-intersection-handles-layer',
        type: 'circle',
        source: 'draft-intersection-handles-source',
        layout: { visibility: 'visible' },
        paint: {
          'circle-radius': 5.5,
          'circle-color': '#ffffff',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ff9500',
        },
      })
    }

    if (!map.getSource('intersection-points-source')) {
      map.addSource('intersection-points-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('intersection-points-pulse')) {
      map.addLayer({
        id: 'intersection-points-pulse',
        type: 'circle',
        source: 'intersection-points-source',
        layout: {
          visibility: isToolVisible('intersection') ? 'visible' : 'none',
        },
        paint: {
          'circle-radius': 18,
          'circle-color': '#ef4444',
          'circle-opacity': 0.25,
        },
      })
    }

    if (!map.getLayer('intersection-points-halo')) {
      map.addLayer({
        id: 'intersection-points-halo',
        type: 'circle',
        source: 'intersection-points-source',
        layout: {
          visibility: isToolVisible('intersection') ? 'visible' : 'none',
        },
        paint: {
          'circle-radius': 11,
          'circle-color': '#ef4444',
          'circle-opacity': 0.45,
        },
      })
    }

    if (!map.getLayer('intersection-points-layer')) {
      map.addLayer({
        id: 'intersection-points-layer',
        type: 'circle',
        source: 'intersection-points-source',
        layout: {
          visibility: isToolVisible('intersection') ? 'visible' : 'none',
        },
        paint: {
          'circle-radius': 7.5,
          'circle-color': '#ef4444',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      })
    }

    if (!map.getLayer('intersection-points-center')) {
      map.addLayer({
        id: 'intersection-points-center',
        type: 'circle',
        source: 'intersection-points-source',
        layout: {
          visibility: isToolVisible('intersection') ? 'visible' : 'none',
        },
        paint: {
          'circle-radius': 2.5,
          'circle-color': '#ffffff',
        },
      })
    }

    bringLayersToFront()
  }, [map, isMapReady, isToolVisible, bringLayersToFront])

  const updateDraftSources = useCallback(
    (liveCoords?: any) => {
      if (!map || !isMapReady()) return
      initMapLayers()

      const lineSource = map.getSource('draft-intersection-source')
      const handlesSource = map.getSource('draft-intersection-handles-source')

      const coordsToDraw =
        liveCoords ||
        (hoverCoordRef.current && currentLineCoordsRef.current.length > 0
          ? [...currentLineCoordsRef.current, hoverCoordRef.current]
          : currentLineCoordsRef.current)

      if (lineSource) {
        lineSource.setData({
          type: 'FeatureCollection',
          features:
            coordsToDraw && coordsToDraw.length > 1
              ? [
                  {
                    type: 'Feature',
                    geometry: { type: 'LineString', coordinates: coordsToDraw },
                    properties: {},
                  },
                ]
              : [],
        })
      }

      if (handlesSource) {
        handlesSource.setData({
          type: 'FeatureCollection',
          features: currentLineCoordsRef.current.map((pt, idx) => ({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: pt },
            properties: { index: idx },
          })),
        })
      }

      try {
        if (map.getLayer('draft-intersection-layer')) {
          map.moveLayer('draft-intersection-layer')
        }
        if (map.getLayer('draft-intersection-handles-layer')) {
          map.moveLayer('draft-intersection-handles-layer')
        }
        map.triggerRepaint()
      } catch {
        // ignore
      }
    },
    [map, isMapReady, initMapLayers]
  )

  const calculateIntersections = useCallback(
    (layersList = drawnLayers) => {
      const allLines = []

      if (layersList && layersList.length > 0) {
        layersList
          .filter(
            (l) =>
              (l.tool === 'line' ||
                l.tool === 'freedraw' ||
                l.tool === 'intersection') &&
              l.coordinates &&
              l.coordinates.length >= 2 &&
              l.visible !== false
          )
          .forEach((l) => {
            allLines.push(l.coordinates)
          })
      }

      const found = []

      for (let i = 0; i < allLines.length; i++) {
        const selfPts = findPolylineSelfIntersections(allLines[i])
        selfPts.forEach((pt) => {
          if (
            !found.some((p) => Math.hypot(p[0] - pt[0], p[1] - pt[1]) < 1e-5)
          ) {
            found.push(pt)
          }
        })
      }

      for (let i = 0; i < allLines.length; i++) {
        for (let j = i + 1; j < allLines.length; j++) {
          const crossPts = findLineIntersections(allLines[i], allLines[j])
          crossPts.forEach((pt) => {
            if (
              !found.some((p) => Math.hypot(p[0] - pt[0], p[1] - pt[1]) < 1e-5)
            ) {
              found.push(pt)
            }
          })
        }
      }

      return found
    },
    [drawnLayers]
  )

  const updateSources = useCallback(() => {
    if (!map || !isMapReady()) return
    initMapLayers()

    const ptSource = map.getSource('intersection-points-source')
    if (!ptSource) return

    const pts = calculateIntersections()
    setIntersections(pts)

    ptSource.setData({
      type: 'FeatureCollection',
      features: pts.map((pt, idx) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: pt },
        properties: {
          id: `intersection-point-${idx}`,
          index: idx,
          lng: pt[0],
          lat: pt[1],
        },
      })),
    })
    bringLayersToFront()
  }, [map, isMapReady, initMapLayers, calculateIntersections, bringLayersToFront])

  useEffect(() => {
    updateSources()
  }, [drawnLayers, updateSources])

  const handleFinishDrawing = useCallback(() => {
    if (currentLineCoordsRef.current.length >= 2) {
      const coords = [...currentLineCoordsRef.current]
      const dist = calculateLineDistanceKm(coords)
      const lineId = `intersection-line-${Date.now()}`
      const lineCount =
        drawnLayers.filter(
          (l) => l.tool === 'line' || l.tool === 'intersection'
        ).length + 1

      const newLayer = {
        id: lineId,
        name: `Intersection Line ${lineCount}`,
        tool: 'line',
        visible: true,
        coordinates: coords,
        metrics: { distanceKm: parseFloat(dist.toFixed(2)) },
        properties: {
          id: lineId,
          name: `Intersection Line ${lineCount}`,
          color: '#4f46e5',
          width: 3.5,
          opacity: 1,
          isIntersectionLine: true,
        },
        feature: {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: coords },
          properties: { id: lineId, name: `Intersection Line ${lineCount}` },
        },
        createdAt: Date.now(),
      }

      addDrawnLayer(newLayer)

      currentLineCoordsRef.current = []
      hoverCoordRef.current = null
      setHasEnoughPoints(false)
      updateDraftSources([])

      const pts = calculateIntersections([...drawnLayers, newLayer])
      if (pts.length > 0) {
        toast.success(
          `Intersection detected: ${pts.length} crossing point(s) marked.`
        )
        onDrawEnd?.({
          id: lineId,
          tool: 'intersection',
          feature: {
            type: 'Feature',
            geometry: { type: 'MultiPoint', coordinates: pts },
            properties: { count: pts.length },
          },
          coordinates: pts,
          properties: { count: pts.length },
          metrics: { pointCount: pts.length },
        })
      } else {
        toast.info(
          'Line added. Draw another intersecting line to calculate crossing points.'
        )
      }
    } else {
      currentLineCoordsRef.current = []
      hoverCoordRef.current = null
      setHasEnoughPoints(false)
      updateDraftSources([])
    }
  }, [
    addDrawnLayer,
    drawnLayers,
    updateDraftSources,
    calculateIntersections,
    onDrawEnd,
  ])

  const handleCancelLine = () => {
    currentLineCoordsRef.current = []
    hoverCoordRef.current = null
    setHasEnoughPoints(false)
    updateDraftSources([])
    toast.info('Cancelled current line drawing')
  }

  useEffect(() => {
    isIntersectModeRef.current = isIntersectMode
    if (!map || !map.getCanvas()) return

    if (isIntersectMode) {
      map.getCanvas().style.cursor = 'crosshair'
    } else {
      map.getCanvas().style.cursor = ''
      currentLineCoordsRef.current = []
      hoverCoordRef.current = null
      setHasEnoughPoints(false)
      updateDraftSources([])
    }
  }, [isIntersectMode, map, updateDraftSources])

  useEffect(() => {
    if (!map) return

    const onStyleLoad = () => {
      initMapLayers()
      updateSources()
      if (currentLineCoordsRef.current.length === 0) {
        updateDraftSources([])
      }
      bringLayersToFront()
    }

    if (isMapReady()) {
      initMapLayers()
      updateSources()
    }

    map.on('load', onStyleLoad)
    map.on('style.load', onStyleLoad)

    const handleMapClick = (e) => {
      if (isEraserModeRef.current || !isIntersectModeRef.current) return

      const newCoord = [
        parseFloat(e.lngLat.lng.toFixed(5)),
        parseFloat(e.lngLat.lat.toFixed(5)),
      ]

      currentLineCoordsRef.current.push(newCoord)
      if (currentLineCoordsRef.current.length >= 2) {
        setHasEnoughPoints(true)
      }
      updateDraftSources()
    }

    const handleMouseMove = (e) => {
      if (!isIntersectModeRef.current || currentLineCoordsRef.current.length === 0)
        return
      hoverCoordRef.current = [e.lngLat.lng, e.lngLat.lat]
      updateDraftSources([...currentLineCoordsRef.current, hoverCoordRef.current])
    }

    const handleDblClick = (e) => {
      if (isIntersectModeRef.current) {
        e.preventDefault()
        handleFinishDrawing()
      }
    }

    map.on('click', handleMapClick)
    map.on('mousemove', handleMouseMove)
    map.on('dblclick', handleDblClick)

    return () => {
      map.off('load', onStyleLoad)
      map.off('style.load', onStyleLoad)
      map.off('click', handleMapClick)
      map.off('mousemove', handleMouseMove)
      map.off('dblclick', handleDblClick)
    }
  }, [
    map,
    isMapReady,
    initMapLayers,
    updateSources,
    updateDraftSources,
    handleFinishDrawing,
    bringLayersToFront,
  ])

  const clearAll = () => {
    currentLineCoordsRef.current = []
    hoverCoordRef.current = null
    setHasEnoughPoints(false)
    updateDraftSources([])

    drawnLayers
      .filter(
        (l) =>
          l.properties?.isIntersectionLine ||
          l.id.startsWith('intersection-line-')
      )
      .forEach((l) => removeDrawnLayer(l.id))

    toast.info('Cleared intersection lines')
  }

  const zoomToPoint = (pt) => {
    if (!map) return
    map.flyTo({
      center: pt,
      zoom: 15,
      essential: true,
      duration: 1000,
    })
    toast.success(`Zoomed to [${pt[0].toFixed(5)}, ${pt[1].toFixed(5)}]`)
  }

  const totalLines = drawnLayers.filter(
    (l) =>
      l.tool === 'line' || l.tool === 'freedraw' || l.tool === 'intersection'
  ).length

  return (
    <>
      <button
        ref={(el) => {
          buttonRef.current = el
          if (el && !anchorEl) setAnchorEl(el)
        }}
        type="button"
        className={`mlt-icon-btn mlt-intersection-btn ${isIntersectMode ? 'mlt-icon-btn-active' : ''}`}
        onClick={(e) => {
          setAnchorEl(e.currentTarget)
          setIsIntersectMode(!isIntersectMode)
        }}
        title={
          isIntersectMode
            ? 'Line Intersection Active (click to turn off)'
            : 'Line Intersection Detector'
        }
      >
        <SplitIcon size={18} />
      </button>

      {isIntersectMode && hasEnoughPoints && (
        <button
          type="button"
          className="mlt-icon-btn"
          onClick={handleFinishDrawing}
          title="Finish Drawing Polyline"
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

      <Popover
        open={isIntersectMode}
        anchorEl={anchorEl || buttonRef.current}
        onClose={() => {}}
        width={255}
        backgroundColor={backgroundColor}
        closeOnClickOutside={false}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>
              Intersection Detector
            </span>
            <div
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                backgroundColor: isIntersectMode ? '#10b981' : '#86868b',
                boxShadow: isIntersectMode ? '0 0 6px #10b981' : 'none',
              }}
              title={isIntersectMode ? 'Active' : 'Inactive'}
            />
          </div>

          <div
            style={{
              fontSize: '0.74rem',
              color: 'var(--mlt-text-secondary, #86868b)',
              lineHeight: 1.4,
            }}
          >
            {!hasEnoughPoints
              ? 'Click on map to place points. Move mouse for live preview.'
              : 'Polyline ready. Double-click or click Finish Line.'}
          </div>

          {hasEnoughPoints && (
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className="mlt-btn mlt-btn-primary"
                onClick={handleFinishDrawing}
                style={{ flex: 1, fontSize: '0.75rem', padding: '5px 8px' }}
              >
                <CheckIcon size={13} /> Finish Line
              </button>
              <button
                type="button"
                className="mlt-btn mlt-btn-secondary"
                onClick={handleCancelLine}
                style={{ fontSize: '0.75rem', padding: '5px 8px' }}
              >
                Cancel
              </button>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.78rem',
              padding: '6px 8px',
              borderRadius: 'var(--mlt-radius-sm, 8px)',
              background: 'var(--mlt-border, rgba(0, 0, 0, 0.05))',
            }}
          >
            <span>
              Lines: <strong>{totalLines}</strong>
            </span>
            <span>
              Crossings:{' '}
              <strong
                style={{
                  color:
                    intersections.length > 0
                      ? 'var(--mlt-danger, #ff3b30)'
                      : 'inherit',
                }}
              >
                {intersections.length}
              </strong>
            </span>
          </div>

          {intersections.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                maxHeight: '130px',
                overflowY: 'auto',
              }}
            >
              {intersections.map((pt, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '4px 6px',
                    borderRadius: '6px',
                    fontSize: '0.72rem',
                    background: 'rgba(255, 59, 48, 0.08)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        backgroundColor: '#ff3b30',
                      }}
                    />
                    <span style={{ fontFamily: 'monospace' }}>
                      [{pt[0].toFixed(4)}, {pt[1].toFixed(4)}]
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '3px' }}>
                    <button
                      type="button"
                      className="mlt-btn mlt-btn-secondary"
                      onClick={() => zoomToPoint(pt)}
                      style={{ padding: '2px 5px', fontSize: '0.68rem' }}
                      title="Zoom"
                    >
                      <NavigationIcon size={10} />
                    </button>
                    <button
                      type="button"
                      className="mlt-btn mlt-btn-outlined"
                      onClick={() => {
                        copyToClipboard(JSON.stringify(pt))
                        toast.success(`Copied Point ${i + 1}`)
                      }}
                      style={{ padding: '2px 5px', fontSize: '0.68rem' }}
                      title="Copy"
                    >
                      <CopyIcon size={10} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
            {totalLines > 0 && (
              <button
                type="button"
                className="mlt-btn mlt-btn-danger"
                onClick={clearAll}
                style={{ fontSize: '0.75rem', padding: '5px 8px' }}
              >
                <TrashIcon size={12} /> Clear
              </button>
            )}
            {intersections.length > 0 && (
              <button
                type="button"
                className="mlt-btn mlt-btn-outlined"
                onClick={() => {
                  copyToClipboard(JSON.stringify(intersections))
                  toast.success('Copied all intersection coordinates')
                }}
                style={{ fontSize: '0.75rem', padding: '5px 8px', flex: 1 }}
              >
                <CopyIcon size={12} /> Copy All
              </button>
            )}
          </div>

          <ExtraActionButtons
            actions={mergedActions}
            context={{
              tool: 'intersection',
              coordinates: intersections,
              properties: {
                count: intersections.length,
                linesCount: totalLines,
              },
              metrics: { pointCount: intersections.length },
              map,
              closeModal: () => setIsIntersectMode(false),
            }}
          />
        </div>
      </Popover>
    </>
  )
}

export default IntersectionControl
