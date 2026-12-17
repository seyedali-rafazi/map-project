import { useEffect, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { isDarkColor } from '../../../shared/utils/color'
import { useMapInstance } from '../../core/MapInstanceContext'

export type ScaleUnitSystem = 'metric' | 'imperial' | 'nautical'

const UNIT_CYCLE: ScaleUnitSystem[] = ['metric', 'imperial', 'nautical']

function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371008.8
  const toRad = Math.PI / 180
  const dLat = (lat2 - lat1) * toRad
  const dLon = (lon2 - lon1) * toRad
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * toRad) *
      Math.cos(lat2 * toRad) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function getNiceRoundNumber(num: number): number {
  if (num <= 0 || !Number.isFinite(num)) return 1
  const pow10 = Math.pow(10, Math.floor(Math.log10(num)))
  const d = num / pow10
  if (d >= 10) return 10 * pow10
  if (d >= 5) return 5 * pow10
  if (d >= 3) return 3 * pow10
  if (d >= 2) return 2 * pow10
  return pow10
}

export interface ComputedScaleBar {
  widthPx: number
  value: number
  unitKey: 'm' | 'km' | 'ft' | 'mi' | 'nm'
}

export function computeMapScaleBar(
  map: MapLibreMap,
  unit: ScaleUnitSystem = 'metric',
  maxWidthPx = 116
): ComputedScaleBar | null {
  try {
    const container = map.getContainer()
    const y = container.clientHeight / 2
    const x = container.clientWidth / 2
    const left = map.unproject([x - maxWidthPx / 2, y])
    const right = map.unproject([x + maxWidthPx / 2, y])
    const maxMeters = haversineMeters(left.lat, left.lng, right.lat, right.lng)
    if (!Number.isFinite(maxMeters) || maxMeters <= 0) return null

    if (unit === 'imperial') {
      const maxFeet = maxMeters * 3.2808399
      if (maxFeet >= 5280) {
        const maxMiles = maxFeet / 5280
        const niceMiles = getNiceRoundNumber(maxMiles)
        return {
          widthPx: Math.max(28, Math.round((maxWidthPx * niceMiles) / maxMiles)),
          value: niceMiles,
          unitKey: 'mi',
        }
      }
      const niceFeet = getNiceRoundNumber(maxFeet)
      return {
        widthPx: Math.max(28, Math.round((maxWidthPx * niceFeet) / maxFeet)),
        value: niceFeet,
        unitKey: 'ft',
      }
    }

    if (unit === 'nautical') {
      const maxNm = maxMeters / 1852
      const niceNm =
        maxNm >= 1
          ? getNiceRoundNumber(maxNm)
          : Number(maxNm.toFixed(1)) || 0.1
      return {
        widthPx: Math.max(28, Math.round((maxWidthPx * niceNm) / maxNm)),
        value: niceNm,
        unitKey: 'nm',
      }
    }

    if (maxMeters >= 1000) {
      const maxKm = maxMeters / 1000
      const niceKm = getNiceRoundNumber(maxKm)
      return {
        widthPx: Math.max(28, Math.round((maxWidthPx * niceKm) / maxKm)),
        value: niceKm,
        unitKey: 'km',
      }
    }

    const niceMeters = getNiceRoundNumber(maxMeters)
    return {
      widthPx: Math.max(28, Math.round((maxWidthPx * niceMeters) / maxMeters)),
      value: niceMeters,
      unitKey: 'm',
    }
  } catch {
    return null
  }
}

export interface MapScaleBarProps {
  maxWidth?: number
  backgroundColor?: string
  style?: CSSProperties
  className?: string
}

export function MapScaleBar({
  maxWidth = 116,
  backgroundColor,
  style,
  className = '',
}: MapScaleBarProps) {
  const { t } = useTranslation()
  const map = useMapInstance()
  const [unit, setUnit] = useState<ScaleUnitSystem>('metric')
  const [scale, setScale] = useState<ComputedScaleBar | null>(null)

  useEffect(() => {
    if (!map) return

    const update = () => {
      setScale(computeMapScaleBar(map, unit, maxWidth))
    }

    update()
    map.on('move', update)
    map.on('zoom', update)
    map.on('resize', update)

    return () => {
      map.off('move', update)
      map.off('zoom', update)
      map.off('resize', update)
    }
  }, [map, unit, maxWidth])

  if (!scale) return null

  const isDark = isDarkColor(backgroundColor ?? '#313334')
  const unitLabel = t(`mapTools.scaleBar.units.${scale.unitKey}`)

  const handleCycleUnit = () => {
    const idx = UNIT_CYCLE.indexOf(unit)
    setUnit(UNIT_CYCLE[(idx + 1) % UNIT_CYCLE.length])
  }

  return (
    <button
      type="button"
      className={`mlt-scale-bar ${isDark ? 'mlt-dark' : 'mlt-light'} ${className}`.trim()}
      style={{
        ...(backgroundColor ? { background: backgroundColor } : {}),
        ...style,
      }}
      onClick={handleCycleUnit}
      title={t('mapTools.scaleBar.tooltip')}
    >
      <span className="mlt-scale-label">
        <span className="latin-digits">{scale.value.toLocaleString()}</span>{' '}
        {unitLabel}
      </span>
      <span
        className="mlt-scale-track"
        style={{ width: `${scale.widthPx}px` }}
      />
    </button>
  )
}
