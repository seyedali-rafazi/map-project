import { useEffect, useRef, useState } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import {
  Plane,
  Building2,
  Ship,
  RadioTower,
  X,
  Gauge,
  Compass,
  Mountain,
  Anchor,
  Radar,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useEntityDetailQuery } from '../api'
import { useMapLayers } from '../context/MapLayersContext'
import {
  SHIP_CATEGORY_PALETTE,
  resolveShipCategory,
} from '../layers/ship/shipIcons'
import AircraftThumb from './AircraftThumb'
import type {
  AircraftEntity,
  AirportEntity,
  MaritimeTowerEntity,
  ShipEntity,
} from '../types/entities'

const POPUP_WIDTH = 300
const POPUP_OFFSET_Y = 20

function InfoRow({
  label,
  value,
  latinDigits = false,
}: {
  label: string
  value: string | number
  latinDigits?: boolean
}) {
  return (
    <div className="ase-popup-info-row">
      <span className="ase-popup-info-label">{label}</span>
      <span className={`ase-popup-info-value ${latinDigits ? 'latin-digits' : ''}`}>
        {value}
      </span>
    </div>
  )
}

export default function MapItemPopup({ map }: { map: MapLibreMap | null }) {
  const { t } = useTranslation()
  const { selectedEntity, selectEntity, getSelectedEntityData } = useMapLayers()
  const detailQuery = useEntityDetailQuery(
    selectedEntity?.category ?? null,
    selectedEntity?.id ?? null
  )
  const activeData = detailQuery.data ?? getSelectedEntityData()
  const skipCloseRef = useRef(false)
  const [screenPos, setScreenPos] = useState<{ left: number; top: number } | null>(
    null
  )

  useEffect(() => {
    if (!map || !selectedEntity || !activeData) {
      setScreenPos(null)
      return
    }

    const updatePos = () => {
      try {
        const pt = map.project([activeData.lon, activeData.lat])
        const container = map.getContainer()
        const maxLeft = Math.max(12, container.clientWidth - POPUP_WIDTH - 12)
        const left = Math.min(
          maxLeft,
          Math.max(12, pt.x - POPUP_WIDTH / 2)
        )
        const top = Math.max(12, pt.y - POPUP_OFFSET_Y)
        setScreenPos({ left, top })
      } catch {
        setScreenPos(null)
      }
    }

    updatePos()
    map.on('move', updatePos)
    map.on('zoom', updatePos)
    map.on('resize', updatePos)

    return () => {
      map.off('move', updatePos)
      map.off('zoom', updatePos)
      map.off('resize', updatePos)
    }
  }, [map, selectedEntity, activeData])

  useEffect(() => {
    if (!map || !selectedEntity) return
    skipCloseRef.current = true
    const timer = window.setTimeout(() => {
      skipCloseRef.current = false
    }, 150)

    const handleMapClick = () => {
      if (skipCloseRef.current) return
      selectEntity(selectedEntity.category, null)
    }

    map.on('click', handleMapClick)
    return () => {
      window.clearTimeout(timer)
      map.off('click', handleMapClick)
    }
  }, [map, selectedEntity, selectEntity])

  if (!selectedEntity || !activeData || !screenPos) return null

  const handleClose = () => selectEntity(selectedEntity.category, null)

  return (
    <div
      className="ase-popup-shell"
      style={{
        left: screenPos.left,
        top: screenPos.top,
        width: POPUP_WIDTH,
        transform: 'translateY(-100%)',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="ase-popup-card">
        {selectedEntity.category === 'aircrafts' && (() => {
          const ac = activeData as AircraftEntity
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
                  onClick={handleClose}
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
                <InfoRow
                  label={t('popup.registration')}
                  value={ac.registration}
                  latinDigits
                />
                <InfoRow
                  label={t('popup.origin')}
                  value={`${ac.origin} · ${ac.originName}`}
                  latinDigits
                />
                <InfoRow
                  label={t('popup.destination')}
                  value={`${ac.destination} · ${ac.destinationName}`}
                  latinDigits
                />
                <InfoRow
                  label={t('popup.squawkStatus')}
                  value={`${ac.squawk} · ${ac.status}`}
                  latinDigits
                />
                <InfoRow
                  label={t('popup.position')}
                  value={`${ac.lat.toFixed(3)}°, ${ac.lon.toFixed(3)}°`}
                />
              </div>
            </>
          )
        })()}

        {selectedEntity.category === 'airports' && (() => {
          const ap = activeData as AirportEntity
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
                  onClick={handleClose}
                  aria-label={t('popup.closePopup')}
                >
                  <X size={15} />
                </button>
              </div>
              <div className="ase-popup-body">
                <InfoRow
                  label={t('popup.iataIcao')}
                  value={`${ap.iata} / ${ap.icao}`}
                  latinDigits
                />
                <InfoRow label={t('popup.category')} value={ap.type} latinDigits />
                <InfoRow
                  label={t('popup.elevation')}
                  value={`${ap.elevationFt.toLocaleString()} ${t('filter.units.ft')}`}
                />
                <InfoRow
                  label={t('popup.runways')}
                  value={`${ap.runways} (${t('popup.max')} ${ap.longestRunwayM} m)`}
                />
                <InfoRow label={t('popup.status')} value={ap.status} latinDigits />
                <InfoRow
                  label={t('popup.position')}
                  value={`${ap.lat.toFixed(3)}°, ${ap.lon.toFixed(3)}°`}
                />
              </div>
            </>
          )
        })()}

        {selectedEntity.category === 'ships' && (() => {
          const shp = activeData as ShipEntity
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
                  onClick={handleClose}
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
                <InfoRow
                  label={t('popup.mmsiImo')}
                  value={`${shp.mmsi} / ${shp.imo}`}
                  latinDigits
                />
                <InfoRow
                  label={t('popup.voyage')}
                  value={`${shp.originPort} → ${shp.destinationPort}`}
                  latinDigits
                />
                <InfoRow
                  label={t('popup.sizeDwt')}
                  value={`${shp.lengthM}m · ${shp.deadweightT.toLocaleString()} t`}
                />
                <InfoRow label={t('popup.region')} value={shp.seaRegion} latinDigits />
                <InfoRow label={t('popup.status')} value={shp.status} latinDigits />
              </div>
            </>
          )
        })()}

        {selectedEntity.category === 'maritimeTowers' && (() => {
          const twr = activeData as MaritimeTowerEntity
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
                  onClick={handleClose}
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
                <InfoRow label={t('popup.stationCode')} value={twr.code} latinDigits />
                <InfoRow
                  label={t('popup.waterway')}
                  value={`${twr.waterBody} · ${twr.country}`}
                  latinDigits
                />
                <InfoRow
                  label={t('popup.vhfBand')}
                  value={`${twr.vhfChannel}`}
                  latinDigits
                />
                <InfoRow label={t('popup.operator')} value={twr.operator} latinDigits />
                <InfoRow label={t('popup.status')} value={twr.status} latinDigits />
              </div>
            </>
          )
        })()}
      </div>
    </div>
  )
}
