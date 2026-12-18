import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui'

export interface ActiveFilterBannerProps {
  totalMatched: number
  onClear: () => void
}

export function ActiveFilterBanner({
  totalMatched,
  onClear,
}: ActiveFilterBannerProps) {
  const { t } = useTranslation()

  return (
    <div className="absolute top-3.5 left-1/2 z-[14] inline-flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/12 bg-[#181a1d]/90 px-2.5 py-1.5 text-[0.74rem] font-medium text-foreground shadow-[0_4px_16px_rgba(0,0,0,0.35)] backdrop-blur-md">
      <span className="size-[7px] rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
      <span>{t('filter.matched', { count: totalMatched })}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        className="size-[18px] rounded-full bg-white/10 text-slate-300 hover:bg-red-500/30 hover:text-white"
        onClick={onClear}
        title={t('filter.clearFilter')}
      >
        <X size={12} />
      </Button>
    </div>
  )
}
