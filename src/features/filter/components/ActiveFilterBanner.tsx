import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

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
    <div className="map-filter-banner">
      <span className="map-filter-banner-dot" />
      <span>{t('filter.matched', { count: totalMatched })}</span>
      <button
        type="button"
        className="map-filter-banner-close"
        onClick={onClear}
        title={t('filter.clearFilter')}
      >
        <X size={13} />
      </button>
    </div>
  )
}
