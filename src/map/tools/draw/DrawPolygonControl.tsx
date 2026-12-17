import { useTranslation } from 'react-i18next'
import { useMapTool } from '../context/MapToolContext'
import { CheckIcon, PolygonIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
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
      <button
        type="button"
        className={`mlt-icon-btn ${isPolyMode ? 'mlt-icon-btn-active' : ''}`}
        onClick={() => setIsPolyMode(!isPolyMode)}
        title={
          isPolyMode
            ? t('mapTools.polygon.activeTooltip')
            : t('mapTools.polygon.idleTooltip')
        }
      >
        <PolygonIcon size={18} />
      </button>

      {isPolyMode && hasEnoughPoints && (
        <button
          type="button"
          className="mlt-icon-btn"
          onClick={handleFinishPolygon}
          title={t('mapTools.polygon.finishTooltip')}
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
        <div className="mlt-form-group">
          <label className="mlt-form-label">
            {t('mapTools.common.nameLabel')}
          </label>
          <input
            type="text"
            className="mlt-input"
            value={polyData.name}
            onChange={(e) => handlePropertyChange({ name: e.target.value })}
            placeholder={t('mapTools.polygon.placeholder')}
          />
        </div>

        {polyData.areaSqKm !== undefined && (
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#2563eb' }}>
            {t('mapTools.polygon.calculatedArea', {
              areaKm: polyData.areaSqKm,
              areaM: polyData.areaSqM?.toLocaleString() ?? 0,
            })}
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
              value={polyData.fillColor}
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
              value={polyData.outlineColor}
              onChange={(e) =>
                handlePropertyChange({ outlineColor: e.target.value })
              }
            />
          </div>
        </div>

        <div className="mlt-form-group">
          <label className="mlt-form-label">
            {t('mapTools.common.fillOpacity', { value: polyData.fillOpacity })}
          </label>
          <input
            type="range"
            className="mlt-slider"
            min={5}
            max={100}
            value={polyData.fillOpacity}
            onChange={(e) =>
              handlePropertyChange({ fillOpacity: Number(e.target.value) })
            }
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
