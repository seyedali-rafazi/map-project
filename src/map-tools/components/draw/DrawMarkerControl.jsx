import { useState, useEffect, useRef, useCallback } from 'react'
import { useMapInstance } from '../../context/MapInstanceContext'
import { PinIcon, TrashIcon, CopyIcon } from '../ui/Icons'
import Modal from '../ui/Modal'
import { useExclusiveTool, useMapTool } from '../../context/MapToolContext'
import { useLayerVisibility } from '../../context/LayerVisibilityContext'
import { useDrawLayers } from '../../context/DrawLayersContext'
import { generateMarkerSvg } from '../../utils/generateMarkerSvg'
import { copyToClipboard } from '../../utils/exportUtils'
import ExtraActionButtons from '../ui/ExtraActionButtons'
import { toast } from '../../context/ToastContext'

const initialMarkerState = {
  id: '',
  name: '',
  lat: 35.6892,
  lon: 51.389,
  markerColor: '#ff3b30',
  iconType: 'star',
  iconColor: '#ffffff',
  size: 38,
  opacity: 100,
}

export function DrawMarkerControl({ config, extraActions: propExtraActions }) {
  const [isDrawing, setIsDrawing] = useExclusiveTool('marker')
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
  const [markerData, setMarkerData] = useState(initialMarkerState)

  const markersRef = useRef([])
  const isDrawingRef = useRef(isDrawing)
  isDrawingRef.current = isDrawing
  const markerDataRef = useRef(markerData)
  markerDataRef.current = markerData

  useEffect(() => {
    isDrawingRef.current = isDrawing
    if (map && map.getCanvas()) {
      map.getCanvas().style.cursor = isDrawing ? 'crosshair' : ''
    }
  }, [isDrawing, map])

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

    const currentFeatures = markersRef.current
      .filter((m) => m.visible !== false)
      .map((m) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [m.lon, m.lat] },
        properties: {
          id: m.id,
          name: m.name,
          imageId: `marker-img-${m.id}`,
          markerColor: m.markerColor || '#ff3b30',
        },
      }))

    if (!map.getSource('custom-markers-source')) {
      map.addSource('custom-markers-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: currentFeatures },
      })
    }

    if (!map.getLayer('custom-markers-base-circle')) {
      map.addLayer({
        id: 'custom-markers-base-circle',
        type: 'circle',
        source: 'custom-markers-source',
        layout: {
          visibility: isToolVisible('marker') ? 'visible' : 'none',
        },
        paint: {
          'circle-radius': 7,
          'circle-color': ['coalesce', ['get', 'markerColor'], '#ff3b30'],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#ffffff',
        },
      })
    }

    if (!map.getLayer('custom-markers-layer')) {
      map.addLayer({
        id: 'custom-markers-layer',
        type: 'symbol',
        source: 'custom-markers-source',
        layout: {
          'icon-image': ['get', 'imageId'],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'icon-anchor': 'bottom',
          'text-field': ['get', 'name'],
          'text-font': ['Arial Bold'],
          'text-offset': [0, 0.6],
          'text-anchor': 'top',
          'text-size': 13,
          'text-allow-overlap': true,
          'text-ignore-placement': true,
          visibility: isToolVisible('marker') ? 'visible' : 'none',
        },
        paint: {
          'text-halo-color': '#ffffff',
          'text-halo-width': 2,
          'text-color': '#222222',
        },
      })
    }

    if (!map.getSource('draft-marker-source')) {
      map.addSource('draft-marker-source', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      })
    }

    if (!map.getLayer('draft-marker-base-circle')) {
      map.addLayer({
        id: 'draft-marker-base-circle',
        type: 'circle',
        source: 'draft-marker-source',
        paint: {
          'circle-radius': 8,
          'circle-color': ['coalesce', ['get', 'markerColor'], '#ff3b30'],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#ffffff',
        },
      })
    }

    if (!map.getLayer('draft-marker-layer')) {
      map.addLayer({
        id: 'draft-marker-layer',
        type: 'symbol',
        source: 'draft-marker-source',
        layout: {
          'icon-image': ['get', 'imageId'],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'icon-anchor': 'bottom',
          'text-field': ['get', 'name'],
          'text-font': ['Arial Bold'],
          'text-offset': [0, 0.6],
          'text-anchor': 'top',
          'text-size': 13,
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        },
        paint: {
          'text-halo-color': '#ffffff',
          'text-halo-width': 2,
          'text-color': '#222222',
        },
      })
    }
  }, [map, isToolVisible, isMapReady])

  const restoreMarkerImages = useCallback(() => {
    if (!map || markersRef.current.length === 0) return

    markersRef.current.forEach((marker) => {
      const svgString = generateMarkerSvg(marker)
      const svgDataUrl = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
        svgString
      )}`
      const img = new Image(marker.size, marker.size)
      img.onload = () => {
        const imageId = `marker-img-${marker.id}`
        try {
          if (map.hasImage(imageId)) map.removeImage(imageId)
          map.addImage(imageId, img)
        } catch {
          // ignore if map removed
        }
      }
      img.src = svgDataUrl
    })
  }, [map])

  const updateGeojsonSource = useCallback(
    (currentMarkers) => {
      if (!map) return
      initMapLayers()

      const source = map.getSource('custom-markers-source')
      if (!source) return

      const visibleMarkers = currentMarkers.filter((m) => m.visible !== false)
      const geojsonData = {
        type: 'FeatureCollection',
        features: visibleMarkers.map((m) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [m.lon, m.lat] },
          properties: {
            id: m.id,
            name: m.name,
            imageId: `marker-img-${m.id}`,
            markerColor: m.markerColor || '#ff3b30',
          },
        })),
      }

      source.setData(geojsonData)
      try {
        map.triggerRepaint()
      } catch {
        // ignore
      }
    },
    [map, initMapLayers]
  )

  useEffect(() => {
    const currentMarkers = drawnLayers
      .filter((l) => l.tool === 'marker')
      .map((l) => ({
        ...initialMarkerState,
        ...l.properties,
        id: l.id,
        name: l.name,
        visible: l.visible !== false,
        lon: l.coordinates?.[0] ?? l.properties?.lon ?? 0,
        lat: l.coordinates?.[1] ?? l.properties?.lat ?? 0,
        markerColor: l.properties?.markerColor || l.properties?.color || '#ff3b30',
        iconType: l.properties?.iconType || 'star',
        iconColor: l.properties?.iconColor || '#ffffff',
        size: l.properties?.size || 38,
        opacity: l.properties?.opacity ?? 100,
      }))
    markersRef.current = currentMarkers
    updateGeojsonSource(currentMarkers)
    restoreMarkerImages()
  }, [drawnLayers, updateGeojsonSource, restoreMarkerImages])

  const updateDraftMarkerSource = useCallback(
    (draft) => {
      if (!map) return
      initMapLayers()
      const source = map.getSource('draft-marker-source')
      if (!source) return

      if (draft) {
        source.setData({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [draft.lon, draft.lat] },
              properties: {
                id: draft.id,
                name: draft.name,
                imageId: `marker-img-${draft.id}`,
                markerColor: draft.markerColor || '#ff3b30',
              },
            },
          ],
        })
      } else {
        source.setData({ type: 'FeatureCollection', features: [] })
      }
      try {
        map.triggerRepaint()
      } catch {
        // ignore
      }
    },
    [map, initMapLayers]
  )

  const saveMarkerImageToMap = useCallback(
    (marker) => {
      if (!map) return
      const svgString = generateMarkerSvg(marker)
      const svgDataUrl = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
        svgString
      )}`
      const img = new Image(marker.size, marker.size)
      img.onload = () => {
        const imageId = `marker-img-${marker.id}`
        try {
          if (map.hasImage(imageId)) map.removeImage(imageId)
          map.addImage(imageId, img)
          map.triggerRepaint()
        } catch {
          // ignore
        }
        if (markersRef.current.some((m) => m.id === marker.id)) {
          updateGeojsonSource(markersRef.current)
        } else {
          updateDraftMarkerSource(marker)
        }
      }
      img.src = svgDataUrl
    },
    [map, updateGeojsonSource, updateDraftMarkerSource]
  )

  useEffect(() => {
    if (!map) return

    const onStyleLoad = () => {
      initMapLayers()
      restoreMarkerImages()
      updateGeojsonSource(markersRef.current)
    }

    if (isMapReady()) initMapLayers()
    map.on('style.load', onStyleLoad)

    const handleMapClick = (e) => {
      if (isEraserModeRef.current) return

      if (!isDrawingRef.current && map.getLayer('custom-markers-layer')) {
        const layersToQuery = ['custom-markers-layer']
        if (map.getLayer('custom-markers-base-circle')) {
          layersToQuery.push('custom-markers-base-circle')
        }
        const features = map.queryRenderedFeatures(e.point, {
          layers: layersToQuery,
        })
        if (features.length > 0) {
          e.preventDefault()
          const clickedId = features[0].properties?.id
          const marker = markersRef.current.find((m) => m.id === clickedId)
          if (marker) {
            setMarkerData(marker)
            setOpen(true)
            saveMarkerImageToMap(marker)
            updateDraftMarkerSource(marker)
          }
          return
        }
      }

      if (isDrawingRef.current) {
        const newMarker = {
          ...initialMarkerState,
          id: `marker-${Date.now()}`,
          name: `Marker ${markersRef.current.length + 1}`,
          lat: parseFloat(e.lngLat.lat.toFixed(5)),
          lon: parseFloat(e.lngLat.lng.toFixed(5)),
        }

        if (afterDrawMode === 'auto-save') {
          saveMarkerImageToMap(newMarker)
          addDrawnLayer({
            id: newMarker.id,
            name: newMarker.name,
            tool: 'marker',
            visible: true,
            coordinates: [newMarker.lon, newMarker.lat],
            properties: { ...newMarker },
            feature: {
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [newMarker.lon, newMarker.lat] },
              properties: { id: newMarker.id, name: newMarker.name },
            },
            createdAt: Date.now(),
          })
          onDrawEnd?.({
            id: newMarker.id,
            tool: 'marker',
            feature: {
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [newMarker.lon, newMarker.lat] },
              properties: { id: newMarker.id, name: newMarker.name },
            },
            coordinates: [newMarker.lon, newMarker.lat],
            properties: { ...newMarker },
          })
          toast.success('Marker added')
          setIsDrawing(false)
        } else {
          setMarkerData(newMarker)
          setOpen(true)
          setIsDrawing(false)
          saveMarkerImageToMap(newMarker)
          updateDraftMarkerSource(newMarker)
        }
      }
    }

    const handleMissingImage = (e) => {
      const id = e?.id
      if (id && typeof id === 'string' && id.startsWith('marker-img-')) {
        const markerId = id.replace('marker-img-', '')
        const targetMarker =
          markersRef.current.find((m) => m.id === markerId) ||
          (markerDataRef.current?.id === markerId ? markerDataRef.current : null)
        if (targetMarker && !map.hasImage(id)) {
          const svgString = generateMarkerSvg(targetMarker)
          const svgDataUrl = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svgString)}`
          const img = new Image(targetMarker.size, targetMarker.size)
          img.onload = () => {
            try {
              if (!map.hasImage(id)) map.addImage(id, img)
            } catch {
              // ignore
            }
          }
          img.src = svgDataUrl
        }
      }
    }

    map.on('styleimagemissing', handleMissingImage)
    map.on('click', handleMapClick)

    return () => {
      map.off('style.load', onStyleLoad)
      map.off('styleimagemissing', handleMissingImage)
      map.off('click', handleMapClick)
    }
  }, [
    map,
    isMapReady,
    initMapLayers,
    restoreMarkerImages,
    updateGeojsonSource,
    setIsDrawing,
    afterDrawMode,
    onDrawEnd,
    addDrawnLayer,
    saveMarkerImageToMap,
    updateDraftMarkerSource,
  ])

  const handlePropertyChange = (updates) => {
    setMarkerData((prev) => {
      const next = { ...prev, ...updates }
      saveMarkerImageToMap(next)
      updateDraftMarkerSource(next)
      return next
    })
  }

  const handleCloseModal = () => {
    updateDraftMarkerSource(null)
    setOpen(false)
  }

  const handleSave = () => {
    const feature = {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [markerData.lon, markerData.lat] },
      properties: { id: markerData.id, name: markerData.name },
    }

    saveMarkerImageToMap(markerData)
    updateDraftMarkerSource(null)
    addDrawnLayer({
      id: markerData.id,
      name: markerData.name,
      tool: 'marker',
      visible: true,
      coordinates: [markerData.lon, markerData.lat],
      properties: { ...markerData },
      feature,
      createdAt: Date.now(),
    })

    onDrawEnd?.({
      id: markerData.id,
      tool: 'marker',
      feature,
      coordinates: [markerData.lon, markerData.lat],
      properties: { ...markerData },
    })

    setOpen(false)
    toast.success('Marker saved')
  }

  const handleDelete = () => {
    if (map && map.hasImage(`marker-img-${markerData.id}`)) {
      map.removeImage(`marker-img-${markerData.id}`)
    }
    updateDraftMarkerSource(null)
    removeDrawnLayer(markerData.id)
    onDrawDelete?.({ id: markerData.id, tool: 'marker' })
    setOpen(false)
    toast.info('Marker removed')
  }

  const isExisting = markersRef.current.some((m) => m.id === markerData.id)

  return (
    <>
      <button
        type="button"
        className={`mlt-icon-btn ${isDrawing ? 'mlt-icon-btn-active' : ''}`}
        title={isDrawing ? 'Click on map to drop marker' : 'Draw / Place Marker'}
        onClick={() => setIsDrawing(!isDrawing)}
      >
        <PinIcon size={18} />
      </button>

      <Modal
        open={open}
        onClose={handleCloseModal}
        title={isExisting ? 'Edit Marker' : 'New Marker'}
        footer={
          <>
            {isExisting && (
              <button
                type="button"
                className="mlt-btn mlt-btn-danger"
                onClick={handleDelete}
                style={{ marginRight: 'auto' }}
              >
                <TrashIcon size={14} />
                <span>Delete</span>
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
            value={markerData.name}
            onChange={(e) => handlePropertyChange({ name: e.target.value })}
            placeholder="e.g. Landmark Pin"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div className="mlt-form-group">
            <label className="mlt-form-label">Latitude</label>
            <input
              type="number"
              step="any"
              className="mlt-input"
              value={markerData.lat}
              onChange={(e) =>
                handlePropertyChange({ lat: Number(e.target.value) })
              }
            />
          </div>
          <div className="mlt-form-group">
            <label className="mlt-form-label">Longitude</label>
            <input
              type="number"
              step="any"
              className="mlt-input"
              value={markerData.lon}
              onChange={(e) =>
                handlePropertyChange({ lon: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div className="mlt-form-group">
            <label className="mlt-form-label">Pin Color</label>
            <input
              type="color"
              className="mlt-color-picker"
              value={markerData.markerColor}
              onChange={(e) =>
                handlePropertyChange({ markerColor: e.target.value })
              }
            />
          </div>
          <div className="mlt-form-group">
            <label className="mlt-form-label">Symbol Color</label>
            <input
              type="color"
              className="mlt-color-picker"
              value={markerData.iconColor}
              onChange={(e) =>
                handlePropertyChange({ iconColor: e.target.value })
              }
            />
          </div>
        </div>

        <div className="mlt-form-group">
          <label className="mlt-form-label">Symbol Icon</label>
          <select
            className="mlt-select"
            value={markerData.iconType}
            onChange={(e) =>
              handlePropertyChange({ iconType: e.target.value })
            }
          >
            <option value="star">Star</option>
            <option value="circle">Circle</option>
            <option value="square">Square</option>
            <option value="pin">Simple Pin</option>
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="mlt-form-group">
            <label className="mlt-form-label">Size ({markerData.size}px)</label>
            <input
              type="range"
              className="mlt-slider"
              min={20}
              max={64}
              value={markerData.size}
              onChange={(e) =>
                handlePropertyChange({ size: Number(e.target.value) })
              }
            />
          </div>
          <div className="mlt-form-group">
            <label className="mlt-form-label">Opacity ({markerData.opacity}%)</label>
            <input
              type="range"
              className="mlt-slider"
              min={10}
              max={100}
              value={markerData.opacity}
              onChange={(e) =>
                handlePropertyChange({ opacity: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <div
          style={{
            marginTop: '6px',
            paddingTop: '10px',
            borderTop: '1px solid var(--mlt-border)',
          }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              color: 'var(--mlt-text-muted)',
              marginBottom: '6px',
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
                      type: 'Point',
                      coordinates: [markerData.lon, markerData.lat],
                    },
                    properties: { name: markerData.name },
                  })
                )
                toast.success('Copied GeoJSON to clipboard')
              }}
            >
              <CopyIcon size={13} />
              <span>Copy GeoJSON</span>
            </button>
          </div>

          <ExtraActionButtons
            actions={mergedActions}
            context={{
              tool: 'marker',
              feature: {
                type: 'Feature',
                geometry: {
                  type: 'Point',
                  coordinates: [markerData.lon, markerData.lat],
                },
                properties: { ...markerData },
              },
              coordinates: [markerData.lon, markerData.lat],
              properties: { ...markerData },
              map,
              closeModal: () => setOpen(false),
            }}
          />
        </div>
      </Modal>
    </>
  )
}

export default DrawMarkerControl
