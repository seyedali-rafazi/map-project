import { useState, type DragEvent, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Button, Separator } from '@/shared/components/ui'
import { toast } from '@/shared/components/ui/Toast'
import { downloadGeoJSON } from '@/shared/utils/export'
import { useDrawLayers } from '../context/DrawLayersContext'
import type { DrawnLayerItem, ToolItemConfig } from '../types/mapTools.types'
import { CloseIcon, DownloadIcon, LayersIcon, TrashIcon } from '../ui/Icons'
import { Popover } from '../ui/Popover'
import { ToolIconButton } from '../ui/ToolIconButton'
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
      <ToolIconButton
        active={open}
        onClick={(e: MouseEvent<HTMLButtonElement>) =>
          setAnchorEl(anchorEl ? null : e.currentTarget)
        }
        tooltip={t('mapTools.drawManager.tooltip', {
          count: drawnLayers.length,
        })}
      >
        <LayersIcon size={18} />
        {drawnLayers.length > 0 && (
          <span className="pointer-events-none absolute top-0.5 right-0.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-primary px-0.5 text-[9px] font-bold text-white shadow-xs">
            {drawnLayers.length}
          </span>
        )}
      </ToolIconButton>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        width={340}
        placement="auto"
      >
        <div className="flex max-h-full flex-col gap-2.5 overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <LayersIcon size={16} className="text-sky-400" />
              <span className="text-[0.92rem] font-bold">
                {t('mapTools.drawManager.title')}
              </span>
              <Badge variant="secondary" className="px-1.5 py-0 text-[0.72rem]">
                {drawnLayers.length}
              </Badge>
            </div>

            <div className="flex items-center gap-1">
              {drawnLayers.length > 0 && (
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => setAllDrawnLayersVisibility(!allVisible)}
                  title={
                    allVisible
                      ? t('mapTools.drawManager.hideAllTitle')
                      : t('mapTools.drawManager.showAllTitle')
                  }
                >
                  {allVisible
                    ? t('mapTools.common.hideAll')
                    : t('mapTools.common.showAll')}
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="size-6 p-0"
                onClick={handleClose}
                title={t('mapTools.common.close')}
              >
                <CloseIcon size={14} />
              </Button>
            </div>
          </div>

          <Separator className="bg-border" />

          {drawnLayers.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-3 py-6 text-center text-muted-foreground">
              <div className="flex size-11 items-center justify-center rounded-full bg-sky-500/12 text-sky-400">
                <LayersIcon size={22} />
              </div>
              <span className="text-[0.88rem] font-semibold text-foreground/90">
                {t('mapTools.drawManager.emptyTitle')}
              </span>
              <p className="m-0 max-w-[240px] text-[0.78rem] leading-snug">
                {t('mapTools.drawManager.emptyDesc')}
              </p>
            </div>
          ) : (
            <div className="thin-scrollbar flex min-h-[60px] max-h-[min(320px,calc(100vh-260px))] flex-1 flex-col gap-1.5 overflow-y-auto pe-1">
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
              <Separator className="bg-border" />
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[0.72rem] text-muted-foreground">
                  {t('mapTools.drawManager.visibleCount', {
                    visible: drawnLayers.filter((l) => l.visible !== false)
                      .length,
                    total: drawnLayers.length,
                  })}
                </span>
                <div className="flex gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={handleExportAll}
                    title={t('mapTools.drawManager.exportTooltip')}
                  >
                    <DownloadIcon size={12} />
                    {t('mapTools.common.export')}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive-ghost"
                    size="xs"
                    onClick={clearAllDrawnLayers}
                  >
                    <TrashIcon size={12} />
                    {t('mapTools.common.clearAll')}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </Popover>
    </>
  )
}
