import { useTranslation } from 'react-i18next'
import { Input, Label, Slider } from '@/shared/components/ui'
import { createGeoJSONCircle } from '../../utils/geoCalculations'
import { useMapTool } from '../context/MapToolContext'
import type { ExtraAction, ToolItemConfig } from '../types/mapTools.types'
import { CircleIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
import { ToolIconButton } from '../ui/ToolIconButton'
import { DrawModalFooter } from './DrawModalFooter'
import { DrawQuickActions } from './DrawQuickActions'
import { useDrawCircle } from './useDrawCircle'

export interface DrawControlProps {
  config?: ToolItemConfig
  extraActions?: ExtraAction[]
}

export function DrawCircleControl({
  config,
  extraActions: propExtraActions,
}: DrawControlProps) {
  const { t } = useTranslation()
  const { extraActions: contextExtraActions } = useMapTool()
  const mergedActions =
    propExtraActions || config?.extraActions || contextExtraActions

  const {
    map,
    isCircleMode,
    setIsCircleMode,
    open,
    setOpen,
    circleData,
    isExisting,
    handleCloseModal,
    handlePropertyChange,
    handleSave,
    handleDelete,
  } = useDrawCircle()

  const circleFeature = {
    type: 'Feature' as const,
    geometry: {
      type: 'Polygon' as const,
      coordinates: [createGeoJSONCircle(circleData.center, circleData.radiusKm)],
    },
    properties: { ...circleData },
  }

  return (
    <>
      <ToolIconButton
        active={isCircleMode}
        onClick={() => setIsCircleMode(!isCircleMode)}
        tooltip={
          isCircleMode
            ? t('mapTools.circle.activeTooltip')
            : t('mapTools.circle.idleTooltip')
        }
      >
        <CircleIcon size={18} />
      </ToolIconButton>

      <Modal
        open={open}
        onClose={handleCloseModal}
        title={
          isExisting
            ? t('mapTools.circle.editTitle')
            : t('mapTools.circle.newTitle')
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
            value={circleData.name}
            onChange={(e) => handlePropertyChange({ name: e.target.value })}
            placeholder={t('mapTools.circle.placeholder')}
          />
        </div>

        <div className="text-[0.85rem] font-semibold text-sky-400">
          {t('mapTools.circle.radiusArea', {
            radius: circleData.radiusKm,
            area: circleData.areaSqKm,
          })}
        </div>

        <div className="flex flex-col gap-2">
          <Label>
            {t('mapTools.circle.radiusLabel', { radius: circleData.radiusKm })}
          </Label>
          <Slider
            min={0.1}
            max={250}
            step={0.1}
            value={[circleData.radiusKm]}
            onValueChange={([r]) => {
              if (r === undefined) return
              handlePropertyChange({
                radiusKm: r,
                areaSqKm: parseFloat((Math.PI * r * r).toFixed(2)),
              })
            }}
          />
        </div>

        <div className="grid grid-cols-2 items-center gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>{t('mapTools.common.fillColor')}</Label>
            <input
              type="color"
              className="h-9 w-full cursor-pointer rounded-lg border border-white/15 bg-white/10 p-0.5"
              value={circleData.fillColor}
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
              value={circleData.outlineColor}
              onChange={(e) =>
                handlePropertyChange({ outlineColor: e.target.value })
              }
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label>
            {t('mapTools.common.fillOpacity', {
              value: circleData.fillOpacity,
            })}
          </Label>
          <Slider
            min={5}
            max={100}
            step={1}
            value={[circleData.fillOpacity]}
            onValueChange={([val]) => {
              if (val !== undefined) handlePropertyChange({ fillOpacity: val })
            }}
          />
        </div>

        <DrawQuickActions
          copyPayload={JSON.stringify({
            type: 'Feature',
            geometry: circleFeature.geometry,
            properties: {
              name: circleData.name,
              radiusKm: circleData.radiusKm,
              areaSqKm: circleData.areaSqKm,
            },
          })}
          copySuccessMessage={t('mapTools.circle.copiedToast')}
          actions={mergedActions}
          context={{
            tool: 'circle',
            feature: circleFeature,
            coordinates: circleData.center,
            properties: { ...circleData },
            metrics: {
              radiusKm: circleData.radiusKm,
              areaSqKm: circleData.areaSqKm,
            },
            map,
            closeModal: () => setOpen(false),
          }}
        />
      </Modal>
    </>
  )
}
