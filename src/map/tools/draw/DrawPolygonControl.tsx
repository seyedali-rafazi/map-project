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
            ? 'Click points to outline polygon. Double click or checkmark to close'
            : 'Draw Custom Polygon'
        }
      >
        <PolygonIcon size={18} />
      </button>

      {isPolyMode && hasEnoughPoints && (
        <button
          type="button"
          className="mlt-icon-btn"
          onClick={handleFinishPolygon}
          title="Complete Polygon"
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
        title={isExisting ? 'Edit Polygon' : 'New Polygon'}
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
            value={polyData.name}
            onChange={(e) => handlePropertyChange({ name: e.target.value })}
            placeholder="e.g. Zone A"
          />
        </div>

        {polyData.areaSqKm !== undefined && (
          <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#2563eb' }}>
            Calculated Area: {polyData.areaSqKm} km² (
            {polyData.areaSqM?.toLocaleString()} m²)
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
              value={polyData.fillColor}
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
              value={polyData.outlineColor}
              onChange={(e) =>
                handlePropertyChange({ outlineColor: e.target.value })
              }
            />
          </div>
        </div>

        <div className="mlt-form-group">
          <label className="mlt-form-label">
            Fill Opacity ({polyData.fillOpacity}%)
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
          copySuccessMessage="Copied Polygon GeoJSON"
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
