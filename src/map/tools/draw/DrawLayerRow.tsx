import type { DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from '../../../shared/components/ui/Toast'
import type { DrawnLayerItem } from '../types/mapTools.types'
import {
  CheckIcon,
  CircleIcon,
  EyeIcon,
  EyeOffIcon,
  FreehandIcon,
  GpsIcon,
  GripIcon,
  LineIcon,
  PinIcon,
  PolygonIcon,
  RectangleIcon,
  SplitIcon,
  TrashIcon,
} from '../ui/Icons'

function getToolIcon(tool: string) {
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

function getLayerColor(layer: DrawnLayerItem): string {
  const props = layer.properties
  return (
    (props?.fillColor as string) ||
    (props?.outlineColor as string) ||
    (props?.lineColor as string) ||
    (props?.color as string) ||
    (props?.markerColor as string) ||
    '#007aff'
  )
}

export interface DrawLayerRowProps {
  layer: DrawnLayerItem
  actualIdx: number
  isEditing: boolean
  editingName: string
  isDragging: boolean
  isDragTarget: boolean
  onDragStart: (e: DragEvent<HTMLDivElement>, idx: number) => void
  onDragOver: (e: DragEvent<HTMLDivElement>, idx: number) => void
  onDrop: (e: DragEvent<HTMLDivElement>, idx: number) => void
  onDragEnd: () => void
  onStartRename: (layer: DrawnLayerItem) => void
  onEditingNameChange: (name: string) => void
  onSaveRename: (id: string) => void
  onCancelRename: () => void
  onZoom: (id: string) => void
  onToggleVisibility: (id: string) => void
  onDelete: (id: string) => void
}

export function DrawLayerRow({
  layer,
  actualIdx,
  isEditing,
  editingName,
  isDragging,
  isDragTarget,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onStartRename,
  onEditingNameChange,
  onSaveRename,
  onCancelRename,
  onZoom,
  onToggleVisibility,
  onDelete,
}: DrawLayerRowProps) {
  const { t } = useTranslation()
  const ToolIcon = getToolIcon(layer.tool)
  const color = getLayerColor(layer)
  const isHidden = layer.visible === false

  const toolLabel = layer.tool
    ? t(`mapTools.drawManager.tools.${layer.tool}`, {
        defaultValue: layer.tool.charAt(0).toUpperCase() + layer.tool.slice(1),
      })
    : t('mapTools.drawManager.tools.layer')
  const parts = [toolLabel]
  if (layer.metrics?.areaSqKm) {
    parts.push(`${layer.metrics.areaSqKm} ${t('mapTools.common.km2')}`)
  }
  if (layer.metrics?.radiusKm) {
    parts.push(`r: ${layer.metrics.radiusKm} ${t('mapTools.common.km')}`)
  }
  if (layer.metrics?.distanceKm) {
    parts.push(`${layer.metrics.distanceKm} ${t('mapTools.common.km')}`)
  }
  const subtitleText = parts.join(' · ')

  return (
    <div
      className={`mlt-draw-layer-item ${isHidden ? 'hidden' : ''}`}
      draggable
      onDragStart={(e) => onDragStart(e, actualIdx)}
      onDragOver={(e) => onDragOver(e, actualIdx)}
      onDrop={(e) => onDrop(e, actualIdx)}
      onDragEnd={onDragEnd}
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
        backgroundColor: isDragTarget ? 'rgba(0, 122, 255, 0.12)' : undefined,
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
        title={t('mapTools.drawManager.dragReorder')}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <input
              type="text"
              value={editingName}
              onChange={(e) => onEditingNameChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSaveRename(layer.id)
                if (e.key === 'Escape') onCancelRename()
              }}
              autoFocus
              className="mlt-input"
              style={{ fontSize: '0.78rem', padding: '2px 6px' }}
            />
            <button
              type="button"
              onClick={() => onSaveRename(layer.id)}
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
            onDoubleClick={() => onStartRename(layer)}
            style={{
              display: 'block',
              fontSize: '0.8rem',
              fontWeight: 600,
              lineHeight: 1.25,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              color: isHidden ? 'var(--mlt-text-secondary)' : 'var(--mlt-text)',
            }}
            title={t('mapTools.drawManager.renameHint', { name: layer.name })}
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

      <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
        <button
          type="button"
          className="mlt-icon-btn"
          style={{ width: 24, height: 24 }}
          onClick={() => onZoom(layer.id)}
          title={t('mapTools.drawManager.zoomToLayer')}
        >
          <GpsIcon size={13} />
        </button>

        <button
          type="button"
          className="mlt-icon-btn"
          style={{ width: 24, height: 24 }}
          onClick={() => onToggleVisibility(layer.id)}
          title={
            isHidden
              ? t('mapTools.drawManager.showLayer')
              : t('mapTools.drawManager.hideLayer')
          }
        >
          {isHidden ? (
            <EyeOffIcon size={14} color="var(--mlt-text-secondary)" />
          ) : (
            <EyeIcon size={14} color="var(--mlt-primary, #007aff)" />
          )}
        </button>

        <button
          type="button"
          className="mlt-icon-btn"
          style={{ width: 24, height: 24 }}
          onClick={() => {
            onDelete(layer.id)
            toast.info(
              t('mapTools.drawManager.deletedLayer', { name: layer.name })
            )
          }}
          title={t('mapTools.drawManager.deleteLayer')}
        >
          <TrashIcon size={13} color="var(--mlt-danger, #ff3b30)" />
        </button>
      </div>
    </div>
  )
}
