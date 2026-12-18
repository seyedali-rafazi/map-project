import { useTranslation } from 'react-i18next'
import { Button, Separator } from '@/shared/components/ui'
import { toast } from '@/shared/components/ui/Toast'
import { copyToClipboard } from '@/shared/utils/export'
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
    <div className="mt-2 pt-3">
      <Separator className="mb-3 bg-border" />
      <div className="mb-2 text-xs font-semibold text-muted-foreground">
        {t('mapTools.common.quickActions')}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            void copyToClipboard(copyPayload)
            toast.success(copySuccessMessage)
          }}
        >
          <CopyIcon size={13} /> {resolvedCopyLabel}
        </Button>
      </div>

      <ExtraActionButtons actions={actions} context={context} />
    </div>
  )
}
