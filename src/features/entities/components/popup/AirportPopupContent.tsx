import { Building2, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui'
import type { AirportEntity } from '@/shared/types/entities'
import { PopupInfoRow } from './PopupInfoRow'

export interface AirportPopupContentProps {
  airport: AirportEntity
  onClose: () => void
}

export function AirportPopupContent({
  airport: ap,
  onClose,
}: AirportPopupContentProps) {
  const { t } = useTranslation()

  return (
    <>
      <div className="flex items-start justify-between gap-2 border-b border-white/8 bg-[#1976d2]/16 px-3 py-2.5">
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-1.5">
            <Building2 size={16} className="shrink-0 text-[#42a5f5]" />
            <span className="latin-digits text-[0.88rem] leading-tight font-bold text-white">
              {ap.name}
            </span>
          </div>
          <span className="latin-digits mt-0.5 text-[0.72rem] text-white/72">
            {ap.city}, {ap.country}
          </span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="size-6 shrink-0 text-white/60 hover:bg-white/10 hover:text-white"
          onClick={onClose}
          aria-label={t('popup.closePopup')}
        >
          <X size={15} />
        </Button>
      </div>
      <div className="px-3 pt-2.5 pb-3">
        <PopupInfoRow
          label={t('popup.iataIcao')}
          value={`${ap.iata} / ${ap.icao}`}
          latinDigits
        />
        <PopupInfoRow label={t('popup.category')} value={ap.type} latinDigits />
        <PopupInfoRow
          label={t('popup.elevation')}
          value={`${ap.elevationFt.toLocaleString()} ${t('filter.units.ft')}`}
        />
        <PopupInfoRow
          label={t('popup.runways')}
          value={`${ap.runways} (${t('popup.max')} ${ap.longestRunwayM} m)`}
        />
        <PopupInfoRow label={t('popup.status')} value={ap.status} latinDigits />
        <PopupInfoRow
          label={t('popup.position')}
          value={`${ap.lat.toFixed(3)}°, ${ap.lon.toFixed(3)}°`}
        />
      </div>
    </>
  )
}
