import { TrashIcon } from '../ui/Icons'

export interface DrawModalFooterProps {
  isExisting: boolean
  onDelete: () => void
  onCancel: () => void
  onSave: () => void
}

export function DrawModalFooter({
  isExisting,
  onDelete,
  onCancel,
  onSave,
}: DrawModalFooterProps) {
  return (
    <>
      {isExisting && (
        <button
          type="button"
          className="mlt-btn mlt-btn-danger"
          onClick={onDelete}
          style={{ marginRight: 'auto' }}
        >
          <TrashIcon size={14} /> Delete
        </button>
      )}
      <button
        type="button"
        className="mlt-btn mlt-btn-secondary"
        onClick={onCancel}
      >
        Cancel
      </button>
      <button
        type="button"
        className="mlt-btn mlt-btn-primary"
        onClick={onSave}
      >
        Save
      </button>
    </>
  )
}
