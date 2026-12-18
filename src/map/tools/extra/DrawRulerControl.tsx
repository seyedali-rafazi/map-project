import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui'
import { useMapTool } from '../context/MapToolContext'
import type { DrawControlProps } from '../draw/DrawCircleControl'
import { DrawQuickActions } from '../draw/DrawQuickActions'
import { CheckIcon, RulerIcon, TrashIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
import { ToolIconButton } from '../ui/ToolIconButton'
import { useRulerDraw } from './useRulerDraw'

export function DrawRulerControl({
  config,
  extraActions: propExtraActions,
}: DrawControlProps) {
  const { t } = useTranslation()
  const { extraActions: contextExtraActions } = useMapTool()
  const mergedActions =
    propExtraActions || config?.extraActions || contextExtraActions

  const {
    map,
    isRulerMode,
    setIsRulerMode,
    open,
    setOpen,
    totalKm,
    hasEnoughPoints,
    coordinatesRef,
    finishMeasurement,
    clearRuler,
  } = useRulerDraw()

  return (
    <>
      <ToolIconButton
        active={isRulerMode}
        onClick={() => setIsRulerMode(!isRulerMode)}
        tooltip={
          isRulerMode
            ? t('mapTools.ruler.activeTooltip')
            : t('mapTools.ruler.idleTooltip')
        }
      >
        <RulerIcon size={18} />
      </ToolIconButton>

      {isRulerMode && hasEnoughPoints && (
        <ToolIconButton
          compact
          onClick={finishMeasurement}
          tooltip={t('mapTools.ruler.finishTooltip')}
          className="bg-emerald-500 text-white shadow-[0_2px_6px_rgba(16,185,129,0.4)] hover:bg-emerald-600 hover:text-white"
        >
          <CheckIcon size={16} />
        </ToolIconButton>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('mapTools.ruler.title')}
        footer={
          <>
            <Button
              type="button"
              variant="destructive-ghost"
              className="me-auto"
              onClick={clearRuler}
            >
              <TrashIcon size={14} /> {t('mapTools.common.clear')}
            </Button>
            <Button type="button" onClick={() => setOpen(false)}>
              {t('mapTools.common.close')}
            </Button>
          </>
        }
      >
        <div className="mb-1 text-2xl font-bold text-sky-400">
          {totalKm} {t('mapTools.common.km')}
        </div>
        <div className="text-[0.8rem] text-muted-foreground">
          {t('mapTools.ruler.pointsMeasured', {
            count: coordinatesRef.current.length,
          })}
        </div>

        <DrawQuickActions
          copyLabel={t('mapTools.ruler.copyDistance')}
          copyPayload={`${totalKm} km`}
          copySuccessMessage={t('mapTools.ruler.copiedDistance')}
          actions={mergedActions}
          context={{
            tool: 'ruler',
            feature: {
              type: 'Feature',
              geometry: {
                type: 'LineString',
                coordinates: coordinatesRef.current,
              },
              properties: { distanceKm: totalKm },
            },
            coordinates: coordinatesRef.current,
            metrics: { distanceKm: totalKm },
            map,
            closeModal: () => setOpen(false),
          }}
        />
      </Modal>
    </>
  )
}
