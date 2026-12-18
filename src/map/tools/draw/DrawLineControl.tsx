import { useTranslation } from 'react-i18next'
import { Input, Label, Slider } from '@/shared/components/ui'
import { useMapTool } from '../context/MapToolContext'
import { CheckIcon, LineIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
import { ToolIconButton } from '../ui/ToolIconButton'
import type { DrawControlProps } from './DrawCircleControl'
import { DrawModalFooter } from './DrawModalFooter'
import { DrawQuickActions } from './DrawQuickActions'
import { useDrawLine } from './useDrawLine'

export function DrawLineControl({
  config,
  extraActions: propExtraActions,
}: DrawControlProps) {
  const { t } = useTranslation()
  const { extraActions: contextExtraActions } = useMapTool()
  const mergedActions =
    propExtraActions || config?.extraActions || contextExtraActions

  const {
    map,
    isDrawingLine,
    setIsDrawingLine,
    hasEnoughPoints,
    handleFinishDrawing,
    open,
    setOpen,
    lineData,
    isExisting,
    handleCloseModal,
    handlePropertyChange,
    handleSave,
    handleDelete,
  } = useDrawLine()

  const lineFeature = {
    type: 'Feature' as const,
    geometry: {
      type: 'LineString' as const,
      coordinates: lineData.coordinates,
    },
    properties: { ...lineData },
  }

  return (
    <>
      <ToolIconButton
        active={isDrawingLine}
        onClick={() => setIsDrawingLine(!isDrawingLine)}
        tooltip={
          isDrawingLine
            ? t('mapTools.line.activeTooltip')
            : t('mapTools.line.idleTooltip')
        }
      >
        <LineIcon size={18} />
      </ToolIconButton>

      {isDrawingLine && hasEnoughPoints && (
        <ToolIconButton
          compact
          onClick={handleFinishDrawing}
          tooltip={t('mapTools.line.finishTooltip')}
          className="bg-emerald-500 text-white shadow-[0_2px_6px_rgba(16,185,129,0.4)] hover:bg-emerald-600 hover:text-white"
        >
          <CheckIcon size={16} />
        </ToolIconButton>
      )}

      <Modal
        open={open}
        onClose={handleCloseModal}
        title={
          isExisting
            ? t('mapTools.line.editTitle')
            : t('mapTools.line.newTitle')
        }
        footer={
          <DrawModalFooter
            isExisting={isExisting}
            onDelete={handleDelete}
            onCancel={handleCloseModal}
            onSave={handleSave}
          />
        }
      >
        <div className="flex flex-col gap-1.5">
          <Label>{t('mapTools.common.nameLabel')}</Label>
          <Input
            type="text"
            value={lineData.name}
            onChange={(e) => handlePropertyChange({ name: e.target.value })}
            placeholder={t('mapTools.line.placeholder')}
          />
        </div>

        {lineData.distanceKm !== undefined && (
          <div className="text-[0.85rem] font-semibold text-sky-400">
            {t('mapTools.line.totalLength', { distance: lineData.distanceKm })}
          </div>
        )}

        <div className="grid grid-cols-2 items-center gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>{t('mapTools.line.lineColor')}</Label>
            <input
              type="color"
              className="h-9 w-full cursor-pointer rounded-lg border border-white/15 bg-white/10 p-0.5"
              value={lineData.lineColor}
              onChange={(e) =>
                handlePropertyChange({ lineColor: e.target.value })
              }
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>
              {t('mapTools.line.widthLabel', { width: lineData.lineWidth })}
            </Label>
            <Slider
              min={1}
              max={16}
              step={1}
              value={[lineData.lineWidth]}
              onValueChange={([val]) => {
                if (val !== undefined) handlePropertyChange({ lineWidth: val })
              }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label>
            {t('mapTools.common.opacity', { value: lineData.opacity })}
          </Label>
          <Slider
            min={10}
            max={100}
            step={1}
            value={[lineData.opacity]}
            onValueChange={([val]) => {
              if (val !== undefined) handlePropertyChange({ opacity: val })
            }}
          />
        </div>

        <DrawQuickActions
          copyPayload={JSON.stringify({
            type: 'Feature',
            geometry: lineFeature.geometry,
            properties: {
              name: lineData.name,
              distanceKm: lineData.distanceKm,
            },
          })}
          copySuccessMessage={t('mapTools.line.copiedToast')}
          actions={mergedActions}
          context={{
            tool: 'line',
            feature: lineFeature,
            coordinates: lineData.coordinates,
            properties: { ...lineData },
            metrics: { distanceKm: lineData.distanceKm },
            map,
            closeModal: () => setOpen(false),
          }}
        />
      </Modal>
    </>
  )
}
