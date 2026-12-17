export type CoordinateFormat = 'DD' | 'DMS' | 'UTM' | 'MGRS'

export const COORDINATE_FORMATS: readonly CoordinateFormat[] = [
  'DD',
  'DMS',
  'UTM',
  'MGRS',
] as const

export function getNextCoordinateFormat(
  current: CoordinateFormat
): CoordinateFormat {
  const idx = COORDINATE_FORMATS.indexOf(current)
  return COORDINATE_FORMATS[(idx + 1) % COORDINATE_FORMATS.length]
}

// WGS84 ellipsoid constants
const WGS84_A = 6378137.0
const WGS84_F = 1 / 298.257223563
const WGS84_E2 = 2 * WGS84_F - WGS84_F * WGS84_F
const WGS84_E_PRIME2 = WGS84_E2 / (1 - WGS84_E2)
const UTM_K0 = 0.9996

const LAT_BANDS = 'CDEFGHJKLMNPQRSTUVWX'

// 100km column letter sets (cycles every 3 UTM zones)
const SET_ORIGIN_COLUMN_LETTERS = ['A', 'J', 'S'] as const
// 100km row letter sets (alternates odd/even UTM zones)
const SET_ORIGIN_ROW_LETTERS = ['A', 'F'] as const
// Valid MGRS letters (no I or O)
const MGRS_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const MGRS_ROW_LETTERS = 'ABCDEFGHJKLMNPQRSTUV'

function normalizeLongitude(lon: number): number {
  let l = lon
  while (l < -180) l += 360
  while (l >= 180) l -= 360
  return l
}

export interface UtmResult {
  zoneNumber: number
  zoneLetter: string
  easting: number
  northing: number
  hemisphere: 'N' | 'S'
  formatted: string
}

export function getUtmZoneBand(lat: number): string {
  if (lat < -80 || lat > 84) return ''
  const idx = Math.min(LAT_BANDS.length - 1, Math.floor((lat + 80) / 8))
  return LAT_BANDS[idx]
}

export function getUtmZoneNumber(lat: number, lon: number): number {
  const normLon = normalizeLongitude(lon)
  let zone = Math.floor((normLon + 180) / 6) + 1

  // Special zone for southwest Norway
  if (lat >= 56 && lat < 64 && normLon >= 3 && normLon < 12) {
    zone = 32
  }
  // Special zones for Svalbard
  if (lat >= 72 && lat < 84) {
    if (normLon >= 0 && normLon < 9) zone = 31
    else if (normLon >= 9 && normLon < 21) zone = 33
    else if (normLon >= 21 && normLon < 33) zone = 35
    else if (normLon >= 33 && normLon < 42) zone = 37
  }
  return zone
}

export function latLonToUTM(lat: number, lon: number): UtmResult | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  if (lat < -80 || lat > 84) return null

  const normLon = normalizeLongitude(lon)
  const zoneNumber = getUtmZoneNumber(lat, normLon)
  const zoneLetter = getUtmZoneBand(lat)
  const lonOrigin = (zoneNumber - 1) * 6 - 180 + 3

  const latRad = (lat * Math.PI) / 180
  const lonRad = (normLon * Math.PI) / 180
  const lonOriginRad = (lonOrigin * Math.PI) / 180

  const sinLat = Math.sin(latRad)
  const cosLat = Math.cos(latRad)
  const tanLat = Math.tan(latRad)

  const N = WGS84_A / Math.sqrt(1 - WGS84_E2 * sinLat * sinLat)
  const T = tanLat * tanLat
  const C = WGS84_E_PRIME2 * cosLat * cosLat
  const A = cosLat * (lonRad - lonOriginRad)

  const e4 = WGS84_E2 * WGS84_E2
  const e6 = e4 * WGS84_E2

  const M =
    WGS84_A *
    ((1 - WGS84_E2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * latRad -
      ((3 * WGS84_E2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) *
        Math.sin(2 * latRad) +
      ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * latRad) -
      ((35 * e6) / 3072) * Math.sin(6 * latRad))

  const easting =
    UTM_K0 *
      N *
      (A +
        ((1 - T + C) * Math.pow(A, 3)) / 6 +
        ((5 - 18 * T + T * T + 72 * C - 58 * WGS84_E_PRIME2) *
          Math.pow(A, 5)) /
          120) +
    500000.0

  let northing =
    UTM_K0 *
    (M +
      N *
        tanLat *
        ((A * A) / 2 +
          ((5 - T + 9 * C + 4 * C * C) * Math.pow(A, 4)) / 24 +
          ((61 - 58 * T + T * T + 600 * C - 330 * WGS84_E_PRIME2) *
            Math.pow(A, 6)) /
            720))

  if (lat < 0) {
    northing += 10000000.0
  }

  const roundedE = Math.round(easting)
  const roundedN = Math.round(northing)

  return {
    zoneNumber,
    zoneLetter,
    easting: roundedE,
    northing: roundedN,
    hemisphere: lat >= 0 ? 'N' : 'S',
    formatted: `${zoneNumber}${zoneLetter} ${roundedE}E ${roundedN}N`,
  }
}

export function latLonToMGRS(
  lat: number,
  lon: number,
  accuracy: 1 | 2 | 3 | 4 | 5 = 5
): string | null {
  const utm = latLonToUTM(lat, lon)
  if (!utm) return null

  const { zoneNumber, zoneLetter, easting, northing } = utm

  // 100km column letter (easting 100k index 1..8)
  const colSetIndex = (zoneNumber - 1) % 3
  const colOriginChar = SET_ORIGIN_COLUMN_LETTERS[colSetIndex]
  const colOriginIdx = MGRS_LETTERS.indexOf(colOriginChar)
  const e100k = Math.floor(easting / 100000)
  const colLetterIdx = (colOriginIdx + e100k - 1 + MGRS_LETTERS.length) % MGRS_LETTERS.length
  const colLetter = MGRS_LETTERS[colLetterIdx]

  // 100km row letter (northing mod 2,000,000m)
  const rowSetIndex = (zoneNumber - 1) % 2
  const rowOriginChar = SET_ORIGIN_ROW_LETTERS[rowSetIndex]
  const rowOriginIdx = MGRS_ROW_LETTERS.indexOf(rowOriginChar)
  const n100k = Math.floor(northing / 100000) % 20
  const rowLetterIdx = (rowOriginIdx + n100k) % MGRS_ROW_LETTERS.length
  const rowLetter = MGRS_ROW_LETTERS[rowLetterIdx]

  const eRem = Math.floor(easting % 100000)
  const nRem = Math.floor(northing % 100000)

  const divisor = Math.pow(10, 5 - accuracy)
  const eStr = String(Math.floor(eRem / divisor)).padStart(accuracy, '0')
  const nStr = String(Math.floor(nRem / divisor)).padStart(accuracy, '0')

  return `${zoneNumber}${zoneLetter} ${colLetter}${rowLetter} ${eStr} ${nStr}`
}

export function formatSingleDMS(value: number, isLat: boolean): string {
  const abs = Math.abs(value)
  let deg = Math.floor(abs)
  const minFloat = (abs - deg) * 60
  let min = Math.floor(minFloat)
  let sec = (minFloat - min) * 60

  if (sec >= 59.95) {
    sec = 0
    min += 1
  }
  if (min >= 60) {
    min = 0
    deg += 1
  }

  const hemi = isLat ? (value >= 0 ? 'N' : 'S') : value >= 0 ? 'E' : 'W'
  const minStr = String(min).padStart(2, '0')
  const secStr = sec.toFixed(1).padStart(4, '0')
  return `${deg}°${minStr}'${secStr}"${hemi}`
}

export function formatDMS(lat: number, lon: number): { lat: string; lon: string; full: string } {
  const latStr = formatSingleDMS(lat, true)
  const lonStr = formatSingleDMS(lon, false)
  return {
    lat: latStr,
    lon: lonStr,
    full: `${latStr}, ${lonStr}`,
  }
}

export function formatDD(
  lat: number,
  lon: number,
  precision = 5
): { lat: string; lon: string; full: string } {
  const latStr = lat.toFixed(precision)
  const lonStr = lon.toFixed(precision)
  return {
    lat: latStr,
    lon: lonStr,
    full: `${latStr}, ${lonStr}`,
  }
}

export interface FormattedCoordinateDisplay {
  format: CoordinateFormat
  primary: string
  secondary?: string
  copyText: string
}

export function formatCoordinateForDisplay(
  lat: number,
  lon: number,
  format: CoordinateFormat,
  precision = 5
): FormattedCoordinateDisplay {
  switch (format) {
    case 'DD': {
      const dd = formatDD(lat, lon, precision)
      return {
        format,
        primary: dd.lat,
        secondary: dd.lon,
        copyText: dd.full,
      }
    }
    case 'DMS': {
      const dms = formatDMS(lat, lon)
      return {
        format,
        primary: dms.lat,
        secondary: dms.lon,
        copyText: dms.full,
      }
    }
    case 'UTM': {
      const utm = latLonToUTM(lat, lon)
      if (!utm) {
        const dd = formatDD(lat, lon, precision)
        return {
          format,
          primary: `UPS ${dd.full}`,
          copyText: dd.full,
        }
      }
      return {
        format,
        primary: utm.formatted,
        copyText: utm.formatted,
      }
    }
    case 'MGRS': {
      const mgrs = latLonToMGRS(lat, lon, 5)
      if (!mgrs) {
        const dd = formatDD(lat, lon, precision)
        return {
          format,
          primary: `UPS ${dd.full}`,
          copyText: dd.full,
        }
      }
      return {
        format,
        primary: mgrs,
        copyText: mgrs,
      }
    }
  }
}
