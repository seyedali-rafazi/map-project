import { cn } from '@/shared/lib/utils'

export interface PopupInfoRowProps {
  label: string
  value: string | number
  latinDigits?: boolean
}

export function PopupInfoRow({
  label,
  value,
  latinDigits = false,
}: PopupInfoRowProps) {
  return (
    <div className="flex items-center justify-between gap-2.5 py-[3px]">
      <span className="shrink-0 text-[0.71rem] text-white/55">{label}</span>
      <span
        className={cn(
          'truncate text-end text-[0.72rem] font-semibold text-white/92',
          latinDigits && 'latin-digits'
        )}
      >
        {value}
      </span>
    </div>
  )
}
