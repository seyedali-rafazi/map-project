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

function InfoRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="ase-popup-info-row">
      <span className="ase-popup-info-label">{label}</span>
      <span className="ase-popup-info-value">{value}</span>
    </div>
  )
}

export default function MapItemPopup({ map }: { map: MapLibreMap | null }) {
  const { selectedEntity, selectEntity, getSelectedEntityData } = useMapLayers()
  const activeData = getSelectedEntityData()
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
                  aria-label="Close popup"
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
                    <span className="ase-metric-label">Alt</span>
                    <span className="ase-metric-val">
                      {ac.altitudeFt.toLocaleString()} ft
                    </span>
                  </div>
                  <div className="ase-metric-box">
                    <Gauge size={13} className="ase-accent-blue" />
                    <span className="ase-metric-label">Speed</span>
                    <span className="ase-metric-val">{ac.speedKnots} kts</span>
                  </div>
                  <div className="ase-metric-box">
                    <Compass size={13} className="ase-accent-blue" />
                    <span className="ase-metric-label">Hdg</span>
                    <span className="ase-metric-val">{ac.heading}°</span>
                  </div>
                </div>
                <div className="ase-popup-divider" />
                <InfoRow label="Registration" value={ac.registration} />
                <InfoRow label="Origin" value={`${ac.origin} · ${ac.originName}`} />
                <InfoRow
                  label="Destination"
                  value={`${ac.destination} · ${ac.destinationName}`}
                />
                <InfoRow label="Squawk / Status" value={`${ac.squawk} · ${ac.status}`} />
                <InfoRow
                  label="Position"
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
                >
                  <X size={15} />
                </button>
              </div>
              <div className="ase-popup-body">
                <InfoRow label="IATA / ICAO" value={`${ap.iata} / ${ap.icao}`} />
                <InfoRow label="Category" value={ap.type} />
                <InfoRow
                  label="Elevation"
                  value={`${ap.elevationFt.toLocaleString()} ft`}
                />
                <InfoRow
                  label="Runways"
                  value={`${ap.runways} (Max ${ap.longestRunwayM} m)`}
                />
                <InfoRow label="Status" value={ap.status} />
                <InfoRow
                  label="Position"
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
                    {shp.vesselType} · Flag: {shp.flag}
                  </span>
                </div>
                <button
                  type="button"
                  className="ase-popup-close-inline"
                  onClick={handleClose}
                >
                  <X size={15} />
                </button>
              </div>
              <div className="ase-popup-body">
                <div className="ase-popup-metrics">
                  <div className="ase-metric-box">
                    <Gauge size={13} style={{ color: shipPalette.fill }} />
                    <span className="ase-metric-label">Speed</span>
                    <span className="ase-metric-val">{shp.speedKnots} kn</span>
                  </div>
                  <div className="ase-metric-box">
                    <Compass size={13} style={{ color: shipPalette.fill }} />
                    <span className="ase-metric-label">Course</span>
                    <span className="ase-metric-val">{shp.heading}°</span>
                  </div>
                  <div className="ase-metric-box">
                    <Anchor size={13} style={{ color: shipPalette.fill }} />
                    <span className="ase-metric-label">Draft</span>
                    <span className="ase-metric-val">{shp.draftM} m</span>
                  </div>
                </div>
                <div className="ase-popup-divider" />
                <InfoRow label="MMSI / IMO" value={`${shp.mmsi} / ${shp.imo}`} />
                <InfoRow
                  label="Voyage"
                  value={`${shp.originPort} → ${shp.destinationPort}`}
                />
                <InfoRow
                  label="Size / DWT"
                  value={`${shp.lengthM}m · ${shp.deadweightT.toLocaleString()} t`}
                />
                <InfoRow label="Region" value={shp.seaRegion} />
                <InfoRow label="Status" value={shp.status} />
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
                >
                  <X size={15} />
                </button>
              </div>
              <div className="ase-popup-body">
                <div className="ase-popup-metrics">
                  <div className="ase-metric-box">
                    <Radar size={13} style={{ color: '#a78bfa' }} />
                    <span className="ase-metric-label">Radar</span>
                    <span className="ase-metric-val">{twr.radarRangeNm} NM</span>
                  </div>
                  <div className="ase-metric-box">
                    <RadioTower size={13} style={{ color: '#a78bfa' }} />
                    <span className="ase-metric-label">AIS</span>
                    <span className="ase-metric-val">{twr.aisRangeNm} NM</span>
                  </div>
                  <div className="ase-metric-box">
                    <Mountain size={13} style={{ color: '#a78bfa' }} />
                    <span className="ase-metric-label">Height</span>
                    <span className="ase-metric-val">{twr.heightM} m</span>
                  </div>
                </div>
                <div className="ase-popup-divider" />
                <InfoRow label="Station Code" value={twr.code} />
                <InfoRow label="Waterway" value={`${twr.waterBody} · ${twr.country}`} />
                <InfoRow label="VHF / Band" value={`${twr.vhfChannel}`} />
                <InfoRow label="Operator" value={twr.operator} />
                <InfoRow label="Status" value={twr.status} />
              </div>
            </>
          )
        })()}
      </div>
    </div>
  )
}
