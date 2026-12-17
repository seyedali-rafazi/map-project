import { useMapTool } from '../context/MapToolContext'
import type { DrawControlProps } from '../draw/DrawCircleControl'
import { ExtraActionButtons } from '../ui/ExtraActionButtons'
import { CropIcon, DownloadIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
import { useAreaCapture } from './useAreaCapture'

export function CaptureAreaControl({
  config,
  extraActions: propExtraActions,
}: DrawControlProps) {
  const { extraActions: contextExtraActions } = useMapTool()
  const mergedActions =
    propExtraActions || config?.extraActions || contextExtraActions

  const {
    map,
    isActive,
    setIsActive,
    modalOpen,
    setModalOpen,
    capturedImage,
    fileName,
    setFileName,
    handleDownload,
  } = useAreaCapture()

  return (
    <>
      <button
        type="button"
        className={`mlt-icon-btn ${isActive ? 'mlt-icon-btn-active' : ''}`}
        onClick={() => setIsActive(!isActive)}
        title={
          isActive
            ? 'Click and drag to select area to capture'
            : 'Capture Map Area (Screenshot)'
        }
      >
        <CropIcon size={18} />
      </button>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Area Snapshot Preview"
        footer={
          <>
            <button
              type="button"
              className="mlt-btn mlt-btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="mlt-btn mlt-btn-primary"
              onClick={handleDownload}
            >
              <DownloadIcon size={14} /> Download PNG
            </button>
          </>
        }
      >
        {capturedImage && (
          <div
            style={{
              width: '100%',
              maxHeight: '300px',
              overflow: 'hidden',
              borderRadius: '10px',
              border: '1px solid var(--mlt-border)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: 'rgba(0,0,0,0.03)',
              marginBottom: '12px',
            }}
          >
            <img
              src={capturedImage}
              alt="Captured Map Area"
              style={{ maxWidth: '100%', maxHeight: '300px', objectFit: 'contain' }}
            />
          </div>
        )}

        <div className="mlt-form-group">
          <label className="mlt-form-label">File Name</label>
          <input
            type="text"
            className="mlt-input"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
          />
        </div>

        <div
          style={{
            marginTop: '8px',
            borderTop: '1px solid var(--mlt-border)',
            paddingTop: '12px',
          }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--mlt-text-muted)',
              marginBottom: '8px',
            }}
          >
            Quick Actions:
          </div>
          <ExtraActionButtons
            actions={mergedActions}
            context={{
              tool: 'capture',
              properties: { dataUrl: capturedImage, fileName },
              map,
              closeModal: () => setModalOpen(false),
            }}
          />
        </div>
      </Modal>
    </>
  )
}
