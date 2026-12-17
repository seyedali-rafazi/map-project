import type { ChangeEvent, FormEvent } from 'react'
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
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add Image Overlay"
      footer={
        <>
          <button
            type="button"
            className="mlt-btn mlt-btn-secondary"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="mlt-btn mlt-btn-primary"
            onClick={onSubmit}
          >
            Place on Map
          </button>
        </>
      }
    >
      <div className="mlt-form-group">
        <label className="mlt-form-label">Overlay Name</label>
        <input
          type="text"
          className="mlt-input"
          placeholder="e.g. Master Plan Blueprint"
          value={imgName}
          onChange={(e) => onNameChange(e.target.value)}
        />
      </div>

      <div className="mlt-form-group">
        <label className="mlt-form-label">Upload Local Image (Offline)</label>
        <input
          type="file"
          accept="image/*"
          onChange={onFileChange}
          className="mlt-input"
          style={{ padding: '6px' }}
        />
      </div>

      <div className="mlt-form-group">
        <label className="mlt-form-label">Or Image URL / Data URI</label>
        <input
          type="text"
          className="mlt-input"
          placeholder="https://example.com/map-overlay.png"
          value={imgUrl}
          onChange={(e) => onUrlChange(e.target.value)}
        />
      </div>
    </Modal>
  )
}
