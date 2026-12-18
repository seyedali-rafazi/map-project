import { useTranslation } from 'react-i18next'
import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
} from '@/shared/components/ui'
import { useMapTool } from '../context/MapToolContext'
import { PinIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
import { ToolIconButton } from '../ui/ToolIconButton'
import type { DrawControlProps } from './DrawCircleControl'
import { DrawModalFooter } from './DrawModalFooter'
import { DrawQuickActions } from './DrawQuickActions'
import { useDrawMarker } from './useDrawMarker'

export function DrawMarkerControl({
  config,
  extraActions: propExtraActions,
}: DrawControlProps) {
  const { t } = useTranslation()
  const { extraActions: contextExtraActions } = useMapTool()
  const mergedActions =
    propExtraActions || config?.extraActions || contextExtraActions

  const {
    map,
    isDrawing,
    setIsDrawing,
    open,
    setOpen,
    markerData,
    isExisting,
    handlePropertyChange,
    handleCloseModal,
    handleSave,
    handleDelete,
  } = useDrawMarker()

  const markerFeature = {
    type: 'Feature' as const,
    geometry: {
      type: 'Point' as const,
      coordinates: [markerData.lon, markerData.lat],
    },
    properties: { ...markerData },
  }

  return (
    <>
      <ToolIconButton
        active={isDrawing}
        tooltip={
          isDrawing
            ? t('mapTools.marker.activeTooltip')
            : t('mapTools.marker.idleTooltip')
        }
        onClick={() => setIsDrawing(!isDrawing)}
      >
        <PinIcon size={18} />
      </ToolIconButton>

      <Modal
        open={open}
        onClose={handleCloseModal}
        title={
          isExisting
            ? t('mapTools.marker.editTitle')
            : t('mapTools.marker.newTitle')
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
            value={markerData.name}
            onChange={(e) => handlePropertyChange({ name: e.target.value })}
            placeholder={t('mapTools.marker.placeholder')}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1.5">
            <Label>{t('mapTools.common.latitude')}</Label>
            <Input
              type="number"
              step="any"
              value={markerData.lat}
              onChange={(e) =>
                handlePropertyChange({ lat: Number(e.target.value) })
              }
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{t('mapTools.common.longitude')}</Label>
            <Input
              type="number"
              step="any"
              value={markerData.lon}
              onChange={(e) =>
                handlePropertyChange({ lon: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1.5">
            <Label>{t('mapTools.marker.pinColor')}</Label>
            <input
              type="color"
              className="h-9 w-full cursor-pointer rounded-lg border border-white/15 bg-white/10 p-0.5"
              value={markerData.markerColor}
              onChange={(e) =>
                handlePropertyChange({ markerColor: e.target.value })
              }
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{t('mapTools.marker.symbolColor')}</Label>
            <input
              type="color"
              className="h-9 w-full cursor-pointer rounded-lg border border-white/15 bg-white/10 p-0.5"
              value={markerData.iconColor}
              onChange={(e) =>
                handlePropertyChange({ iconColor: e.target.value })
              }
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>{t('mapTools.marker.symbolIcon')}</Label>
          <Select
            value={markerData.iconType}
            onValueChange={(value) => handlePropertyChange({ iconType: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="star">{t('mapTools.marker.icons.star')}</SelectItem>
              <SelectItem value="circle">
                {t('mapTools.marker.icons.circle')}
              </SelectItem>
              <SelectItem value="square">
                {t('mapTools.marker.icons.square')}
              </SelectItem>
              <SelectItem value="pin">{t('mapTools.marker.icons.pin')}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <Label>
              {t('mapTools.marker.sizeLabel', { size: markerData.size })}
            </Label>
            <Slider
              min={20}
              max={64}
              step={1}
              value={[markerData.size]}
              onValueChange={([val]) => {
                if (val !== undefined) handlePropertyChange({ size: val })
              }}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>
              {t('mapTools.common.opacity', { value: markerData.opacity })}
            </Label>
            <Slider
              min={10}
              max={100}
              step={1}
              value={[markerData.opacity]}
              onValueChange={([val]) => {
                if (val !== undefined) handlePropertyChange({ opacity: val })
              }}
            />
          </div>
        </div>

        <DrawQuickActions
          copyPayload={JSON.stringify({
            type: 'Feature',
            geometry: markerFeature.geometry,
            properties: { name: markerData.name },
          })}
          copySuccessMessage={t('mapTools.marker.copiedToast')}
          actions={mergedActions}
          context={{
            tool: 'marker',
            feature: markerFeature,
            coordinates: [markerData.lon, markerData.lat],
            properties: { ...markerData },
            map,
            closeModal: () => setOpen(false),
          }}
        />
      </Modal>
    </>
  )
}
