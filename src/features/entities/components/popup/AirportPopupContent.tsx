import { Building2, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AirportEntity } from '../../../../shared/types/entities'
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
      <div
        className="ase-popup-header"
        style={{ background: 'rgba(25, 118, 210, 0.16)' }}
      >
        <div className="ase-popup-header-text">
          <div className="ase-popup-title-row">
            <Building2 size={16} className="ase-accent-blue" />
            <span className="ase-popup-title">{ap.name}</span>
          </div>
          <span className="ase-popup-subtitle">
            {ap.city}, {ap.country}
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
