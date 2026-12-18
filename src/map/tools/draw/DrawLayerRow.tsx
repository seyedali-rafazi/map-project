import type { DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Input } from '@/shared/components/ui'
import { toast } from '@/shared/components/ui/Toast'
import { cn } from '@/shared/lib/utils'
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
      draggable
      onDragStart={(e) => onDragStart(e, actualIdx)}
      onDragOver={(e) => onDragOver(e, actualIdx)}
      onDrop={(e) => onDrop(e, actualIdx)}
      onDragEnd={onDragEnd}
      className={cn(
        'flex h-12 min-h-12 shrink-0 cursor-grab items-center gap-2 rounded-lg border border-white/10 bg-white/[0.05] px-2 transition-all hover:bg-white/[0.09]',
        isHidden && 'bg-white/[0.02] opacity-45',
        isDragging && 'opacity-40',
        isDragTarget && 'border-dashed border-sky-400 bg-sky-500/12'
      )}
    >
      <div
        className="flex shrink-0 items-center text-muted-foreground"
        title={t('mapTools.drawManager.dragReorder')}
      >
        <GripIcon size={14} className="opacity-45" />
      </div>

      <div
        className="flex size-[26px] shrink-0 items-center justify-center rounded-md"
        style={{
          backgroundColor: `${color}18`,
          border: `1.5px solid ${color}`,
        }}
      >
        <ToolIcon size={13} color={color} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 overflow-hidden">
        {isEditing ? (
          <div className="flex items-center gap-1">
            <Input
              type="text"
              value={editingName}
              onChange={(e) => onEditingNameChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSaveRename(layer.id)
                if (e.key === 'Escape') onCancelRename()
              }}
              autoFocus
              className="h-6 px-1.5 text-[0.78rem]"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="size-6 text-sky-400"
              onClick={() => onSaveRename(layer.id)}
            >
              <CheckIcon size={12} />
            </Button>
          </div>
        ) : (
          <span
            onDoubleClick={() => onStartRename(layer)}
            className={cn(
              'block truncate text-[0.8rem] leading-tight font-semibold',
              isHidden ? 'text-muted-foreground' : 'text-foreground'
            )}
            title={t('mapTools.drawManager.renameHint', { name: layer.name })}
          >
            {layer.name}
          </span>
        )}

        <span
          className="block truncate text-[0.7rem] leading-tight text-muted-foreground"
          title={subtitleText}
        >
          {subtitleText}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="size-6 p-0 text-slate-300 hover:bg-white/12 hover:text-white"
          onClick={() => onZoom(layer.id)}
          title={t('mapTools.drawManager.zoomToLayer')}
        >
          <GpsIcon size={13} />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="size-6 p-0 hover:bg-white/12"
          onClick={() => onToggleVisibility(layer.id)}
          title={
            isHidden
              ? t('mapTools.drawManager.showLayer')
              : t('mapTools.drawManager.hideLayer')
          }
        >
          {isHidden ? (
            <EyeOffIcon size={14} className="text-muted-foreground" />
          ) : (
            <EyeIcon size={14} className="text-sky-400" />
          )}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="size-6 p-0 text-red-400 hover:bg-red-500/15 hover:text-red-300"
          onClick={() => {
            onDelete(layer.id)
            toast.info(
              t('mapTools.drawManager.deletedLayer', { name: layer.name })
            )
          }}
          title={t('mapTools.drawManager.deleteLayer')}
        >
          <TrashIcon size={13} />
        </Button>
      </div>
    </div>
  )
}
