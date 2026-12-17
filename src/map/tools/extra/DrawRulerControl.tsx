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
            ? 'Click points to measure distance. Double click or checkmark to finish'
            : 'Distance Ruler'
        }
      >
        <RulerIcon size={18} />
      </button>

      {isRulerMode && hasEnoughPoints && (
        <button
          type="button"
          className="mlt-icon-btn"
          onClick={finishMeasurement}
          title="Finish Measurement"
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
        title="Distance Measurement"
        footer={
          <>
            <button
              type="button"
              className="mlt-btn mlt-btn-danger"
              onClick={clearRuler}
              style={{ marginRight: 'auto' }}
            >
              <TrashIcon size={14} /> Clear
            </button>
            <button
              type="button"
              className="mlt-btn mlt-btn-primary"
              onClick={() => setOpen(false)}
            >
              Close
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
          {totalKm} km
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--mlt-text-muted)' }}>
          Points measured: {coordinatesRef.current.length}
        </div>

        <DrawQuickActions
          copyLabel="Copy Distance"
          copyPayload={`${totalKm} km`}
          copySuccessMessage="Distance copied to clipboard"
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
