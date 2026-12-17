import type { FeatureCollection, LineString, MultiPolygon, Polygon, Position } from 'geojson'

const DEG2RAD = Math.PI / 180
const RAD2DEG = 180 / Math.PI
const MAX_MERCATOR_LAT = 85.0511

export interface SubsolarPoint {
  lat: number
  lon: number
}

export interface DayNightBandConfig {
  id: 'civil' | 'nautical' | 'astronomical' | 'night'
  elevationDeg: number
  lightOpacity: number
  darkOpacity: number
}

export const DAY_NIGHT_BANDS: readonly DayNightBandConfig[] = [
  { id: 'civil', elevationDeg: 0, lightOpacity: 0.14, darkOpacity: 0.18 },
  { id: 'nautical', elevationDeg: -6, lightOpacity: 0.14, darkOpacity: 0.17 },
  { id: 'astronomical', elevationDeg: -12, lightOpacity: 0.14, darkOpacity: 0.17 },
  { id: 'night', elevationDeg: -18, lightOpacity: 0.16, darkOpacity: 0.2 },
] as const

export interface DayNightGeoJSONSet {
  subsolar: SubsolarPoint
  bands: Record<DayNightBandConfig['id'], FeatureCollection<Polygon | MultiPolygon>>
  terminatorLine: FeatureCollection<LineString>
}

function normalizeRad(rad: number): number {
  let r = (rad + Math.PI) % (2 * Math.PI)
  if (r < 0) r += 2 * Math.PI
  return r - Math.PI
}

function normalizeLonDeg(lon: number): number {
  let d = (lon + 180) % 360
  if (d < 0) d += 360
  return d - 180
}

function clampLat(latDeg: number): number {
  return Math.max(-MAX_MERCATOR_LAT, Math.min(MAX_MERCATOR_LAT, latDeg))
}

/**
 * Computes the Earth coordinates (latitude, longitude) directly beneath the Sun
 * for the given UTC date using standard Astronomical Almanac solar coordinates.
 */
export function getSubsolarPoint(date: Date = new Date()): SubsolarPoint {
  const jd = date.getTime() / 86400000 + 2440587.5
  const n = jd - 2451545.0

  const meanLon = ((280.46 + 0.9856474 * n) % 360 + 360) % 360
  const meanAnomaly = (((357.528 + 0.9856003 * n) % 360 + 360) % 360) * DEG2RAD
  const eclipticLon =
    (meanLon + 1.915 * Math.sin(meanAnomaly) + 0.02 * Math.sin(2 * meanAnomaly)) *
    DEG2RAD
  const obliquity = (23.439 - 0.0000004 * n) * DEG2RAD

  const sinDec = Math.sin(obliquity) * Math.sin(eclipticLon)
  const decRad = Math.asin(Math.max(-1, Math.min(1, sinDec)))

  const raRad = Math.atan2(
    Math.cos(obliquity) * Math.sin(eclipticLon),
    Math.cos(eclipticLon)
  )

  const gmstHours =
    ((18.697374558 + 24.06570982441908 * n) % 24 + 24) % 24
  const gmstRad = gmstHours * 15 * DEG2RAD

  const lonDeg = normalizeLonDeg((raRad - gmstRad) * RAD2DEG)

  return {
    lat: decRad * RAD2DEG,
    lon: lonDeg,
  }
}

/**
 * Solves sin(phi)*sin(dec) + cos(phi)*cos(dec)*cos(H) = sin(h)
 * for all latitudes phi in [-90, 90] degrees at a given longitude.
 */
function solveLatitudesForLon(
  lonDeg: number,
  decRad: number,
  sunLonDeg: number,
  sinH: number
): number[] {
  const H = (lonDeg - sunLonDeg) * DEG2RAD
  const A = Math.sin(decRad)
  const B = Math.cos(decRad) * Math.cos(H)
  const R = Math.hypot(A, B)

  if (R < 1e-12 || R + 1e-9 < Math.abs(sinH)) {
    return []
  }

  const ratio = Math.max(-1, Math.min(1, sinH / R))
  const alpha0 = Math.atan2(B, A)
  const theta = Math.asin(ratio)

  const cand1 = normalizeRad(theta - alpha0)
  const cand2 = normalizeRad(Math.PI - theta - alpha0)

  const roots: number[] = []
  const halfPi = Math.PI / 2 + 1e-7

  if (Math.abs(cand1) <= halfPi) {
    roots.push(clampLat(cand1 * RAD2DEG))
  }
  if (Math.abs(cand2) <= halfPi && Math.abs(cand2 - cand1) > 1e-6) {
    roots.push(clampLat(cand2 * RAD2DEG))
  }

  roots.sort((a, b) => a - b)
  return roots
}

function buildPolarCapCollection(
  sunLatDeg: number,
  sunLonDeg: number,
  elevationDeg: number,
  stepDeg = 2
): {
  collection: FeatureCollection<Polygon | MultiPolygon>
  curve: Position[]
} {
  // Avoid exact zero declination singularity at equinox for h = 0
  const effectiveLat =
    Math.abs(sunLatDeg) < 0.005 ? (sunLatDeg >= 0 ? 0.005 : -0.005) : sunLatDeg
  const decRad = effectiveLat * DEG2RAD
  const sinH = Math.sin(elevationDeg * DEG2RAD)

  const curve: Position[] = []
  for (let lon = -180; lon <= 180; lon += stepDeg) {
    const roots = solveLatitudesForLon(lon, decRad, sunLonDeg, sinH)
    const lat = roots.length > 0 ? roots[0] : effectiveLat > 0 ? -MAX_MERCATOR_LAT : MAX_MERCATOR_LAT
    curve.push([lon, lat])
  }

  // If sun is in Northern Hemisphere (dec > 0), South Pole is in night (-MAX_MERCATOR_LAT).
  // If sun is in Southern Hemisphere (dec < 0), North Pole is in night (+MAX_MERCATOR_LAT).
  const poleLat = effectiveLat > 0 ? -MAX_MERCATOR_LAT : MAX_MERCATOR_LAT

  let ring: Position[]
  if (poleLat > 0) {
    // Counterclockwise: left-to-right along southern edge, then across top (+MAX_MERCATOR_LAT)
    ring = [
      ...curve,
      [180, MAX_MERCATOR_LAT],
      [-180, MAX_MERCATOR_LAT],
      curve[0],
    ]
  } else {
    // Counterclockwise: right-to-left along northern edge, then across bottom (-MAX_MERCATOR_LAT)
    const reversed = [...curve].reverse()
    ring = [
      ...reversed,
      [-180, -MAX_MERCATOR_LAT],
      [180, -MAX_MERCATOR_LAT],
      reversed[0],
    ]
  }

  return {
    curve,
    collection: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { elevationDeg },
          geometry: {
            type: 'Polygon',
            coordinates: [ring],
          },
        },
      ],
    },
  }
}

function buildNonPolarCapCollection(
  sunLatDeg: number,
  sunLonDeg: number,
  elevationDeg: number,
  stepDeg = 2
): FeatureCollection<Polygon | MultiPolygon> {
  const decRad = sunLatDeg * DEG2RAD
  const sinH = Math.sin(elevationDeg * DEG2RAD)
  const sinDec = Math.sin(decRad)
  const cosDec = Math.cos(decRad)

  const diffSq = sinH * sinH - sinDec * sinDec
  if (diffSq < 0 || cosDec < 1e-9) {
    return { type: 'FeatureCollection', features: [] }
  }

  const cosDeltaLon = Math.max(-1, Math.min(1, Math.sqrt(diffSq) / cosDec))
  const deltaLonDeg = Math.acos(cosDeltaLon) * RAD2DEG
  const antiLonDeg = normalizeLonDeg(sunLonDeg + 180)

  const rawStart = antiLonDeg - deltaLonDeg
  const rawEnd = antiLonDeg + deltaLonDeg

  // Split interval at +-180 so every polygon stays cleanly inside [-180, 180]
  const segments: Array<[number, number]> = []
  if (rawStart < -180) {
    segments.push([-180, Math.min(180, rawEnd)])
    segments.push([Math.max(-180, rawStart + 360), 180])
  } else if (rawEnd > 180) {
    segments.push([Math.max(-180, rawStart), 180])
    segments.push([-180, Math.min(180, rawEnd - 360)])
  } else {
    segments.push([rawStart, rawEnd])
  }

  const polygons: Position[][][] = []

  for (const [segStart, segEnd] of segments) {
    if (segEnd - segStart < 1e-4) continue

    const lons: number[] = [segStart]
    const firstGrid = Math.ceil(segStart / stepDeg) * stepDeg
    for (let lon = firstGrid; lon < segEnd; lon += stepDeg) {
      if (lon - lons[lons.length - 1] > 1e-4) {
        lons.push(lon)
      }
    }
    if (segEnd - lons[lons.length - 1] > 1e-4) {
      lons.push(segEnd)
    }

    const lower: Position[] = []
    const upper: Position[] = []

    for (const lon of lons) {
      const roots = solveLatitudesForLon(lon, decRad, sunLonDeg, sinH)
      if (roots.length === 2) {
        lower.push([lon, roots[0]])
        upper.push([lon, roots[1]])
      } else if (roots.length === 1) {
        lower.push([lon, roots[0]])
        upper.push([lon, roots[0]])
      }
    }

    if (lower.length < 2) continue

    // Counterclockwise ring: lower edge left-to-right, upper edge right-to-left
    const ring: Position[] = [...lower, ...upper.reverse(), lower[0]]
    polygons.push([ring])
  }

  if (polygons.length === 0) {
    return { type: 'FeatureCollection', features: [] }
  }

  if (polygons.length === 1) {
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { elevationDeg },
          geometry: {
            type: 'Polygon',
            coordinates: polygons[0],
          },
        },
      ],
    }
  }

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { elevationDeg },
        geometry: {
          type: 'MultiPolygon',
          coordinates: polygons,
        },
      },
    ],
  }
}

/**
 * Generates GeoJSON layers for the solar terminator line and 4 concentric twilight/night bands
 * (civil 0°, nautical -6°, astronomical -12°, full night -18°).
 */
export function createDayNightGeoJSON(date: Date = new Date()): DayNightGeoJSONSet {
  const subsolar = getSubsolarPoint(date)

  const bands = {} as DayNightGeoJSONSet['bands']
  let terminatorCurve: Position[] = []

  for (const band of DAY_NIGHT_BANDS) {
    const absDec = Math.abs(subsolar.lat)
    const absElev = Math.abs(band.elevationDeg)

    if (band.elevationDeg === 0 || absDec > absElev + 0.05) {
      const { collection, curve } = buildPolarCapCollection(
        subsolar.lat,
        subsolar.lon,
        band.elevationDeg
      )
      bands[band.id] = collection
      if (band.elevationDeg === 0) {
        terminatorCurve = curve
      }
    } else {
      bands[band.id] = buildNonPolarCapCollection(
        subsolar.lat,
        subsolar.lon,
        band.elevationDeg
      )
    }
  }

  const terminatorLine: FeatureCollection<LineString> = {
    type: 'FeatureCollection',
    features:
      terminatorCurve.length >= 2
        ? [
            {
              type: 'Feature',
              properties: { label: 'Solar Terminator' },
              geometry: {
                type: 'LineString',
                coordinates: terminatorCurve,
              },
            },
          ]
        : [],
  }

  return {
    subsolar,
    bands,
    terminatorLine,
  }
}
