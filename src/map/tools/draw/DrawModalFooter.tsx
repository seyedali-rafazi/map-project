import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()

  return (
    <>
      {isExisting && (
        <button
          type="button"
          className="mlt-btn mlt-btn-danger"
          onClick={onDelete}
          style={{ marginInlineEnd: 'auto' }}
        >
          <TrashIcon size={14} /> {t('mapTools.common.delete')}
        </button>
      )}
      <button
        type="button"
        className="mlt-btn mlt-btn-secondary"
        onClick={onCancel}
      >
        {t('mapTools.common.cancel')}
      </button>
      <button
        type="button"
        className="mlt-btn mlt-btn-primary"
        onClick={onSave}
      >
        {t('mapTools.common.save')}
      </button>
    </>
  )
}
