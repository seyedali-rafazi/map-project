import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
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
            ? t('mapTools.capture.activeTooltip')
            : t('mapTools.capture.idleTooltip')
        }
      >
        <CropIcon size={18} />
      </button>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('mapTools.capture.title')}
        footer={
          <>
            <button
              type="button"
              className="mlt-btn mlt-btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              {t('mapTools.common.cancel')}
            </button>
            <button
              type="button"
              className="mlt-btn mlt-btn-primary"
              onClick={handleDownload}
            >
              <DownloadIcon size={14} /> {t('mapTools.capture.downloadPng')}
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
              alt={t('mapTools.capture.altPreview')}
              style={{ maxWidth: '100%', maxHeight: '300px', objectFit: 'contain' }}
            />
          </div>
        )}

        <div className="mlt-form-group">
          <label className="mlt-form-label">
            {t('mapTools.capture.fileName')}
          </label>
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
            {t('mapTools.common.quickActions')}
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
