import type { ChangeEvent, FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal } from '../ui/Modal'

export interface ImageOverlayModalProps {
  open: boolean
  imgName: string
  imgUrl: string
  onNameChange: (value: string) => void
  onUrlChange: (value: string) => void
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  onSubmit: (event: FormEvent) => void
  onClose: () => void
}

export function ImageOverlayModal({
  open,
  imgName,
  imgUrl,
  onNameChange,
  onUrlChange,
  onFileChange,
  onSubmit,
  onClose,
}: ImageOverlayModalProps) {
  const { t } = useTranslation()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('mapTools.imageOverlay.modalTitle')}
      footer={
        <>
          <button
            type="button"
            className="mlt-btn mlt-btn-secondary"
            onClick={onClose}
          >
            {t('mapTools.common.cancel')}
          </button>
          <button
            type="button"
            className="mlt-btn mlt-btn-primary"
            onClick={onSubmit}
          >
            {t('mapTools.imageOverlay.placeOnMap')}
          </button>
        </>
      }
    >
      <div className="mlt-form-group">
        <label className="mlt-form-label">
          {t('mapTools.imageOverlay.overlayName')}
        </label>
        <input
          type="text"
          className="mlt-input"
          placeholder={t('mapTools.imageOverlay.overlayNamePlaceholder')}
          value={imgName}
          onChange={(e) => onNameChange(e.target.value)}
        />
      </div>

      <div className="mlt-form-group">
        <label className="mlt-form-label">
          {t('mapTools.imageOverlay.uploadLocal')}
        </label>
        <input
          type="file"
          accept="image/*"
          onChange={onFileChange}
          className="mlt-input"
          style={{ padding: '6px' }}
        />
      </div>

      <div className="mlt-form-group">
        <label className="mlt-form-label">
          {t('mapTools.imageOverlay.orUrl')}
        </label>
        <input
          type="text"
          className="mlt-input"
          placeholder={t('mapTools.imageOverlay.urlPlaceholder')}
          value={imgUrl}
          onChange={(e) => onUrlChange(e.target.value)}
        />
      </div>
    </Modal>
  )
}
