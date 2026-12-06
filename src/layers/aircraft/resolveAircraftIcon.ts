import iconMapping from './aircraftIconMapping.json'

export type AircraftIconCategory =
  | 'commercial_airliner'
  | 'large_passenger'
  | 'small_passenger'
  | 'business_jet'
  | 'cargo'
  | 'helicopter'
  | 'military'
  | 'turboprop'
  | 'unknown'

export interface AircraftIconInput {
  aircraftType?: string
  aircraft_icao?: string
  category?: number | string
  model?: string
  manufacturer?: string
}

export interface AircraftAtlasFrame {
  x: number
  y: number
  width: number
  height: number
  anchorX: number
  anchorY: number
}

const AVAILABLE = new Set(Object.keys(iconMapping))

/** Common non-ICAO or family aliases -> atlas icon ids (from asemanha-main) */
const TYPE_ALIASES: Record<string, string> = {
  A319: 'A320',
  '319': 'A320',
  '320': 'A320',
  '321': 'A321',
  A320200: 'A320',
  A320NEO: 'A20N',
  A321NEO: 'A21N',
  A330200: 'A332',
  A330300: 'A333',
  A330900: 'A339',
  A340300: 'A343',
  A340600: 'A346',
  A350900: 'A359',
  A3501000: 'A35K',
  A380800: 'A388',
  A380: 'A388',
  B737: 'B738',
  B737400: 'B734',
  B737500: 'B735',
  B737800: 'B738',
  '737': 'B738',
  '738': 'B738',
  '739': 'B739',
  B747: 'B744',
  B7478F: 'B748',
  B7478I: 'B748',
  '747': 'B744',
  B777: 'B77W',
  B777200ER: 'B772',
  B777300ER: 'B77W',
  B777F: 'B77L',
  '777': 'B77W',
  B787: 'B789',
  B7878: 'B788',
  B7879: 'B789',
  B78710: 'B78X',
  '787': 'B789',
  '380': 'A388',
  E175: 'E170',
  E190: 'E195',
  ERJ: 'E170',
  CRJ: 'CRJ9',
  GLF5: 'GLF6',
  GLEX: 'GL5T',
  G650: 'GLF6',
  GULFSTREAMG650: 'GLF6',
  CL60: 'C25B',
  C56X: 'C25B',
  C680: 'C750',
  LJ45: 'LJ35',
  LJ60: 'LJ35',
  AW139: 'EC45',
  H135: 'EC35',
  H145: 'EC45',
  EC130: 'EC35',
  B407: 'R44',
  B206: 'R44',
  DH8A: 'DH8C',
  DH8B: 'DH8C',
  Q400: 'DH8D',
  AT72: 'AT75',
  AT76: 'AT75',
  ATR72600: 'AT75',
  A400M: 'A400',
  C17A: 'C17',
  C130J: 'C130',
  IL76TD: 'IL76',
  F100: 'RJ85',
  FOKKER100: 'RJ85',
  'MD-83': 'B722',
  MD83: 'B722',
}

const HELICOPTER_PREFIXES = [
  'EC',
  'AS3',
  'AS6',
  'H47',
  'H60',
  'H64',
  'UH1',
  'R44',
  'MI2',
  'S61',
  'NH9',
  'AW1',
]

const MILITARY_PREFIXES = [
  'F15',
  'F16',
  'F18',
  'F22',
  'F35',
  'F5',
  'EUFI',
  'RFAL',
  'HAWK',
  'TOR',
  'A10',
  'B1',
  'B52',
  'C17',
  'C5',
  'E3',
  'P3',
  'P8',
  'T38',
  'AJET',
]

const BUSINESS_PREFIXES = [
  'C25',
  'C56',
  'C68',
  'C75',
  'FA7',
  'GLF',
  'GL5',
  'LJ',
  'E35',
  'E55',
  'CL3',
  'CL6',
  'P180',
]

const TURBOPROP_PREFIXES = [
  'DH8',
  'AT4',
  'AT7',
  'ATR',
  'SF3',
  'B190',
  'PC12',
  'PC6',
  'C208',
  'AN26',
  'AN12',
  'F50',
]

const CARGO_CODES = new Set([
  'A124',
  'A225',
  'A3ST',
  'BLCF',
  'C130',
  'C160',
  'C17',
  'C5M',
  'IL76',
  'AN12',
  'MD11',
  'DC10',
  'B74S',
])

const LARGE_PASSENGER_PREFIXES = [
  'A33',
  'A34',
  'A35',
  'A38',
  'B74',
  'B77',
  'B78',
  'A30',
  'A31',
]

function normalizeTypeCode(raw?: string): string {
  if (!raw) return ''
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

function candidateCodes(raw?: string): string[] {
  const cleaned = normalizeTypeCode(raw)
  if (!cleaned) return []

  const out: string[] = []
  const push = (v: string) => {
    if (v && !out.includes(v)) out.push(v)
  }

  push(cleaned)
  if (TYPE_ALIASES[cleaned]) push(TYPE_ALIASES[cleaned])
  if (cleaned.length > 4) {
    push(cleaned.slice(0, 4))
    push(cleaned.slice(0, 3))
  }
  if (cleaned.length >= 4 && TYPE_ALIASES[cleaned.slice(0, 4)]) {
    push(TYPE_ALIASES[cleaned.slice(0, 4)])
  }

  return out
}

function firstAvailable(candidates: string[]): string | null {
  for (const id of candidates) {
    if (AVAILABLE.has(id)) return id
  }
  return null
}

function startsWithAny(code: string, prefixes: string[]): boolean {
  return prefixes.some((p) => code.startsWith(p))
}

export function resolveAircraftIconCategory(
  input: AircraftIconInput
): AircraftIconCategory {
  const code =
    normalizeTypeCode(input.aircraft_icao) ||
    normalizeTypeCode(input.aircraftType) ||
    normalizeTypeCode(input.model)

  if (code) {
    if (CARGO_CODES.has(code) || startsWithAny(code, ['IL76', 'A124', 'A225'])) {
      return 'cargo'
    }
    if (startsWithAny(code, HELICOPTER_PREFIXES)) return 'helicopter'
    if (startsWithAny(code, MILITARY_PREFIXES)) return 'military'
    if (startsWithAny(code, BUSINESS_PREFIXES)) return 'business_jet'
    if (startsWithAny(code, TURBOPROP_PREFIXES)) return 'turboprop'
    if (startsWithAny(code, LARGE_PASSENGER_PREFIXES)) return 'large_passenger'
    if (startsWithAny(code, ['CRJ', 'E17', 'E19', 'E70', 'AT7', 'DH8', 'SF3', 'RJ'])) {
      return 'small_passenger'
    }
    if (startsWithAny(code, ['A31', 'A32', 'B73', 'BCS', 'A20', 'A21'])) {
      return 'commercial_airliner'
    }
  }

  if (typeof input.category === 'string') {
    const cat = input.category.toLowerCase()
    if (cat === 'helicopter') return 'helicopter'
    if (cat === 'cargo') return 'cargo'
    if (cat === 'private') return 'business_jet'
    if (cat === 'military') return 'military'
  }

  const blob = `${input.manufacturer ?? ''} ${input.model ?? ''} ${input.aircraftType ?? ''}`.toLowerCase()
  if (/heli|rotor|aw139/.test(blob)) return 'helicopter'
  if (/cargo|freighter|il-76/.test(blob)) return 'cargo'
  if (/fighter|military|bomber/.test(blob)) return 'military'
  if (/business|gulfstream|citation|learjet|falcon|global/.test(blob)) {
    return 'business_jet'
  }
  if (/turboprop|dash.?8|atr|q400/.test(blob)) return 'turboprop'
  if (/a380|a350|a330|a340|747|777|787|wide.?body|jumbo/.test(blob)) {
    return 'large_passenger'
  }
  if (/a320|a321|a319|737|narrow/.test(blob)) return 'commercial_airliner'

  return 'unknown'
}

export function resolveAircraftIconId(input: AircraftIconInput): string {
  const exact = firstAvailable([
    ...candidateCodes(input.aircraft_icao),
    ...candidateCodes(input.aircraftType),
    ...candidateCodes(input.model),
  ])
  if (exact) return exact

  const category = resolveAircraftIconCategory(input)
  if (AVAILABLE.has(category)) return category
  if (AVAILABLE.has('unknown')) return 'unknown'
  if (AVAILABLE.has('Unidentified')) return 'Unidentified'
  return 'commercial_airliner'
}

export function getAircraftIconMapping(): Record<string, AircraftAtlasFrame> {
  return iconMapping as Record<string, AircraftAtlasFrame>
}

export const AIRCRAFT_ATLAS_URL = '/aircraft/aircraft-atlas.png'
