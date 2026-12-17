import { useState, type DragEvent, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from '../../../shared/components/ui/Toast'
import { downloadGeoJSON } from '../../../shared/utils/export'
import { useDrawLayers } from '../context/DrawLayersContext'
import type { DrawnLayerItem, ToolItemConfig } from '../types/mapTools.types'
import { CloseIcon, DownloadIcon, LayersIcon, TrashIcon } from '../ui/Icons'
import { Popover } from '../ui/Popover'
import { DrawLayerRow } from './DrawLayerRow'

export function DrawLayerManagerControl(_props?: { config?: ToolItemConfig }) {
  const { t } = useTranslation()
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

  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  const open = Boolean(anchorEl)

  const handleClose = () => {
    setAnchorEl(null)
    setEditingId(null)
  }

  const displayItems = [...drawnLayers].reverse().map((layer, displayIdx) => ({
    layer,
    actualIdx: drawnLayers.length - 1 - displayIdx,
  }))

  const handleDragStart = (e: DragEvent<HTMLDivElement>, actualIdx: number) => {
    setDraggedIndex(actualIdx)
    e.dataTransfer.effectAllowed = 'move'
    try {
      e.dataTransfer.setData('text/plain', `${actualIdx}`)
    } catch {
      // Ignore
    }
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>, actualIdx: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (dragOverIndex !== actualIdx) setDragOverIndex(actualIdx)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>, targetActualIdx: number) => {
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

  const startRename = (layer: DrawnLayerItem) => {
    setEditingId(layer.id)
    setEditingName(layer.name || '')
  }

  const saveRename = (id: string) => {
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
            ...(l.feature?.properties || {}),
            id: l.id,
            name: l.name,
            tool: l.tool,
            ...(l.metrics || {}),
          },
        })),
    }
    downloadGeoJSON(fc, `mapstack-drawings-${Date.now()}.geojson`)
    toast.success(
      t('mapTools.drawManager.exportedToast', { count: fc.features.length })
    )
  }

  const allVisible =
    drawnLayers.length > 0 && drawnLayers.every((l) => l.visible !== false)

  return (
    <>
      <button
        type="button"
        className={`mlt-icon-btn ${open ? 'mlt-icon-btn-active' : ''}`}
        onClick={(e: MouseEvent<HTMLButtonElement>) =>
          setAnchorEl(anchorEl ? null : e.currentTarget)
        }
        title={t('mapTools.drawManager.tooltip', {
          count: drawnLayers.length,
        })}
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
                {t('mapTools.drawManager.title')}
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
                  title={
                    allVisible
                      ? t('mapTools.drawManager.hideAllTitle')
                      : t('mapTools.drawManager.showAllTitle')
                  }
                >
                  {allVisible
                    ? t('mapTools.common.hideAll')
                    : t('mapTools.common.showAll')}
                </button>
              )}
              <button
                type="button"
                className="mlt-icon-btn"
                style={{ width: 22, height: 22 }}
                onClick={handleClose}
                title={t('mapTools.common.close')}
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
                {t('mapTools.drawManager.emptyTitle')}
              </span>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.78rem',
                  lineHeight: 1.4,
                  maxWidth: 240,
                }}
              >
                {t('mapTools.drawManager.emptyDesc')}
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
                paddingInlineEnd: 4,
                flex: 1,
                minHeight: 60,
              }}
            >
              {displayItems.map(({ layer, actualIdx }) => (
                <DrawLayerRow
                  key={layer.id}
                  layer={layer}
                  actualIdx={actualIdx}
                  isEditing={editingId === layer.id}
                  editingName={editingName}
                  isDragging={draggedIndex === actualIdx}
                  isDragTarget={
                    dragOverIndex === actualIdx && draggedIndex !== actualIdx
                  }
                  onDragStart={handleDragStart}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onDragEnd={handleDragEnd}
                  onStartRename={startRename}
                  onEditingNameChange={setEditingName}
                  onSaveRename={saveRename}
                  onCancelRename={() => setEditingId(null)}
                  onZoom={zoomToLayer}
                  onToggleVisibility={toggleLayerVisibility}
                  onDelete={removeDrawnLayer}
                />
              ))}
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
                  {t('mapTools.drawManager.visibleCount', {
                    visible: drawnLayers.filter((l) => l.visible !== false)
                      .length,
                    total: drawnLayers.length,
                  })}
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="mlt-btn mlt-btn-outlined"
                    style={{ fontSize: '0.7rem', padding: '3px 8px' }}
                    onClick={handleExportAll}
                    title={t('mapTools.drawManager.exportTooltip')}
                  >
                    <DownloadIcon size={12} />
                    {t('mapTools.common.export')}
                  </button>
                  <button
                    type="button"
                    className="mlt-btn mlt-btn-danger"
                    style={{ fontSize: '0.7rem', padding: '3px 8px' }}
                    onClick={clearAllDrawnLayers}
                  >
                    <TrashIcon size={12} />
                    {t('mapTools.common.clearAll')}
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
