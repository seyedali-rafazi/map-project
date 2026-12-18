import { useTranslation } from 'react-i18next'
import { Badge, Card } from '@/shared/components/ui'
import type {
  AircraftEntity,
  AirportEntity,
  MapEntity,
  MaritimeTowerEntity,
  SelectedEntity,
  ShipEntity,
} from '@/shared/types/entities'
import { ENTITY_CATEGORY_CONFIG } from '../constants/categoryConfig'

export interface SelectedEntityCardProps {
  selected: SelectedEntity
  data: MapEntity
}

export function SelectedEntityCard({ selected, data }: SelectedEntityCardProps) {
  const { t } = useTranslation()
  const meta = ENTITY_CATEGORY_CONFIG[selected.category]

  return (
    <Card className="mt-auto shrink-0 border-white/8 bg-[#2a2d30] p-3">
      <div className="mb-1.5 flex items-center gap-1.5">
        <span className="inline-flex items-center" style={{ color: meta.color }}>
          {meta.icon}
        </span>
        <span className="text-[0.68rem] font-bold tracking-[0.04em] text-white/55">
          {t('layers.selected')}
        </span>
        <Badge
          variant="secondary"
          className="latin-digits ms-auto border-0 bg-white/8 px-2 py-0.5 text-[0.62rem] text-white/85"
        >
          {selected.id}
        </Badge>
      </div>

      {selected.category === 'aircrafts' &&
        (() => {
          const ac = data as AircraftEntity
          return (
            <>
              <div className="latin-digits text-[0.85rem] font-bold text-white/95">
                {ac.callsign}
              </div>
              <div className="latin-digits text-[0.72rem] leading-snug text-white/60">
                {ac.airline}
              </div>
              <div className="latin-digits mt-1 text-[0.72rem] leading-snug text-white/60">
                {ac.originName} → {ac.destinationName}
              </div>
              <div className="text-[0.72rem] leading-snug text-white/60">
                {t('layers.alt')}: {ac.altitudeFt.toLocaleString()}{' '}
                {t('filter.units.ft')} · {ac.speedKnots} {t('filter.units.kts')}
              </div>
            </>
          )
        })()}

      {selected.category === 'airports' &&
        (() => {
          const ap = data as AirportEntity
          return (
            <>
              <div className="latin-digits text-[0.85rem] font-bold text-white/95">
                {ap.name}
              </div>
              <div className="latin-digits text-[0.72rem] leading-snug text-white/60">
                {ap.iata} / {ap.icao}
              </div>
              <div className="mt-1 text-[0.72rem] leading-snug text-white/60">
                <span className="latin-digits">{ap.city}</span> · {ap.runways}{' '}
                {t('layers.runways')}
              </div>
            </>
          )
        })()}

      {selected.category === 'ships' &&
        (() => {
          const shp = data as ShipEntity
          return (
            <>
              <div className="latin-digits text-[0.85rem] font-bold text-white/95">
                {shp.name}
              </div>
              <div className="latin-digits text-[0.72rem] leading-snug text-white/60">
                {shp.vesselType} · MMSI {shp.mmsi}
              </div>
              <div className="mt-1 text-[0.72rem] leading-snug text-white/60">
                <span className="latin-digits">
                  {shp.originPort} → {shp.destinationPort}
                </span>{' '}
                · {shp.speedKnots} {t('filter.units.kn')}
              </div>
            </>
          )
        })()}

      {selected.category === 'maritimeTowers' &&
        (() => {
          const twr = data as MaritimeTowerEntity
          return (
            <>
              <div className="latin-digits text-[0.85rem] font-bold text-white/95">
                {twr.name}
              </div>
              <div className="latin-digits text-[0.72rem] leading-snug text-white/60">
                {twr.code} · {twr.towerType}
              </div>
              <div className="mt-1 text-[0.72rem] leading-snug text-white/60">
                {t('layers.range')}: {twr.radarRangeNm} {t('filter.units.NM')} ·{' '}
                <span className="latin-digits">{twr.status}</span>
              </div>
            </>
          )
        })()}
    </Card>
  )
}
