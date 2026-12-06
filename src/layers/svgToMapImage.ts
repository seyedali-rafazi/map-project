import type { Map as MapLibreMap } from 'maplibre-gl'

export interface RasterMapImage {
  width: number
  height: number
  data: Uint8Array
}

function svgToRasterImage(svg: string, size = 128): Promise<RasterMapImage> {
  return new Promise((resolve, reject) => {
    const img = new Image(size, size)
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) {
          reject(new Error('Could not acquire 2D canvas context'))
          return
        }
        ctx.clearRect(0, 0, size, size)
        ctx.drawImage(img, 0, 0, size, size)
        const imageData = ctx.getImageData(0, 0, size, size)
        resolve({
          width: size,
          height: size,
          data: new Uint8Array(imageData.data.buffer),
        })
      } catch (err) {
        reject(err)
      }
    }
    img.onerror = reject
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`
  })
}

export async function registerSvgIcon(
  map: MapLibreMap,
  iconId: string,
  svg: string,
  size = 128
): Promise<void> {
  if (!map || map.hasImage(iconId)) return
  try {
    const raster = await svgToRasterImage(svg, size)
    if (!map.hasImage(iconId)) {
      map.addImage(iconId, raster, { pixelRatio: 2 })
    }
  } catch (err) {
    console.warn(`Failed to register SVG icon "${iconId}":`, err)
  }
}
