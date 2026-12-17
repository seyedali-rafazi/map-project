import { Anchor, Compass, Gauge, Ship, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  SHIP_CATEGORY_PALETTE,
  resolveShipCategory,
} from '../../../../map/layers/ship/shipIcons'
import type { ShipEntity } from '../../../../shared/types/entities'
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
        className="ase-popup-header"
        style={{ background: `${shipPalette.accent}26` }}
      >
        <div className="ase-popup-header-text">
          <div className="ase-popup-title-row">
            <Ship size={16} style={{ color: shipPalette.fill }} />
            <span className="ase-popup-title">{shp.name}</span>
          </div>
          <span className="ase-popup-subtitle">
            {shp.vesselType} · {t('popup.flag')}: {shp.flag}
          </span>
        </div>
        <button
          type="button"
          className="ase-popup-close-inline"
          onClick={onClose}
          aria-label={t('popup.closePopup')}
        >
          <X size={15} />
        </button>
      </div>
      <div className="ase-popup-body">
        <div className="ase-popup-metrics">
          <div className="ase-metric-box">
            <Gauge size={13} style={{ color: shipPalette.fill }} />
            <span className="ase-metric-label">{t('popup.speed')}</span>
            <span className="ase-metric-val">
              {shp.speedKnots} {t('filter.units.kn')}
            </span>
          </div>
          <div className="ase-metric-box">
            <Compass size={13} style={{ color: shipPalette.fill }} />
            <span className="ase-metric-label">{t('popup.course')}</span>
            <span className="ase-metric-val">{shp.heading}°</span>
          </div>
          <div className="ase-metric-box">
            <Anchor size={13} style={{ color: shipPalette.fill }} />
            <span className="ase-metric-label">{t('popup.draft')}</span>
            <span className="ase-metric-val">{shp.draftM} m</span>
          </div>
        </div>
        <div className="ase-popup-divider" />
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
