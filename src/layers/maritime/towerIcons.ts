import type { Map as MapLibreMap } from 'maplibre-gl'
import { registerSvgIcon } from '../svgToMapImage'

/**
 * Minimal, clean Maritime Watchtower badge matching asemanha-main's icon aesthetic:
 * Crisp white-rimmed circular badge with a simple white watchtower silhouette.
 */
const TOWER_ACTIVE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="twr-bg-a" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#8B5CF6"/>
      <stop offset="100%" stop-color="#6D28D9"/>
    </linearGradient>
  </defs>
  <circle cx="64" cy="66" r="46" fill="rgba(15,23,42,0.24)"/>
  <circle cx="64" cy="64" r="45.5" fill="#FFFFFF"/>
  <circle cx="64" cy="64" r="40" fill="url(#twr-bg-a)"/>
  <!-- Minimal watchtower silhouette -->
  <circle cx="64" cy="36" r="3.5" fill="#FDE047"/>
  <polygon points="49,44 79,44 75,56 53,56" fill="#FFFFFF"/>
  <rect x="51" y="56" width="26" height="4.5" rx="2.25" fill="rgba(255,255,255,0.85)"/>
  <polygon points="56,61 72,61 76,88 52,88" fill="#FFFFFF"/>
  <rect x="47" y="87" width="34" height="5" rx="2.5" fill="#FFFFFF"/>
</svg>`

const TOWER_STANDBY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="twr-bg-s" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#64748B"/>
      <stop offset="100%" stop-color="#475569"/>
    </linearGradient>
  </defs>
  <circle cx="64" cy="66" r="46" fill="rgba(15,23,42,0.22)"/>
  <circle cx="64" cy="64" r="45.5" fill="#E2E8F0"/>
  <circle cx="64" cy="64" r="40" fill="url(#twr-bg-s)"/>
  <circle cx="64" cy="36" r="3.2" fill="#CBD5E1"/>
  <polygon points="49,44 79,44 75,56 53,56" fill="rgba(255,255,255,0.9)"/>
  <rect x="51" y="56" width="26" height="4.5" rx="2.25" fill="rgba(255,255,255,0.75)"/>
  <polygon points="56,61 72,61 76,88 52,88" fill="rgba(255,255,255,0.9)"/>
  <rect x="47" y="87" width="34" height="5" rx="2.5" fill="rgba(255,255,255,0.9)"/>
</svg>`

export const TOWER_ACTIVE_ICON_ID = 'ase-tower-active'
export const TOWER_STANDBY_ICON_ID = 'ase-tower-standby'

export async function ensureTowerIcons(map: MapLibreMap): Promise<void> {
  await Promise.all([
    registerSvgIcon(map, TOWER_ACTIVE_ICON_ID, TOWER_ACTIVE_SVG, 128),
    registerSvgIcon(map, TOWER_STANDBY_ICON_ID, TOWER_STANDBY_SVG, 128),
  ])
}
