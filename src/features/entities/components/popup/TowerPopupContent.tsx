import { Mountain, Radar, RadioTower, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Badge, Button, Separator } from '@/shared/components/ui'
import type { MaritimeTowerEntity } from '@/shared/types/entities'
import { PopupInfoRow } from './PopupInfoRow'

export interface TowerPopupContentProps {
  tower: MaritimeTowerEntity
  onClose: () => void
}

export function TowerPopupContent({
  tower: twr,
  onClose,
}: TowerPopupContentProps) {
  const { t } = useTranslation()

  return (
    <>
      <div className="flex items-start justify-between gap-2 border-b border-white/8 bg-violet-600/18 px-3 py-2.5">
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-1.5">
            <RadioTower size={16} className="shrink-0 text-violet-400" />
            <span className="latin-digits text-[0.88rem] leading-tight font-bold text-white">
              {twr.name}
            </span>
          </div>
          <Badge className="latin-digits mt-1 w-fit border-0 bg-violet-600 px-2 py-0.5 text-[0.64rem] text-white">
            {twr.towerType}
          </Badge>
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
        <div className="mb-2 flex gap-2">
          <div className="flex flex-1 flex-col items-center gap-0.5 rounded-lg bg-white/[0.06] px-1 py-1.5 text-center">
            <Radar size={13} className="text-violet-400" />
            <span className="text-[0.6rem] text-white/55">
              {t('popup.radar')}
            </span>
            <span className="text-[0.72rem] font-bold text-white/92">
              {twr.radarRangeNm} {t('filter.units.NM')}
            </span>
          </div>
          <div className="flex flex-1 flex-col items-center gap-0.5 rounded-lg bg-white/[0.06] px-1 py-1.5 text-center">
            <RadioTower size={13} className="text-violet-400" />
            <span className="text-[0.6rem] text-white/55">{t('popup.ais')}</span>
            <span className="text-[0.72rem] font-bold text-white/92">
              {twr.aisRangeNm} {t('filter.units.NM')}
            </span>
          </div>
          <div className="flex flex-1 flex-col items-center gap-0.5 rounded-lg bg-white/[0.06] px-1 py-1.5 text-center">
            <Mountain size={13} className="text-violet-400" />
            <span className="text-[0.6rem] text-white/55">
              {t('popup.height')}
            </span>
            <span className="text-[0.72rem] font-bold text-white/92">
              {twr.heightM} m
            </span>
          </div>
        </div>
        <Separator className="mb-1.5 bg-white/8" />
        <PopupInfoRow label={t('popup.stationCode')} value={twr.code} latinDigits />
        <PopupInfoRow
          label={t('popup.waterway')}
          value={`${twr.waterBody} · ${twr.country}`}
          latinDigits
        />
        <PopupInfoRow
          label={t('popup.vhfBand')}
          value={twr.vhfChannel}
          latinDigits
        />
        <PopupInfoRow label={t('popup.operator')} value={twr.operator} latinDigits />
        <PopupInfoRow label={t('popup.status')} value={twr.status} latinDigits />
      </div>
    </>
  )
}
