import type { Map as MapLibreMap } from 'maplibre-gl'
import { registerSvgIcon } from '../svgToMapImage'

/**
 * Maritime Vessel SVG icon styled to match asemanha-main's crisp white-rimmed gradient aesthetic.
 * Points North (0 deg) so MapLibre icon-rotate aligns with vessel course/heading.
 */
const SHIP_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <defs>
    <linearGradient id="shp-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#34D399"/>
      <stop offset="100%" stop-color="#059669"/>
    </linearGradient>
  </defs>
  <path d="M64 12 L88 44 L84 108 L64 116 L44 108 L40 44 Z"
        fill="rgba(15,23,42,0.3)" transform="translate(0, 3)"/>
  <path d="M64 10 L88 42 L84 106 L64 114 L44 106 L40 42 Z"
        fill="url(#shp-bg)" stroke="#FFFFFF" stroke-width="5.5" stroke-linejoin="round"/>
  <rect x="51" y="68" width="26" height="22" rx="4" fill="#ECFDF5" stroke="#065F46" stroke-width="2.5"/>
  <line x1="64" y1="26" x2="64" y2="62" stroke="rgba(255,255,255,0.6)" stroke-width="3" stroke-linecap="round"/>
  <circle cx="64" cy="40" r="4" fill="#FFFFFF"/>
</svg>`

export const SHIP_ICON_ID = 'ase-ship-vessel'

export async function ensureShipIcon(map: MapLibreMap): Promise<void> {
  await registerSvgIcon(map, SHIP_ICON_ID, SHIP_SVG, 128)
}
