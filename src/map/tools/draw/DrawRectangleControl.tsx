import { useTranslation } from 'react-i18next'
import { Input, Label, Slider } from '@/shared/components/ui'
import { buildRectRing } from '../../core/mapUtils'
import { useMapTool } from '../context/MapToolContext'
import { RectangleIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
import { ToolIconButton } from '../ui/ToolIconButton'
import type { DrawControlProps } from './DrawCircleControl'
import { DrawModalFooter } from './DrawModalFooter'
import { DrawQuickActions } from './DrawQuickActions'
import { useDrawRectangle } from './useDrawRectangle'

export function DrawRectangleControl({
  config,
  extraActions: propExtraActions,
}: DrawControlProps) {
  const { t } = useTranslation()
  const { extraActions: contextExtraActions } = useMapTool()
  const mergedActions =
    propExtraActions || config?.extraActions || contextExtraActions

  const {
    map,
    isRectMode,
    setIsRectMode,
    open,
    setOpen,
    rectData,
    isExisting,
    handleCloseModal,
    handlePropertyChange,
    handleSave,
    handleDelete,
  } = useDrawRectangle()

  const rectFeature = {
    type: 'Feature' as const,
    geometry: {
      type: 'Polygon' as const,
      coordinates: [buildRectRing(rectData.p1, rectData.p2)],
    },
    properties: { ...rectData },
  }

  return (
    <>
      <ToolIconButton
        active={isRectMode}
        onClick={() => setIsRectMode(!isRectMode)}
        tooltip={
          isRectMode
            ? t('mapTools.rectangle.activeTooltip')
            : t('mapTools.rectangle.idleTooltip')
        }
      >
        <RectangleIcon size={18} />
      </ToolIconButton>

      <Modal
        open={open}
        onClose={handleCloseModal}
        title={
          isExisting
            ? t('mapTools.rectangle.editTitle')
            : t('mapTools.rectangle.newTitle')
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
            value={rectData.name}
            onChange={(e) => handlePropertyChange({ name: e.target.value })}
            placeholder={t('mapTools.rectangle.placeholder')}
          />
        </div>

        {rectData.areaSqKm !== undefined && (
          <div className="text-[0.85rem] font-semibold text-sky-400">
            {t('mapTools.rectangle.area', { area: rectData.areaSqKm })}
          </div>
        )}

        <div className="grid grid-cols-2 items-center gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>{t('mapTools.common.fillColor')}</Label>
            <input
              type="color"
              className="h-9 w-full cursor-pointer rounded-lg border border-white/15 bg-white/10 p-0.5"
              value={rectData.fillColor}
              onChange={(e) =>
                handlePropertyChange({ fillColor: e.target.value })
              }
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>{t('mapTools.common.outlineColor')}</Label>
            <input
              type="color"
              className="h-9 w-full cursor-pointer rounded-lg border border-white/15 bg-white/10 p-0.5"
              value={rectData.outlineColor}
              onChange={(e) =>
                handlePropertyChange({ outlineColor: e.target.value })
              }
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label>
            {t('mapTools.common.fillOpacity', { value: rectData.fillOpacity })}
          </Label>
          <Slider
            min={5}
            max={100}
            step={1}
            value={[rectData.fillOpacity]}
            onValueChange={([val]) => {
              if (val !== undefined) handlePropertyChange({ fillOpacity: val })
            }}
          />
        </div>

        <DrawQuickActions
          copyPayload={JSON.stringify({
            type: 'Feature',
            geometry: rectFeature.geometry,
            properties: {
              name: rectData.name,
              areaSqKm: rectData.areaSqKm,
            },
          })}
          copySuccessMessage={t('mapTools.rectangle.copiedToast')}
          actions={mergedActions}
          context={{
            tool: 'rectangle',
            feature: rectFeature,
            coordinates: [rectData.p1, rectData.p2],
            properties: { ...rectData },
            metrics: { areaSqKm: rectData.areaSqKm },
            map,
            closeModal: () => setOpen(false),
          }}
        />
      </Modal>
    </>
  )
}
