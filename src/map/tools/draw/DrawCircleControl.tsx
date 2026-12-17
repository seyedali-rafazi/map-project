import { useTranslation } from 'react-i18next'
import { createGeoJSONCircle } from '../../utils/geoCalculations'
import { useMapTool } from '../context/MapToolContext'
import type { ExtraAction, ToolItemConfig } from '../types/mapTools.types'
import { CircleIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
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
      <button
        type="button"
        className={`mlt-icon-btn ${isCircleMode ? 'mlt-icon-btn-active' : ''}`}
        onClick={() => setIsCircleMode(!isCircleMode)}
        title={
          isCircleMode
            ? t('mapTools.circle.activeTooltip')
            : t('mapTools.circle.idleTooltip')
        }
      >
        <CircleIcon size={18} />
      </button>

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
        <div className="mlt-form-group">
          <label className="mlt-form-label">
            {t('mapTools.common.nameLabel')}
          </label>
          <input
            type="text"
            className="mlt-input"
            value={circleData.name}
            onChange={(e) => handlePropertyChange({ name: e.target.value })}
            placeholder={t('mapTools.circle.placeholder')}
          />
        </div>

        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#2563eb' }}>
          {t('mapTools.circle.radiusArea', {
            radius: circleData.radiusKm,
            area: circleData.areaSqKm,
          })}
        </div>

        <div className="mlt-form-group">
          <label className="mlt-form-label">
            {t('mapTools.circle.radiusLabel', { radius: circleData.radiusKm })}
          </label>
          <input
            type="range"
            className="mlt-slider"
            min={0.1}
            max={250}
            step={0.1}
            value={circleData.radiusKm}
            onChange={(e) => {
              const r = Number(e.target.value)
              handlePropertyChange({
                radiusKm: r,
                areaSqKm: parseFloat((Math.PI * r * r).toFixed(2)),
              })
            }}
          />
        </div>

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
              value={circleData.fillColor}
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
              value={circleData.outlineColor}
              onChange={(e) =>
                handlePropertyChange({ outlineColor: e.target.value })
              }
            />
          </div>
        </div>

        <div className="mlt-form-group">
          <label className="mlt-form-label">
            {t('mapTools.common.fillOpacity', {
              value: circleData.fillOpacity,
            })}
          </label>
          <input
            type="range"
            className="mlt-slider"
            min={5}
            max={100}
            value={circleData.fillOpacity}
            onChange={(e) =>
              handlePropertyChange({ fillOpacity: Number(e.target.value) })
            }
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
