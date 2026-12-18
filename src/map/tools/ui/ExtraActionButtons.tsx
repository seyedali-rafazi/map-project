import { Button } from '@/shared/components/ui'
import type { ExtraAction, ExtraActionContext } from '../types/mapTools.types'

export interface ExtraActionButtonsProps {
  actions?: ExtraAction[]
  context: ExtraActionContext
}

export function ExtraActionButtons({
  actions,
  context,
}: ExtraActionButtonsProps) {
  if (!actions || actions.length === 0) return null

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {actions.map((action) => (
        <Button
          key={action.id}
          type="button"
          variant={action.variant === 'contained' ? 'default' : 'outline'}
          size="sm"
          title={action.tooltip}
          onClick={() => action.onClick(context)}
        >
          {action.icon && <span className="inline-flex">{action.icon}</span>}
          <span>{action.label}</span>
        </Button>
      ))}
    </div>
  )
}
