import type { Map as MapLibreMap } from 'maplibre-gl'
import { computeMapScaleBar } from '../navigation/MapScaleBar'
import {
  formatCoordinateForDisplay,
  type CoordinateFormat,
} from '../../utils/coordinateFormats'

export type PaperSize = 'A4' | 'A3' | 'Letter'
export type PageOrientation = 'landscape' | 'portrait'

export interface ReportLegendItem {
  label: string
  color: string
  count?: number
  subItems?: Array<{ color: string; label: string }>
}

export interface MapReportOptions {
  map: MapLibreMap
  title: string
  subtitle: string
  paperSize: PaperSize
  orientation: PageOrientation
  includeLegend: boolean
  includeCompass: boolean
  includeScaleBar: boolean
  includeMetadata: boolean
  legendItems: ReportLegendItem[]
  coordinateFormat: CoordinateFormat
  themeName: string
  projectionLabel: string
  isRtl: boolean
  labels: {
    legendTitle: string
    north: string
    east: string
    south: string
    west: string
    centerLabel: string
    zoomLabel: string
    projectionLabel: string
    themeLabel: string
    generatedAt: string
    scaleUnitMap: Record<'m' | 'km' | 'ft' | 'mi' | 'nm', string>
    itemsCount: (count: number) => string
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function captureMapCanvasDataUrl(map: MapLibreMap): string {
  try {
    map.triggerRepaint()
  } catch {
    // Ignore repaint error
  }
  return map.getCanvas().toDataURL('image/png')
}

function buildCompassSvg(
  bearingDeg: number,
  labels: { north: string; east: string; south: string; west: string }
): string {
  const rot = -bearingDeg
  return `
    <svg viewBox="0 0 100 100" width="76" height="76" xmlns="http://www.w3.org/2000/svg">
      <circle cx="50" cy="50" r="46" fill="rgba(255,255,255,0.94)" stroke="#0f172a" stroke-width="2" />
      <circle cx="50" cy="50" r="39" fill="none" stroke="#94a3b8" stroke-width="1" stroke-dasharray="2 3" />
      <g transform="rotate(${rot.toFixed(1)} 50 50)">
        <polygon points="50,12 57,50 50,44 43,50" fill="#dc2626" />
        <polygon points="50,88 57,50 50,56 43,50" fill="#334155" />
        <polygon points="12,50 50,44 44,50 50,56" fill="#64748b" />
        <polygon points="88,50 50,44 56,50 50,56" fill="#64748b" />
        <circle cx="50" cy="50" r="4" fill="#ffffff" stroke="#0f172a" stroke-width="1.5" />
        <text x="50" y="9.5" text-anchor="middle" font-size="10" font-weight="800" fill="#dc2626" font-family="sans-serif">${escapeHtml(labels.north)}</text>
        <text x="50" y="97" text-anchor="middle" font-size="8.5" font-weight="700" fill="#334155" font-family="sans-serif">${escapeHtml(labels.south)}</text>
        <text x="94" y="53" text-anchor="middle" font-size="8.5" font-weight="700" fill="#334155" font-family="sans-serif">${escapeHtml(labels.east)}</text>
        <text x="6" y="53" text-anchor="middle" font-size="8.5" font-weight="700" fill="#334155" font-family="sans-serif">${escapeHtml(labels.west)}</text>
      </g>
    </svg>
  `
}

export function printMapReportToPdf(options: MapReportOptions): boolean {
  const {
    map,
    title,
    subtitle,
    paperSize,
    orientation,
    includeLegend,
    includeCompass,
    includeScaleBar,
    includeMetadata,
    legendItems,
    coordinateFormat,
    themeName,
    projectionLabel,
    isRtl,
    labels,
  } = options

  const mapDataUrl = captureMapCanvasDataUrl(map)
  const center = map.getCenter()
  const zoom = map.getZoom()
  const bearing = map.getBearing()
  const formattedCenter = formatCoordinateForDisplay(
    center.lat,
    center.lng,
    coordinateFormat
  )
  const scale = computeMapScaleBar(map, 'metric', 130)
  const generatedStr = new Date().toLocaleString(isRtl ? 'fa-IR' : 'en-US')

  const legendHtml =
    includeLegend && legendItems.length > 0
      ? `
        <aside class="report-legend">
          <div class="legend-heading">${escapeHtml(labels.legendTitle)}</div>
          <div class="legend-list">
            ${legendItems
              .map(
                (item) => `
                <div class="legend-entry">
                  <div class="legend-row">
                    <span class="legend-swatch" style="background:${escapeHtml(item.color)}"></span>
                    <span class="legend-label">${escapeHtml(item.label)}</span>
                    ${
                      item.count !== undefined
                        ? `<span class="legend-count">${escapeHtml(labels.itemsCount(item.count))}</span>`
                        : ''
                    }
                  </div>
                  ${
                    item.subItems && item.subItems.length > 0
                      ? `<div class="legend-sub-items">
                          ${item.subItems
                            .map(
                              (sub) => `
                              <span class="legend-sub-chip">
                                <span class="legend-sub-dot" style="background:${escapeHtml(sub.color)}"></span>
                                ${escapeHtml(sub.label)}
                              </span>
                            `
                            )
                            .join('')}
                        </div>`
                      : ''
                  }
                </div>
              `
              )
              .join('')}
          </div>
        </aside>
      `
      : ''

  const compassHtml = includeCompass
    ? `<div class="map-compass">${buildCompassSvg(bearing, labels)}</div>`
    : ''

  const scaleHtml =
    includeScaleBar && scale
      ? `
        <div class="map-scale-bar">
          <div class="scale-text">${scale.value.toLocaleString()} ${escapeHtml(labels.scaleUnitMap[scale.unitKey])}</div>
          <div class="scale-line" style="width:${scale.widthPx}px"></div>
        </div>
      `
      : ''

  const metadataHtml = includeMetadata
    ? `
      <footer class="report-meta">
        <div><strong>${escapeHtml(labels.centerLabel)}:</strong> <span class="mono">${escapeHtml(formattedCenter.copyText)}</span> (${escapeHtml(coordinateFormat)})</div>
        <div><strong>${escapeHtml(labels.zoomLabel)}:</strong> <span class="mono">${zoom.toFixed(2)}</span></div>
        <div><strong>${escapeHtml(labels.themeLabel)}:</strong> ${escapeHtml(themeName)}</div>
        <div><strong>${escapeHtml(labels.projectionLabel)}:</strong> ${escapeHtml(projectionLabel)}</div>
        <div><strong>${escapeHtml(labels.generatedAt)}:</strong> ${escapeHtml(generatedStr)}</div>
      </footer>
    `
    : ''

  const html = `<!doctype html>
<html lang="${isRtl ? 'fa' : 'en'}" dir="${isRtl ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page {
      size: ${paperSize} ${orientation};
      margin: 10mm;
    }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      margin: 0;
      padding: 0;
      font-family: 'Vazirmatn', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
    }
    .report-page {
      display: flex;
      flex-direction: column;
      gap: 10px;
      width: 100%;
      height: 100vh;
    }
    .report-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 6px;
      gap: 12px;
    }
    .report-title {
      margin: 0;
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
    }
    .report-subtitle {
      margin: 3px 0 0;
      font-size: 11px;
      color: #475569;
    }
    .report-body {
      display: flex;
      flex: 1;
      min-height: 0;
      gap: 12px;
      align-items: stretch;
    }
    .map-frame {
      position: relative;
      flex: 1;
      min-width: 0;
      border: 1.5px solid #1e293b;
      border-radius: 6px;
      overflow: hidden;
      background: #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .map-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .map-compass {
      position: absolute;
      top: 12px;
      ${isRtl ? 'left: 12px;' : 'right: 12px;'}
      filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.28));
    }
    .map-scale-bar {
      position: absolute;
      bottom: 12px;
      ${isRtl ? 'right: 12px;' : 'left: 12px;'}
      background: rgba(255, 255, 255, 0.92);
      border: 1px solid #1e293b;
      border-radius: 4px;
      padding: 4px 8px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
    }
    .scale-text {
      font-size: 10px;
      font-weight: 700;
      color: #0f172a;
      direction: ltr;
    }
    .scale-line {
      height: 5px;
      border: 1.5px solid #0f172a;
      border-top: none;
      background: repeating-linear-gradient(to right, #0f172a 0 50%, #ffffff 50% 100%);
    }
    .report-legend {
      width: 195px;
      flex-shrink: 0;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 10px;
      background: #f8fafc;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .legend-heading {
      font-size: 12px;
      font-weight: 800;
      color: #0f172a;
      padding-bottom: 5px;
      border-bottom: 1px solid #cbd5e1;
    }
    .legend-list {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .legend-entry {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .legend-row {
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 11px;
    }
    .legend-swatch {
      width: 11px;
      height: 11px;
      border-radius: 3px;
      flex-shrink: 0;
      border: 1px solid rgba(0, 0, 0, 0.25);
    }
    .legend-label {
      font-weight: 600;
      flex: 1;
    }
    .legend-count {
      font-size: 10px;
      color: #475569;
    }
    .legend-sub-items {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      padding-inline-start: 18px;
    }
    .legend-sub-chip {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      font-size: 9px;
      color: #334155;
    }
    .legend-sub-dot {
      width: 7px;
      height: 7px;
      border-radius: 2px;
      display: inline-block;
    }
    .report-meta {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px 16px;
      padding-top: 6px;
      border-top: 1px solid #cbd5e1;
      font-size: 10px;
      color: #334155;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      direction: ltr;
      display: inline-block;
    }
  </style>
</head>
<body>
  <div class="report-page">
    <header class="report-header">
      <div>
        <h1 class="report-title">${escapeHtml(title)}</h1>
        ${subtitle ? `<p class="report-subtitle">${escapeHtml(subtitle)}</p>` : ''}
      </div>
    </header>
    <main class="report-body">
      <div class="map-frame">
        <img src="${mapDataUrl}" alt="${escapeHtml(title)}" />
        ${compassHtml}
        ${scaleHtml}
      </div>
      ${legendHtml}
    </main>
    ${metadataHtml}
  </div>
</body>
</html>`

  const iframe = document.createElement('iframe')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  document.body.appendChild(iframe)

  const doc = iframe.contentWindow?.document
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe)
    return false
  }

  doc.open()
  doc.write(html)
  doc.close()

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus()
      iframe.contentWindow?.print()
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe)
        }
      }, 1500)
    }
  }

  // Wait briefly for the embedded map image to decode in the iframe
  const img = doc.querySelector('img')
  if (img && !img.complete) {
    img.onload = triggerPrint
    img.onerror = triggerPrint
  } else {
    window.setTimeout(triggerPrint, 120)
  }
  return true
}

export async function downloadMapReportPng(
  options: MapReportOptions
): Promise<boolean> {
  const {
    map,
    title,
    subtitle,
    orientation,
    includeLegend,
    includeCompass,
    includeScaleBar,
    includeMetadata,
    legendItems,
    coordinateFormat,
    themeName,
    projectionLabel,
    isRtl,
    labels,
  } = options

  const mapDataUrl = captureMapCanvasDataUrl(map)
  const mapImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = mapDataUrl
  })

  const width = orientation === 'landscape' ? 1600 : 1130
  const height = orientation === 'landscape' ? 1130 : 1600
  const pad = 40
  const headerH = subtitle ? 86 : 62
  const footerH = includeMetadata ? 54 : 16
  const legendW = includeLegend && legendItems.length > 0 ? 270 : 0
  const gap = legendW > 0 ? 20 : 0

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return false

  const fontBase = "'Vazirmatn', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif"

  // White background
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)

  // Header
  ctx.direction = isRtl ? 'rtl' : 'ltr'
  ctx.textAlign = isRtl ? 'right' : 'left'
  const headerTextX = isRtl ? width - pad : pad
  ctx.fillStyle = '#0f172a'
  ctx.font = `800 28px ${fontBase}`
  ctx.fillText(title, headerTextX, pad + 26)
  if (subtitle) {
    ctx.fillStyle = '#475569'
    ctx.font = `400 15px ${fontBase}`
    ctx.fillText(subtitle, headerTextX, pad + 52)
  }
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(pad, pad + headerH - 12)
  ctx.lineTo(width - pad, pad + headerH - 12)
  ctx.stroke()

  // Body layout
  const bodyTop = pad + headerH
  const bodyH = height - bodyTop - pad - footerH
  const mapW = width - pad * 2 - legendW - gap
  const mapX = isRtl && legendW > 0 ? pad + legendW + gap : pad
  const legendX = isRtl ? pad : pad + mapW + gap

  // Draw map image (cover)
  ctx.save()
  ctx.beginPath()
  ctx.rect(mapX, bodyTop, mapW, bodyH)
  ctx.clip()
  const scaleCover = Math.max(mapW / mapImg.width, bodyH / mapImg.height)
  const drawW = mapImg.width * scaleCover
  const drawH = mapImg.height * scaleCover
  ctx.drawImage(
    mapImg,
    mapX + (mapW - drawW) / 2,
    bodyTop + (bodyH - drawH) / 2,
    drawW,
    drawH
  )
  ctx.restore()

  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 2
  ctx.strokeRect(mapX, bodyTop, mapW, bodyH)

  // Compass Rose on map
  if (includeCompass) {
    const compassR = 42
    const cx = isRtl ? mapX + compassR + 20 : mapX + mapW - compassR - 20
    const cy = bodyTop + compassR + 20
    const bearingRad = (-map.getBearing() * Math.PI) / 180

    ctx.save()
    ctx.translate(cx, cy)
    ctx.fillStyle = 'rgba(255,255,255,0.93)'
    ctx.beginPath()
    ctx.arc(0, 0, compassR, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.rotate(bearingRad)
    // North needle
    ctx.fillStyle = '#dc2626'
    ctx.beginPath()
    ctx.moveTo(0, -compassR + 12)
    ctx.lineTo(7, 0)
    ctx.lineTo(0, -6)
    ctx.lineTo(-7, 0)
    ctx.closePath()
    ctx.fill()
    // South needle
    ctx.fillStyle = '#334155'
    ctx.beginPath()
    ctx.moveTo(0, compassR - 12)
    ctx.lineTo(7, 0)
    ctx.lineTo(0, 6)
    ctx.lineTo(-7, 0)
    ctx.closePath()
    ctx.fill()

    ctx.direction = 'ltr'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#dc2626'
    ctx.font = `800 12px ${fontBase}`
    ctx.fillText(labels.north, 0, -compassR + 10)
    ctx.restore()
  }

  // Scale bar on map
  if (includeScaleBar) {
    const scale = computeMapScaleBar(map, 'metric', 150)
    if (scale) {
      const boxW = Math.max(96, scale.widthPx + 24)
      const boxH = 38
      const sx = isRtl ? mapX + mapW - boxW - 16 : mapX + 16
      const sy = bodyTop + bodyH - boxH - 16

      ctx.save()
      ctx.fillStyle = 'rgba(255,255,255,0.92)'
      ctx.fillRect(sx, sy, boxW, boxH)
      ctx.strokeStyle = '#1e293b'
      ctx.lineWidth = 1.5
      ctx.strokeRect(sx, sy, boxW, boxH)

      ctx.direction = 'ltr'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#0f172a'
      ctx.font = `700 12px ${fontBase}`
      ctx.fillText(
        `${scale.value.toLocaleString()} ${labels.scaleUnitMap[scale.unitKey]}`,
        sx + boxW / 2,
        sy + 17
      )

      const barX = sx + (boxW - scale.widthPx) / 2
      const barY = sy + 24
      ctx.fillStyle = '#0f172a'
      ctx.fillRect(barX, barY, scale.widthPx / 2, 6)
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(barX + scale.widthPx / 2, barY, scale.widthPx / 2, 6)
      ctx.strokeStyle = '#0f172a'
      ctx.lineWidth = 1.5
      ctx.strokeRect(barX, barY, scale.widthPx, 6)
      ctx.restore()
    }
  }

  // Legend panel
  if (legendW > 0) {
    ctx.save()
    ctx.fillStyle = '#f8fafc'
    ctx.fillRect(legendX, bodyTop, legendW, bodyH)
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 1.5
    ctx.strokeRect(legendX, bodyTop, legendW, bodyH)

    ctx.direction = isRtl ? 'rtl' : 'ltr'
    ctx.textAlign = isRtl ? 'right' : 'left'
    const textStart = isRtl ? legendX + legendW - 16 : legendX + 16
    ctx.fillStyle = '#0f172a'
    ctx.font = `800 16px ${fontBase}`
    ctx.fillText(labels.legendTitle, textStart, bodyTop + 28)

    ctx.strokeStyle = '#cbd5e1'
    ctx.beginPath()
    ctx.moveTo(legendX + 14, bodyTop + 40)
    ctx.lineTo(legendX + legendW - 14, bodyTop + 40)
    ctx.stroke()

    let curY = bodyTop + 66
    for (const item of legendItems) {
      if (curY > bodyTop + bodyH - 20) break
      const swatchX = isRtl ? legendX + legendW - 28 : legendX + 16
      ctx.fillStyle = item.color
      ctx.fillRect(swatchX, curY - 11, 13, 13)
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'
      ctx.lineWidth = 1
      ctx.strokeRect(swatchX, curY - 11, 13, 13)

      ctx.fillStyle = '#0f172a'
      ctx.font = `600 13px ${fontBase}`
      const labelX = isRtl ? legendX + legendW - 36 : legendX + 36
      const countSuffix =
        item.count !== undefined ? ` (${item.count.toLocaleString()})` : ''
      ctx.fillText(`${item.label}${countSuffix}`, labelX, curY)
      curY += 28
    }
    ctx.restore()
  }

  // Footer metadata
  if (includeMetadata) {
    const center = map.getCenter()
    const formattedCenter = formatCoordinateForDisplay(
      center.lat,
      center.lng,
      coordinateFormat
    )
    const metaY = height - pad - 12
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(pad, metaY - 22)
    ctx.lineTo(width - pad, metaY - 22)
    ctx.stroke()

    ctx.direction = isRtl ? 'rtl' : 'ltr'
    ctx.textAlign = isRtl ? 'right' : 'left'
    ctx.fillStyle = '#334155'
    ctx.font = `500 13px ${fontBase}`
    const metaLine = `${labels.centerLabel}: ${formattedCenter.copyText} (${coordinateFormat})  |  ${labels.zoomLabel}: ${map.getZoom().toFixed(2)}  |  ${labels.themeLabel}: ${themeName}  |  ${labels.projectionLabel}: ${projectionLabel}  |  ${new Date().toLocaleString(isRtl ? 'fa-IR' : 'en-US')}`
    ctx.fillText(metaLine, isRtl ? width - pad : pad, metaY)
  }

  const dataUrl = canvas.toDataURL('image/png')
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = `map-report-${Date.now()}.png`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  return true
}
