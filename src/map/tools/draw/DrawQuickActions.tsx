import { useTranslation } from 'react-i18next'
import { toast } from '../../../shared/components/ui/Toast'
import { copyToClipboard } from '../../../shared/utils/export'
import type { ExtraAction, ExtraActionContext } from '../types/mapTools.types'
import { ExtraActionButtons } from '../ui/ExtraActionButtons'
import { CopyIcon } from '../ui/Icons'

export interface DrawQuickActionsProps {
  copyLabel?: string
  copyPayload: string
  copySuccessMessage: string
  actions?: ExtraAction[]
  context: ExtraActionContext
}

export function DrawQuickActions({
  copyLabel,
  copyPayload,
  copySuccessMessage,
  actions,
  context,
}: DrawQuickActionsProps) {
  const { t } = useTranslation()
  const resolvedCopyLabel = copyLabel ?? t('mapTools.common.copyGeoJson')

  return (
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
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="mlt-btn mlt-btn-sm mlt-btn-outlined"
          onClick={() => {
            void copyToClipboard(copyPayload)
            toast.success(copySuccessMessage)
          }}
        >
          <CopyIcon size={13} /> {resolvedCopyLabel}
        </button>
      </div>

      <ExtraActionButtons actions={actions} context={context} />
    </div>
  )
}
