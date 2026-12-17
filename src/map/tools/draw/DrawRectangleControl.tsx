import { useTranslation } from 'react-i18next'
import { buildRectRing } from '../../core/mapUtils'
import { useMapTool } from '../context/MapToolContext'
import { RectangleIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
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
      <button
        type="button"
        className={`mlt-icon-btn ${isRectMode ? 'mlt-icon-btn-active' : ''}`}
        onClick={() => setIsRectMode(!isRectMode)}
        title={
          isRectMode
            ? t('mapTools.rectangle.activeTooltip')
            : t('mapTools.rectangle.idleTooltip')
        }
      >
        <RectangleIcon size={18} />
      </button>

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
        <div className="mlt-form-group">
          <label className="mlt-form-label">
            {t('mapTools.common.nameLabel')}
          </label>
          <input
            type="text"
            className="mlt-input"
            value={rectData.name}
            onChange={(e) => handlePropertyChange({ name: e.target.value })}
            placeholder={t('mapTools.rectangle.placeholder')}
          />
        </div>

        {rectData.areaSqKm !== undefined && (
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#2563eb' }}>
            {t('mapTools.rectangle.area', { area: rectData.areaSqKm })}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px',
            alignItems: 'center',
          }}
        >
          <div className="mlt-form-group">
            <label className="mlt-form-label">
              {t('mapTools.common.fillColor')}
            </label>
            <input
              type="color"
              className="mlt-color-picker"
              value={rectData.fillColor}
              onChange={(e) =>
                handlePropertyChange({ fillColor: e.target.value })
              }
            />
          </div>

          <div className="mlt-form-group">
            <label className="mlt-form-label">
              {t('mapTools.common.outlineColor')}
            </label>
            <input
              type="color"
              className="mlt-color-picker"
              value={rectData.outlineColor}
              onChange={(e) =>
                handlePropertyChange({ outlineColor: e.target.value })
              }
            />
          </div>
        </div>

        <div className="mlt-form-group">
          <label className="mlt-form-label">
            {t('mapTools.common.fillOpacity', { value: rectData.fillOpacity })}
          </label>
          <input
            type="range"
            className="mlt-slider"
            min={5}
            max={100}
            value={rectData.fillOpacity}
            onChange={(e) =>
              handlePropertyChange({ fillOpacity: Number(e.target.value) })
            }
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
