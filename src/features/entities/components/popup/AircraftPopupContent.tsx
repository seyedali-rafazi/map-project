import { Compass, Gauge, Mountain, Plane, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AircraftEntity } from '../../../../shared/types/entities'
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
      <div className="ase-popup-hero">
        <AircraftThumb
          aircraftType={ac.aircraftType}
          category={ac.category}
          iconSize={110}
        />
        <div className="ase-popup-hero-scrim" />
        <button
          type="button"
          className="ase-popup-close"
          onClick={onClose}
          aria-label={t('popup.closePopup')}
        >
          <X size={15} />
        </button>
        <div className="ase-popup-hero-title">
          <div className="ase-popup-title-row">
            <Plane size={15} className="ase-accent-blue" />
            <span className="ase-popup-title">{ac.callsign}</span>
            <span className="ase-popup-chip">{ac.aircraftType}</span>
          </div>
          <div className="ase-popup-subtitle">{ac.airline}</div>
        </div>
      </div>
      <div className="ase-popup-body">
        <div className="ase-popup-metrics">
          <div className="ase-metric-box">
            <Mountain size={13} className="ase-accent-blue" />
            <span className="ase-metric-label">{t('popup.alt')}</span>
            <span className="ase-metric-val">
              {ac.altitudeFt.toLocaleString()} {t('filter.units.ft')}
            </span>
          </div>
          <div className="ase-metric-box">
            <Gauge size={13} className="ase-accent-blue" />
            <span className="ase-metric-label">{t('popup.speed')}</span>
            <span className="ase-metric-val">
              {ac.speedKnots} {t('filter.units.kts')}
            </span>
          </div>
          <div className="ase-metric-box">
            <Compass size={13} className="ase-accent-blue" />
            <span className="ase-metric-label">{t('popup.hdg')}</span>
            <span className="ase-metric-val">{ac.heading}°</span>
          </div>
        </div>
        <div className="ase-popup-divider" />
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
