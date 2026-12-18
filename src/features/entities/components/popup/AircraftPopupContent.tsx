import { Compass, Gauge, Mountain, Plane, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge, Button, Separator } from '@/shared/components/ui'
import type { AircraftEntity } from '@/shared/types/entities'
import { AircraftThumb } from '../AircraftThumb'
import { PopupInfoRow } from './PopupInfoRow'

export interface AircraftPopupContentProps {
  aircraft: AircraftEntity
  onClose: () => void
}

export function AircraftPopupContent({
  aircraft: ac,
  onClose,
}: AircraftPopupContentProps) {
  const { t } = useTranslation()

  return (
    <>
      <div className="relative h-[92px] overflow-hidden">
        <AircraftThumb
          aircraftType={ac.aircraftType}
          category={ac.category}
          iconSize={110}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1d1f20]/92 to-transparent via-transparent" />
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="absolute top-1.5 right-1.5 size-6 rounded-full bg-black/55 text-white hover:bg-black/80 hover:text-white"
          onClick={onClose}
          aria-label={t('popup.closePopup')}
        >
          <X size={15} />
        </Button>
        <div className="absolute inset-x-3 bottom-2">
          <div className="flex items-center gap-1.5">
            <Plane size={15} className="shrink-0 text-[#42a5f5]" />
            <span className="latin-digits text-[0.88rem] leading-tight font-bold text-white">
              {ac.callsign}
            </span>
            <Badge
              variant="secondary"
              className="latin-digits border-0 bg-white/15 px-2 py-0.5 text-[0.64rem] text-white"
            >
              {ac.aircraftType}
            </Badge>
          </div>
          <div className="latin-digits mt-0.5 text-[0.72rem] text-white/72">
            {ac.airline}
          </div>
        </div>
      </div>

      <div className="px-3 pt-2.5 pb-3">
        <div className="mb-2 flex gap-2">
          <div className="flex flex-1 flex-col items-center gap-0.5 rounded-lg bg-white/[0.06] px-1 py-1.5 text-center">
            <Mountain size={13} className="shrink-0 text-[#42a5f5]" />
            <span className="text-[0.6rem] text-white/55">{t('popup.alt')}</span>
            <span className="text-[0.72rem] font-bold text-white/92">
              {ac.altitudeFt.toLocaleString()} {t('filter.units.ft')}
            </span>
          </div>
          <div className="flex flex-1 flex-col items-center gap-0.5 rounded-lg bg-white/[0.06] px-1 py-1.5 text-center">
            <Gauge size={13} className="shrink-0 text-[#42a5f5]" />
            <span className="text-[0.6rem] text-white/55">
              {t('popup.speed')}
            </span>
            <span className="text-[0.72rem] font-bold text-white/92">
              {ac.speedKnots} {t('filter.units.kts')}
            </span>
          </div>
          <div className="flex flex-1 flex-col items-center gap-0.5 rounded-lg bg-white/[0.06] px-1 py-1.5 text-center">
            <Compass size={13} className="shrink-0 text-[#42a5f5]" />
            <span className="text-[0.6rem] text-white/55">{t('popup.hdg')}</span>
            <span className="text-[0.72rem] font-bold text-white/92">
              {ac.heading}°
            </span>
          </div>
        </div>
        <Separator className="mb-1.5 bg-white/8" />
        <PopupInfoRow
          label={t('popup.registration')}
          value={ac.registration}
          latinDigits
        />
        <PopupInfoRow
          label={t('popup.origin')}
          value={`${ac.origin} · ${ac.originName}`}
          latinDigits
        />
        <PopupInfoRow
          label={t('popup.destination')}
          value={`${ac.destination} · ${ac.destinationName}`}
          latinDigits
        />
        <PopupInfoRow
          label={t('popup.squawkStatus')}
          value={`${ac.squawk} · ${ac.status}`}
          latinDigits
        />
        <PopupInfoRow
          label={t('popup.position')}
          value={`${ac.lat.toFixed(3)}°, ${ac.lon.toFixed(3)}°`}
        />
      </div>
    </>
  )
}
