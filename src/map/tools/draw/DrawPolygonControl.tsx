import { useTranslation } from 'react-i18next'
import { Input, Label, Slider } from '@/shared/components/ui'
import { useMapTool } from '../context/MapToolContext'
import { CheckIcon, PolygonIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
import { ToolIconButton } from '../ui/ToolIconButton'
import type { DrawControlProps } from './DrawCircleControl'
import { DrawModalFooter } from './DrawModalFooter'
import { DrawQuickActions } from './DrawQuickActions'
import { useDrawPolygon } from './useDrawPolygon'

export function DrawPolygonControl({
  config,
  extraActions: propExtraActions,
}: DrawControlProps) {
  const { t } = useTranslation()
  const { extraActions: contextExtraActions } = useMapTool()
  const mergedActions =
    propExtraActions || config?.extraActions || contextExtraActions

  const {
    map,
    isPolyMode,
    setIsPolyMode,
    hasEnoughPoints,
    handleFinishPolygon,
    open,
    setOpen,
    polyData,
    isExisting,
    handleCloseModal,
    handlePropertyChange,
    handleSave,
    handleDelete,
  } = useDrawPolygon()

  const closedRing =
    polyData.vertices.length >= 3
      ? [[...polyData.vertices, polyData.vertices[0]]]
      : []

  const polyFeature = {
    type: 'Feature' as const,
    geometry: { type: 'Polygon' as const, coordinates: closedRing },
    properties: { ...polyData },
  }

  return (
    <>
      <ToolIconButton
        active={isPolyMode}
        onClick={() => setIsPolyMode(!isPolyMode)}
        tooltip={
          isPolyMode
            ? t('mapTools.polygon.activeTooltip')
            : t('mapTools.polygon.idleTooltip')
        }
      >
        <PolygonIcon size={18} />
      </ToolIconButton>

      {isPolyMode && hasEnoughPoints && (
        <ToolIconButton
          compact
          onClick={handleFinishPolygon}
          tooltip={t('mapTools.polygon.finishTooltip')}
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
            ? t('mapTools.polygon.editTitle')
            : t('mapTools.polygon.newTitle')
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
            value={polyData.name}
            onChange={(e) => handlePropertyChange({ name: e.target.value })}
            placeholder={t('mapTools.polygon.placeholder')}
          />
        </div>

        {polyData.areaSqKm !== undefined && (
          <div className="text-[0.85rem] font-semibold text-sky-400">
            {t('mapTools.polygon.calculatedArea', {
              areaKm: polyData.areaSqKm,
              areaM: polyData.areaSqM?.toLocaleString() ?? 0,
            })}
          </div>
        )}

        <div className="grid grid-cols-2 items-center gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>{t('mapTools.common.fillColor')}</Label>
            <input
              type="color"
              className="h-9 w-full cursor-pointer rounded-lg border border-white/15 bg-white/10 p-0.5"
              value={polyData.fillColor}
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
              value={polyData.outlineColor}
              onChange={(e) =>
                handlePropertyChange({ outlineColor: e.target.value })
              }
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label>
            {t('mapTools.common.fillOpacity', { value: polyData.fillOpacity })}
          </Label>
          <Slider
            min={5}
            max={100}
            step={1}
            value={[polyData.fillOpacity]}
            onValueChange={([val]) => {
              if (val !== undefined) handlePropertyChange({ fillOpacity: val })
            }}
          />
        </div>

        <DrawQuickActions
          copyPayload={JSON.stringify({
            type: 'Feature',
            geometry: polyFeature.geometry,
            properties: { name: polyData.name, areaSqKm: polyData.areaSqKm },
          })}
          copySuccessMessage={t('mapTools.polygon.copiedToast')}
          actions={mergedActions}
          context={{
            tool: 'polygon',
            feature: polyFeature,
            coordinates: polyData.vertices,
            properties: { ...polyData },
            metrics: {
              areaSqM: polyData.areaSqM,
              areaSqKm: polyData.areaSqKm,
              pointCount: polyData.vertices.length,
            },
            map,
            closeModal: () => setOpen(false),
          }}
        />
      </Modal>
    </>
  )
}
