import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui'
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
        <Button
          type="button"
          variant="destructive-ghost"
          className="me-auto"
          onClick={onDelete}
        >
          <TrashIcon size={14} /> {t('mapTools.common.delete')}
        </Button>
      )}
      <Button type="button" variant="secondary" onClick={onCancel}>
        {t('mapTools.common.cancel')}
      </Button>
      <Button type="button" onClick={onSave}>
        {t('mapTools.common.save')}
      </Button>
    </>
  )
}
