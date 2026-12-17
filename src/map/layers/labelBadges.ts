import type { Map as MapLibreMap } from 'maplibre-gl'
import type { ThemeId } from '../core/mapTypes'
import { registerSvgIcon } from '../core/svgToMapImage'
import { SHIP_CATEGORY_PALETTE, type ShipVisualCategory } from './ship/shipIcons'

export type LabelBadgeVariant =
  | 'aircraft'
  | 'airport'
  | 'tower-active'
  | 'tower-standby'
  | `ship-${ShipVisualCategory}`

export interface LabelThemePalette {
  bg: string
  bgOpacity: number
  border: string
  shadow: string
  highlight: string
  primaryText: string
  secondaryText: string
  glowOpacity: number
}

const THEME_PALETTES: Record<ThemeId, LabelThemePalette> = {
  osm: {
    bg: '#FFFFFF',
    bgOpacity: 0.95,
    border: 'rgba(15, 23, 42, 0.16)',
    shadow: 'rgba(15, 23, 42, 0.18)',
    highlight: 'rgba(255, 255, 255, 0.85)',
    primaryText: '#0F172A',
    secondaryText: '#475569',
    glowOpacity: 0.14,
  },
  dark: {
    bg: '#0F172A',
    bgOpacity: 0.92,
    border: 'rgba(148, 163, 184, 0.30)',
    shadow: 'rgba(0, 0, 0, 0.48)',
    highlight: 'rgba(255, 255, 255, 0.10)',
    primaryText: '#F8FAFC',
    secondaryText: '#94A3B8',
    glowOpacity: 0.26,
  },
  blueprint: {
    bg: '#051930',
    bgOpacity: 0.93,
    border: 'rgba(0, 242, 254, 0.42)',
    shadow: 'rgba(0, 0, 0, 0.56)',
    highlight: 'rgba(0, 242, 254, 0.16)',
    primaryText: '#E0F7FF',
    secondaryText: '#7DD3FC',
    glowOpacity: 0.3,
  },
}

const VARIANT_ACCENTS: Record<LabelBadgeVariant, string> = {
  aircraft: '#F59E0B',
  airport: '#3B82F6',
  'tower-active': '#8B5CF6',
  'tower-standby': '#64748B',
  'ship-tanker': SHIP_CATEGORY_PALETTE.tanker.accent,
  'ship-cargo': SHIP_CATEGORY_PALETTE.cargo.accent,
  'ship-fishing': SHIP_CATEGORY_PALETTE.fishing.accent,
  'ship-special': SHIP_CATEGORY_PALETTE.special.accent,
  'ship-passenger': SHIP_CATEGORY_PALETTE.passenger.accent,
  'ship-pleasure': SHIP_CATEGORY_PALETTE.pleasure.accent,
  'ship-other': SHIP_CATEGORY_PALETTE.other.accent,
}

const ALL_VARIANTS = Object.keys(VARIANT_ACCENTS) as LabelBadgeVariant[]

const BADGE_W = 128
const BADGE_H = 44

export function getLabelThemePalette(theme: ThemeId): LabelThemePalette {
  return THEME_PALETTES[theme] ?? THEME_PALETTES.osm
}

export function getLabelBadgeIconId(
  theme: ThemeId,
  variant: LabelBadgeVariant
): string {
  return `ase-tag-${theme}-${variant}`
}

function buildLabelBadgeSvg(
  palette: LabelThemePalette,
  accent: string
): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${BADGE_W}" height="${BADGE_H}" viewBox="0 0 ${BADGE_W} ${BADGE_H}">
  <rect x="4" y="5.5" width="120" height="35" rx="11" ry="11" fill="${palette.shadow}"/>
  <rect x="4" y="3" width="120" height="35" rx="11" ry="11"
        fill="${palette.bg}" fill-opacity="${palette.bgOpacity}"
        stroke="${palette.border}" stroke-width="1.8"/>
  <rect x="26" y="4.2" width="84" height="1.2" rx="0.6" fill="${palette.highlight}"/>
  <rect x="9.5" y="8" width="9.5" height="25" rx="4.75" ry="4.75"
        fill="${accent}" fill-opacity="${palette.glowOpacity}"/>
  <rect x="11.5" y="10" width="5.5" height="21" rx="2.75" ry="2.75" fill="${accent}"/>
</svg>`
}

export async function ensureLabelBadges(
  map: MapLibreMap,
  theme: ThemeId
): Promise<void> {
  const palette = getLabelThemePalette(theme)
  await Promise.all(
    ALL_VARIANTS.map((variant) =>
      registerSvgIcon(
        map,
        getLabelBadgeIconId(theme, variant),
        buildLabelBadgeSvg(palette, VARIANT_ACCENTS[variant]),
        {
          width: BADGE_W,
          height: BADGE_H,
          pixelRatio: 2,
          stretchX: [[28, 108]],
          stretchY: [[15, 25]],
          content: [26, 9, 112, 32],
        }
      )
    )
  )
}
