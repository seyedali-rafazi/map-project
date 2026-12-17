export interface CanvasCropRect {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Trigger browser download of a GeoJSON object as a .geojson file.
 */
export function downloadGeoJSON(
  data: unknown,
  filename = 'map-features.geojson'
): void {
  const jsonStr = JSON.stringify(data, null, 2)
  const blob = new Blob([jsonStr], { type: 'application/geo+json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download =
    filename.endsWith('.geojson') || filename.endsWith('.json')
      ? filename
      : `${filename}.geojson`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Copy string representation to clipboard with fallback for non-HTTPS contexts.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const success = document.execCommand('copy')
    document.body.removeChild(textarea)
    return success
  }
}

/**
 * Export a cropped canvas region as a downloadable PNG image.
 */
export function downloadCanvasArea(
  canvas: HTMLCanvasElement,
  rect: CanvasCropRect,
  filename = 'map-capture.png'
): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      const outputCanvas = document.createElement('canvas')
      outputCanvas.width = rect.width
      outputCanvas.height = rect.height
      const ctx = outputCanvas.getContext('2d')
      if (!ctx) throw new Error('Could not acquire 2D context')

      ctx.drawImage(
        canvas,
        rect.x,
        rect.y,
        rect.width,
        rect.height,
        0,
        0,
        rect.width,
        rect.height
      )

      const dataUrl = outputCanvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = filename.endsWith('.png') ? filename : `${filename}.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      resolve(dataUrl)
    } catch (err) {
      reject(err)
    }
  })
}
