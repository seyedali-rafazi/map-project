import { useState } from 'react'
import {
  LayersIcon,
  EyeIcon,
  EyeOffIcon,
  TrashIcon,
  GripIcon,
  GpsIcon,
  CheckIcon,
  CloseIcon,
  RectangleIcon,
  CircleIcon,
  PolygonIcon,
  LineIcon,
  FreehandIcon,
  PinIcon,
  SplitIcon,
  DownloadIcon,
} from '../ui/Icons'
import { useDrawLayers } from '../../context/DrawLayersContext'
import { Popover } from '../ui/Popover'
import { downloadGeoJSON } from '../../utils/exportUtils'
import { toast } from '../../context/ToastContext'

function getToolIcon(tool) {
  switch (tool) {
    case 'rectangle':
      return RectangleIcon
    case 'circle':
      return CircleIcon
    case 'polygon':
      return PolygonIcon
    case 'line':
      return LineIcon
    case 'freedraw':
      return FreehandIcon
    case 'marker':
      return PinIcon
    case 'intersection':
      return SplitIcon
    default:
      return RectangleIcon
  }
}

function getLayerColor(layer) {
  return (
    layer.properties?.fillColor ||
    layer.properties?.outlineColor ||
    layer.properties?.lineColor ||
    layer.properties?.color ||
    layer.properties?.markerColor ||
    '#007aff'
  )
}

function formatLayerSubtitle(layer) {
  const toolLabel = layer.tool
    ? layer.tool.charAt(0).toUpperCase() + layer.tool.slice(1)
    : 'Layer'
  const parts = [toolLabel]
  if (layer.metrics?.areaSqKm) parts.push(`${layer.metrics.areaSqKm} km²`)
  if (layer.metrics?.radiusKm) parts.push(`r: ${layer.metrics.radiusKm} km`)
  if (layer.metrics?.distanceKm) parts.push(`${layer.metrics.distanceKm} km`)
  return parts.join(' · ')
}

export function DrawLayerManagerControl(_props?: any) {
  const {
    drawnLayers,
    removeDrawnLayer,
    reorderDrawnLayers,
    toggleLayerVisibility,
    setAllDrawnLayersVisibility,
    zoomToLayer,
    clearAllDrawnLayers,
    updateDrawnLayer,
  } = useDrawLayers()

  const [anchorEl, setAnchorEl] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [editingName, setEditingName] = useState('')
  const [draggedIndex, setDraggedIndex] = useState(null)
  const [dragOverIndex, setDragOverIndex] = useState(null)

  const open = Boolean(anchorEl)

  const handleClick = (e) => {
    setAnchorEl(anchorEl ? null : e.currentTarget)
  }

  const handleClose = () => {
    setAnchorEl(null)
    setEditingId(null)
  }

  const displayItems = [...drawnLayers].reverse().map((layer, displayIdx) => ({
    layer,
    displayIdx,
    actualIdx: drawnLayers.length - 1 - displayIdx,
  }))

  const handleDragStart = (e, actualIdx) => {
    setDraggedIndex(actualIdx)
    e.dataTransfer.effectAllowed = 'move'
    try {
      e.dataTransfer.setData('text/plain', `${actualIdx}`)
    } catch {
      // ignore
    }
  }

  const handleDragOver = (e, actualIdx) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (dragOverIndex !== actualIdx) {
      setDragOverIndex(actualIdx)
    }
  }

  const handleDrop = (e, targetActualIdx) => {
    e.preventDefault()
    if (draggedIndex !== null && draggedIndex !== targetActualIdx) {
      reorderDrawnLayers(draggedIndex, targetActualIdx)
    }
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
    setDragOverIndex(null)
  }

  const startRename = (layer) => {
    setEditingId(layer.id)
    setEditingName(layer.name || '')
  }

  const saveRename = (id) => {
    if (editingName.trim()) {
      updateDrawnLayer(id, { name: editingName.trim() })
    }
    setEditingId(null)
  }

  const handleExportAll = () => {
    const fc = {
      type: 'FeatureCollection',
      features: drawnLayers
        .filter((l) => l.feature)
        .map((l) => ({
          ...l.feature,
          properties: {
            ...(l.feature.properties || {}),
            id: l.id,
            name: l.name,
            tool: l.tool,
            ...(l.metrics || {}),
          },
        })),
    }
    downloadGeoJSON(fc, `mapstack-drawings-${Date.now()}.geojson`)
    toast.success(`Exported ${fc.features.length} feature(s) as GeoJSON`)
  }

  const allVisible =
    drawnLayers.length > 0 && drawnLayers.every((l) => l.visible !== false)

  return (
    <>
      <button
        type="button"
        className={`mlt-icon-btn ${open ? 'mlt-icon-btn-active' : ''}`}
        onClick={handleClick}
        title={`Drawn Layers Manager (${drawnLayers.length})`}
        style={{ position: 'relative' }}
      >
        <LayersIcon size={18} />
        {drawnLayers.length > 0 && (
          <span className="mlt-draw-badge">{drawnLayers.length}</span>
        )}
      </button>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        width={340}
        placement="auto"
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            maxHeight: '100%',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <LayersIcon size={16} color="var(--mlt-primary, #007aff)" />
              <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                Drawn Layers
              </span>
              <span
                style={{
                  fontSize: '0.75rem',
                  color: 'var(--mlt-text-secondary)',
                  backgroundColor: 'rgba(0, 0, 0, 0.06)',
                  padding: '1px 6px',
                  borderRadius: '10px',
                  fontWeight: 600,
                }}
              >
                {drawnLayers.length}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {drawnLayers.length > 0 && (
                <button
                  type="button"
                  className="mlt-btn mlt-btn-secondary"
                  onClick={() => setAllDrawnLayersVisibility(!allVisible)}
                  style={{ fontSize: '0.7rem', padding: '2px 7px' }}
                  title={allVisible ? 'Hide all layers' : 'Show all layers'}
                >
                  {allVisible ? 'Hide All' : 'Show All'}
                </button>
              )}
              <button
                type="button"
                className="mlt-icon-btn"
                style={{ width: 22, height: 22 }}
                onClick={handleClose}
                title="Close"
              >
                <CloseIcon size={14} />
              </button>
            </div>
          </div>

          <div className="mlt-popover-divider" />

          {drawnLayers.length === 0 ? (
            <div
              style={{
                padding: '24px 12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: 8,
                color: 'var(--mlt-text-secondary)',
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  backgroundColor: 'rgba(0, 122, 255, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--mlt-primary, #007aff)',
                }}
              >
                <LayersIcon size={22} />
              </div>
              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                No Drawn Layers
              </span>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.78rem',
                  lineHeight: 1.4,
                  maxWidth: 240,
                }}
              >
                Draw markers, lines, rectangles, circles, or polygons. They will
                appear here to manage, reorder, export, and toggle visibility.
              </p>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                maxHeight: 'min(320px, calc(100vh - 260px))',
                overflowY: 'auto',
                paddingRight: 4,
                flex: 1,
                minHeight: 60,
              }}
            >
              {displayItems.map(({ layer, actualIdx }) => {
                const ToolIcon = getToolIcon(layer.tool)
                const color = getLayerColor(layer)
                const isHidden = layer.visible === false
                const isEditing = editingId === layer.id
                const isDragging = draggedIndex === actualIdx
                const isDragTarget =
                  dragOverIndex === actualIdx && draggedIndex !== actualIdx
                const subtitleText = formatLayerSubtitle(layer)

                return (
                  <div
                    key={layer.id}
                    className={`mlt-draw-layer-item ${isHidden ? 'hidden' : ''}`}
                    draggable
                    onDragStart={(e) => handleDragStart(e, actualIdx)}
                    onDragOver={(e) => handleDragOver(e, actualIdx)}
                    onDrop={(e) => handleDrop(e, actualIdx)}
                    onDragEnd={handleDragEnd}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      height: 48,
                      minHeight: 48,
                      flexShrink: 0,
                      boxSizing: 'border-box',
                      padding: '0 8px',
                      borderRadius: '8px',
                      backgroundColor: isDragTarget
                        ? 'rgba(0, 122, 255, 0.12)'
                        : undefined,
                      border: isDragTarget
                        ? '1px dashed var(--mlt-primary, #007aff)'
                        : undefined,
                      opacity: isDragging ? 0.4 : undefined,
                      cursor: 'grab',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        color: 'var(--mlt-text-secondary)',
                        flexShrink: 0,
                      }}
                      title="Drag to reorder"
                    >
                      <GripIcon size={14} style={{ opacity: 0.45 }} />
                    </div>

                    <div
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: '6px',
                        backgroundColor: `${color}18`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        border: `1.5px solid ${color}`,
                      }}
                    >
                      <ToolIcon size={13} color={color} />
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        gap: 2,
                        flex: 1,
                        minWidth: 0,
                        overflow: 'hidden',
                      }}
                    >
                      {isEditing ? (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveRename(layer.id)
                              if (e.key === 'Escape') setEditingId(null)
                            }}
                            autoFocus
                            className="mlt-input"
                            style={{ fontSize: '0.78rem', padding: '2px 6px' }}
                          />
                          <button
                            type="button"
                            onClick={() => saveRename(layer.id)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              padding: 2,
                              color: 'var(--mlt-primary, #007aff)',
                            }}
                          >
                            <CheckIcon size={12} />
                          </button>
                        </div>
                      ) : (
                        <span
                          onDoubleClick={() => startRename(layer)}
                          style={{
                            display: 'block',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            lineHeight: 1.25,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            color: isHidden
                              ? 'var(--mlt-text-secondary)'
                              : 'var(--mlt-text)',
                          }}
                          title={`${layer.name} (Double-click to rename)`}
                        >
                          {layer.name}
                        </span>
                      )}

                      <span
                        style={{
                          display: 'block',
                          fontSize: '0.7rem',
                          lineHeight: 1.25,
                          color: 'var(--mlt-text-secondary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={subtitleText}
                      >
                        {subtitleText}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2,
                        flexShrink: 0,
                      }}
                    >
                      <button
                        type="button"
                        className="mlt-icon-btn"
                        style={{ width: 24, height: 24 }}
                        onClick={() => zoomToLayer(layer.id)}
                        title="Zoom to layer"
                      >
                        <GpsIcon size={13} />
                      </button>

                      <button
                        type="button"
                        className="mlt-icon-btn"
                        style={{ width: 24, height: 24 }}
                        onClick={() => toggleLayerVisibility(layer.id)}
                        title={isHidden ? 'Show layer' : 'Hide layer'}
                      >
                        {isHidden ? (
                          <EyeOffIcon
                            size={14}
                            color="var(--mlt-text-secondary)"
                          />
                        ) : (
                          <EyeIcon
                            size={14}
                            color="var(--mlt-primary, #007aff)"
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        className="mlt-icon-btn"
                        style={{ width: 24, height: 24 }}
                        onClick={() => {
                          removeDrawnLayer(layer.id)
                          toast.info(`Deleted ${layer.name}`)
                        }}
                        title="Delete layer"
                      >
                        <TrashIcon
                          size={13}
                          color="var(--mlt-danger, #ff3b30)"
                        />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {drawnLayers.length > 0 && (
            <>
              <div className="mlt-popover-divider" />
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span
                  style={{
                    fontSize: '0.72rem',
                    color: 'var(--mlt-text-secondary)',
                  }}
                >
                  {drawnLayers.filter((l) => l.visible !== false).length}/
                  {drawnLayers.length} visible
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="mlt-btn mlt-btn-outlined"
                    style={{ fontSize: '0.7rem', padding: '3px 8px' }}
                    onClick={handleExportAll}
                    title="Download all drawn shapes as GeoJSON"
                  >
                    <DownloadIcon size={12} />
                    Export
                  </button>
                  <button
                    type="button"
                    className="mlt-btn mlt-btn-danger"
                    style={{ fontSize: '0.7rem', padding: '3px 8px' }}
                    onClick={clearAllDrawnLayers}
                  >
                    <TrashIcon size={12} />
                    Clear All
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </Popover>
    </>
  )
}

export default DrawLayerManagerControl
