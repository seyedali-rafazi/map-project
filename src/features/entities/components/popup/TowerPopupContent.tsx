import { Mountain, Radar, RadioTower, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { MaritimeTowerEntity } from '../../../../shared/types/entities'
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
      <div
        className="ase-popup-header"
        style={{ background: 'rgba(124, 58, 237, 0.18)' }}
      >
        <div className="ase-popup-header-text">
          <div className="ase-popup-title-row">
            <RadioTower size={16} style={{ color: '#a78bfa' }} />
            <span className="ase-popup-title">{twr.name}</span>
          </div>
          <span
            className="ase-popup-chip"
            style={{ background: '#7c3aed', color: '#fff', marginTop: 4 }}
          >
            {twr.towerType}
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
            <Radar size={13} style={{ color: '#a78bfa' }} />
            <span className="ase-metric-label">{t('popup.radar')}</span>
            <span className="ase-metric-val">
              {twr.radarRangeNm} {t('filter.units.NM')}
            </span>
          </div>
          <div className="ase-metric-box">
            <RadioTower size={13} style={{ color: '#a78bfa' }} />
            <span className="ase-metric-label">{t('popup.ais')}</span>
            <span className="ase-metric-val">
              {twr.aisRangeNm} {t('filter.units.NM')}
            </span>
          </div>
          <div className="ase-metric-box">
            <Mountain size={13} style={{ color: '#a78bfa' }} />
            <span className="ase-metric-label">{t('popup.height')}</span>
            <span className="ase-metric-val">{twr.heightM} m</span>
          </div>
        </div>
        <div className="ase-popup-divider" />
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
