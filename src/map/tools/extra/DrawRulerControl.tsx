import { useTranslation } from 'react-i18next'
import { useMapTool } from '../context/MapToolContext'
import type { DrawControlProps } from '../draw/DrawCircleControl'
import { DrawQuickActions } from '../draw/DrawQuickActions'
import { CheckIcon, RulerIcon, TrashIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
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
      <button
        type="button"
        className={`mlt-icon-btn ${isRulerMode ? 'mlt-icon-btn-active' : ''}`}
        onClick={() => setIsRulerMode(!isRulerMode)}
        title={
          isRulerMode
            ? t('mapTools.ruler.activeTooltip')
            : t('mapTools.ruler.idleTooltip')
        }
      >
        <RulerIcon size={18} />
      </button>

      {isRulerMode && hasEnoughPoints && (
        <button
          type="button"
          className="mlt-icon-btn"
          onClick={finishMeasurement}
          title={t('mapTools.ruler.finishTooltip')}
          style={{
            width: 32,
            height: 32,
            backgroundColor: '#10b981',
            color: '#ffffff',
            boxShadow: '0 2px 6px rgba(16, 185, 129, 0.4)',
          }}
        >
          <CheckIcon size={16} />
        </button>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t('mapTools.ruler.title')}
        footer={
          <>
            <button
              type="button"
              className="mlt-btn mlt-btn-danger"
              onClick={clearRuler}
              style={{ marginInlineEnd: 'auto' }}
            >
              <TrashIcon size={14} /> {t('mapTools.common.clear')}
            </button>
            <button
              type="button"
              className="mlt-btn mlt-btn-primary"
              onClick={() => setOpen(false)}
            >
              {t('mapTools.common.close')}
            </button>
          </>
        }
      >
        <div
          style={{
            fontSize: '1.5rem',
            fontWeight: 700,
            color: '#2563eb',
            marginBottom: '4px',
          }}
        >
          {totalKm} {t('mapTools.common.km')}
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--mlt-text-muted)' }}>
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
