export interface MarkerSvgConfig {
  size?: number
  opacity?: number
  markerColor?: string
  iconColor?: string
  iconType?: 'star' | 'circle' | 'square' | 'none' | string
}

/**
 * Generate an SVG string for a custom map pin marker.
 */
export function generateMarkerSvg(config: MarkerSvgConfig): string {
  const size = config.size || 40
  const opacity = (config.opacity ?? 100) / 100
  const markerColor = config.markerColor || '#ff3b30'
  const iconColor = config.iconColor || '#ffffff'
  let iconSvg = ''

  if (config.iconType === 'star') {
    iconSvg = `<polygon points="50,15 61,35 82,35 65,48 72,68 50,55 28,68 35,48 18,35 39,35" fill="${iconColor}" />`
  } else if (config.iconType === 'circle') {
    iconSvg = `<circle cx="50" cy="40" r="16" fill="${iconColor}" />`
  } else if (config.iconType === 'square') {
    iconSvg = `<rect x="34" y="24" width="32" height="32" rx="4" fill="${iconColor}" />`
  }

  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="50" cy="94" rx="20" ry="5" fill="rgba(0,0,0,0.28)" />
    <path d="M50 6 C28 6 11 23 11 45 C11 74 50 93 50 93 C50 93 89 74 89 45 C89 23 72 6 50 6 Z"
          fill="${markerColor}" opacity="${opacity}" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>
    ${iconSvg}
  </svg>`
}
