import { Anchor, Compass, Gauge, Ship, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  SHIP_CATEGORY_PALETTE,
  resolveShipCategory,
} from '@/map/layers/ship/shipIcons'
import { Button, Separator } from '@/shared/components/ui'
import type { ShipEntity } from '@/shared/types/entities'
import { PopupInfoRow } from './PopupInfoRow'

export interface ShipPopupContentProps {
  ship: ShipEntity
  onClose: () => void
}

export function ShipPopupContent({
  ship: shp,
  onClose,
}: ShipPopupContentProps) {
  const { t } = useTranslation()
  const shipPalette = SHIP_CATEGORY_PALETTE[resolveShipCategory(shp.vesselType)]

  return (
    <>
      <div
        className="flex items-start justify-between gap-2 border-b border-white/8 px-3 py-2.5"
        style={{ background: `${shipPalette.accent}26` }}
      >
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center gap-1.5">
            <Ship
              size={16}
              className="shrink-0"
              style={{ color: shipPalette.fill }}
            />
            <span className="latin-digits text-[0.88rem] leading-tight font-bold text-white">
              {shp.name}
            </span>
          </div>
          <span className="latin-digits mt-0.5 text-[0.72rem] text-white/72">
            {shp.vesselType} · {t('popup.flag')}: {shp.flag}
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
        <div className="mb-2 flex gap-2">
          <div className="flex flex-1 flex-col items-center gap-0.5 rounded-lg bg-white/[0.06] px-1 py-1.5 text-center">
            <Gauge size={13} style={{ color: shipPalette.fill }} />
            <span className="text-[0.6rem] text-white/55">
              {t('popup.speed')}
            </span>
            <span className="text-[0.72rem] font-bold text-white/92">
              {shp.speedKnots} {t('filter.units.kn')}
            </span>
          </div>
          <div className="flex flex-1 flex-col items-center gap-0.5 rounded-lg bg-white/[0.06] px-1 py-1.5 text-center">
            <Compass size={13} style={{ color: shipPalette.fill }} />
            <span className="text-[0.6rem] text-white/55">
              {t('popup.course')}
            </span>
            <span className="text-[0.72rem] font-bold text-white/92">
              {shp.heading}°
            </span>
          </div>
          <div className="flex flex-1 flex-col items-center gap-0.5 rounded-lg bg-white/[0.06] px-1 py-1.5 text-center">
            <Anchor size={13} style={{ color: shipPalette.fill }} />
            <span className="text-[0.6rem] text-white/55">
              {t('popup.draft')}
            </span>
            <span className="text-[0.72rem] font-bold text-white/92">
              {shp.draftM} m
            </span>
          </div>
        </div>
        <Separator className="mb-1.5 bg-white/8" />
        <PopupInfoRow
          label={t('popup.mmsiImo')}
          value={`${shp.mmsi} / ${shp.imo}`}
          latinDigits
        />
        <PopupInfoRow
          label={t('popup.voyage')}
          value={`${shp.originPort} → ${shp.destinationPort}`}
          latinDigits
        />
        <PopupInfoRow
          label={t('popup.sizeDwt')}
          value={`${shp.lengthM}m · ${shp.deadweightT.toLocaleString()} t`}
        />
        <PopupInfoRow label={t('popup.region')} value={shp.seaRegion} latinDigits />
        <PopupInfoRow label={t('popup.status')} value={shp.status} latinDigits />
      </div>
    </>
  )
}
