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
            ? 'Click corner 1, then click corner 2 to draw rectangle'
            : 'Draw Custom Rectangle'
        }
      >
        <RectangleIcon size={18} />
      </button>

      <Modal
        open={open}
        onClose={handleCloseModal}
        title={isExisting ? 'Edit Rectangle' : 'New Rectangle'}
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
          <label className="mlt-form-label">Name / Label</label>
          <input
            type="text"
            className="mlt-input"
            value={rectData.name}
            onChange={(e) => handlePropertyChange({ name: e.target.value })}
            placeholder="e.g. Bounding Box"
          />
        </div>

        {rectData.areaSqKm !== undefined && (
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#2563eb' }}>
            Area: {rectData.areaSqKm} km²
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
            <label className="mlt-form-label">Fill Color</label>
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
            <label className="mlt-form-label">Outline Color</label>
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
            Fill Opacity ({rectData.fillOpacity}%)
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
          copySuccessMessage="Copied Rectangle GeoJSON"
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
