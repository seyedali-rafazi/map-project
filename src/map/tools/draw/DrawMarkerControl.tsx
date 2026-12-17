import { useMapTool } from '../context/MapToolContext'
import { PinIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
import type { DrawControlProps } from './DrawCircleControl'
import { DrawModalFooter } from './DrawModalFooter'
import { DrawQuickActions } from './DrawQuickActions'
import { useDrawMarker } from './useDrawMarker'

export function DrawMarkerControl({
  config,
  extraActions: propExtraActions,
}: DrawControlProps) {
  const { extraActions: contextExtraActions } = useMapTool()
  const mergedActions =
    propExtraActions || config?.extraActions || contextExtraActions

  const {
    map,
    isDrawing,
    setIsDrawing,
    open,
    setOpen,
    markerData,
    isExisting,
    handlePropertyChange,
    handleCloseModal,
    handleSave,
    handleDelete,
  } = useDrawMarker()

  const markerFeature = {
    type: 'Feature' as const,
    geometry: {
      type: 'Point' as const,
      coordinates: [markerData.lon, markerData.lat],
    },
    properties: { ...markerData },
  }

  return (
    <>
      <button
        type="button"
        className={`mlt-icon-btn ${isDrawing ? 'mlt-icon-btn-active' : ''}`}
        title={isDrawing ? 'Click on map to drop marker' : 'Draw / Place Marker'}
        onClick={() => setIsDrawing(!isDrawing)}
      >
        <PinIcon size={18} />
      </button>

      <Modal
        open={open}
        onClose={handleCloseModal}
        title={isExisting ? 'Edit Marker' : 'New Marker'}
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
            value={markerData.name}
            onChange={(e) => handlePropertyChange({ name: e.target.value })}
            placeholder="e.g. Landmark Pin"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div className="mlt-form-group">
            <label className="mlt-form-label">Latitude</label>
            <input
              type="number"
              step="any"
              className="mlt-input"
              value={markerData.lat}
              onChange={(e) =>
                handlePropertyChange({ lat: Number(e.target.value) })
              }
            />
          </div>
          <div className="mlt-form-group">
            <label className="mlt-form-label">Longitude</label>
            <input
              type="number"
              step="any"
              className="mlt-input"
              value={markerData.lon}
              onChange={(e) =>
                handlePropertyChange({ lon: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div className="mlt-form-group">
            <label className="mlt-form-label">Pin Color</label>
            <input
              type="color"
              className="mlt-color-picker"
              value={markerData.markerColor}
              onChange={(e) =>
                handlePropertyChange({ markerColor: e.target.value })
              }
            />
          </div>
          <div className="mlt-form-group">
            <label className="mlt-form-label">Symbol Color</label>
            <input
              type="color"
              className="mlt-color-picker"
              value={markerData.iconColor}
              onChange={(e) =>
                handlePropertyChange({ iconColor: e.target.value })
              }
            />
          </div>
        </div>

        <div className="mlt-form-group">
          <label className="mlt-form-label">Symbol Icon</label>
          <select
            className="mlt-select"
            value={markerData.iconType}
            onChange={(e) => handlePropertyChange({ iconType: e.target.value })}
          >
            <option value="star">Star</option>
            <option value="circle">Circle</option>
            <option value="square">Square</option>
            <option value="pin">Simple Pin</option>
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
          <div className="mlt-form-group">
            <label className="mlt-form-label">Size ({markerData.size}px)</label>
            <input
              type="range"
              className="mlt-slider"
              min={20}
              max={64}
              value={markerData.size}
              onChange={(e) =>
                handlePropertyChange({ size: Number(e.target.value) })
              }
            />
          </div>
          <div className="mlt-form-group">
            <label className="mlt-form-label">
              Opacity ({markerData.opacity}%)
            </label>
            <input
              type="range"
              className="mlt-slider"
              min={10}
              max={100}
              value={markerData.opacity}
              onChange={(e) =>
                handlePropertyChange({ opacity: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <DrawQuickActions
          copyPayload={JSON.stringify({
            type: 'Feature',
            geometry: markerFeature.geometry,
            properties: { name: markerData.name },
          })}
          copySuccessMessage="Copied GeoJSON to clipboard"
          actions={mergedActions}
          context={{
            tool: 'marker',
            feature: markerFeature,
            coordinates: [markerData.lon, markerData.lat],
            properties: { ...markerData },
            map,
            closeModal: () => setOpen(false),
          }}
        />
      </Modal>
    </>
  )
}
