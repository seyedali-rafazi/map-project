import { useTranslation } from 'react-i18next'
import type {
  AircraftEntity,
  AirportEntity,
  MapEntity,
  MaritimeTowerEntity,
  SelectedEntity,
  ShipEntity,
} from '../../../shared/types/entities'
import { ENTITY_CATEGORY_CONFIG } from '../constants/categoryConfig'

export interface SelectedEntityCardProps {
  selected: SelectedEntity
  data: MapEntity
}

export function SelectedEntityCard({ selected, data }: SelectedEntityCardProps) {
  const { t } = useTranslation()
  const meta = ENTITY_CATEGORY_CONFIG[selected.category]

  return (
    <div className="ase-selected-card">
      <div className="ase-selected-header">
        <span className="ase-selected-icon" style={{ color: meta.color }}>
          {meta.icon}
        </span>
        <span className="ase-selected-label">{t('layers.selected')}</span>
        <span className="ase-selected-id-chip">{selected.id}</span>
      </div>

      {selected.category === 'aircrafts' && (() => {
        const ac = data as AircraftEntity
        return (
          <>
            <div className="ase-selected-name">{ac.callsign}</div>
            <div className="ase-selected-meta latin-digits">{ac.airline}</div>
            <div className="ase-selected-meta latin-digits" style={{ marginTop: 4 }}>
              {ac.originName} → {ac.destinationName}
            </div>
            <div className="ase-selected-meta">
              {t('layers.alt')}: {ac.altitudeFt.toLocaleString()}{' '}
              {t('filter.units.ft')} · {ac.speedKnots} {t('filter.units.kts')}
            </div>
          </>
        )
      })()}

      {selected.category === 'airports' && (() => {
        const ap = data as AirportEntity
        return (
          <>
            <div className="ase-selected-name">{ap.name}</div>
            <div className="ase-selected-meta latin-digits">
              {ap.iata} / {ap.icao}
            </div>
            <div className="ase-selected-meta" style={{ marginTop: 4 }}>
              <span className="latin-digits">{ap.city}</span> · {ap.runways}{' '}
              {t('layers.runways')}
            </div>
          </>
        )
      })()}

      {selected.category === 'ships' && (() => {
        const shp = data as ShipEntity
        return (
          <>
            <div className="ase-selected-name">{shp.name}</div>
            <div className="ase-selected-meta latin-digits">
              {shp.vesselType} · MMSI {shp.mmsi}
            </div>
            <div className="ase-selected-meta" style={{ marginTop: 4 }}>
              <span className="latin-digits">
                {shp.originPort} → {shp.destinationPort}
              </span>{' '}
              · {shp.speedKnots} {t('filter.units.kn')}
            </div>
          </>
        )
      })()}

      {selected.category === 'maritimeTowers' && (() => {
        const twr = data as MaritimeTowerEntity
        return (
          <>
            <div className="ase-selected-name">{twr.name}</div>
            <div className="ase-selected-meta latin-digits">
              {twr.code} · {twr.towerType}
            </div>
            <div className="ase-selected-meta" style={{ marginTop: 4 }}>
              {t('layers.range')}: {twr.radarRangeNm} {t('filter.units.NM')} ·{' '}
              <span className="latin-digits">{twr.status}</span>
            </div>
          </>
        )
      })()}
    </div>
  )
}
