import type { Map as MapLibreMap } from 'maplibre-gl'
import { registerSvgIcon } from '../../core/svgToMapImage'

export const WIND_ARROW_LIGHT = 'map-wind-arrow-light'
export const WIND_ARROW_MOD = 'map-wind-arrow-mod'
export const WIND_ARROW_STRONG = 'map-wind-arrow-strong'
export const WIND_ARROW_JET = 'map-wind-arrow-jet'

function buildWindArrowSvg(fill: string, stroke: string): string {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
      <path
        d="M32 6 L45 25 L36.5 23 L36.5 56 L27.5 56 L27.5 23 L19 25 Z"
        fill="${fill}"
        stroke="${stroke}"
        stroke-width="3"
        stroke-linejoin="round"
      />
    </svg>
  `
}

export async function ensureWindArrowSprites(map: MapLibreMap): Promise<void> {
  await Promise.all([
    registerSvgIcon(map, WIND_ARROW_LIGHT, buildWindArrowSvg('#e0f2fe', '#0c4a6e'), 64),
    registerSvgIcon(map, WIND_ARROW_MOD, buildWindArrowSvg('#fef08a', '#713f12'), 64),
    registerSvgIcon(map, WIND_ARROW_STRONG, buildWindArrowSvg('#fed7aa', '#7c2d12'), 64),
    registerSvgIcon(map, WIND_ARROW_JET, buildWindArrowSvg('#f5d0fe', '#581c87'), 64),
  ])
}
