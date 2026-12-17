import type { Map as MapLibreMap, StyleImageMetadata } from 'maplibre-gl'

export interface RasterMapImage {
  width: number
  height: number
  data: Uint8Array
}

export interface RegisterSvgIconOptions {
  width?: number
  height?: number
  pixelRatio?: number
  stretchX?: Array<[number, number]>
  stretchY?: Array<[number, number]>
  content?: [number, number, number, number]
}

function svgToRasterImage(
  svg: string,
  width = 128,
  height = width
): Promise<RasterMapImage> {
  return new Promise((resolve, reject) => {
    const img = new Image(width, height)
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) {
          reject(new Error('Could not acquire 2D canvas context'))
          return
        }
        ctx.clearRect(0, 0, width, height)
        ctx.drawImage(img, 0, 0, width, height)
        const imageData = ctx.getImageData(0, 0, width, height)
        resolve({
          width,
          height,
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
  sizeOrOptions: number | RegisterSvgIconOptions = 128
): Promise<void> {
  if (!map || map.hasImage(iconId)) return
  const opts: RegisterSvgIconOptions =
    typeof sizeOrOptions === 'number'
      ? { width: sizeOrOptions, height: sizeOrOptions }
      : sizeOrOptions
  const width = opts.width ?? 128
  const height = opts.height ?? width

  try {
    const raster = await svgToRasterImage(svg, width, height)
    if (!map.hasImage(iconId)) {
      const metadata: Partial<StyleImageMetadata> = {
        pixelRatio: opts.pixelRatio ?? 2,
      }
      if (opts.stretchX) metadata.stretchX = opts.stretchX
      if (opts.stretchY) metadata.stretchY = opts.stretchY
      if (opts.content) metadata.content = opts.content
      map.addImage(iconId, raster, metadata)
    }
  } catch (err) {
    console.warn(`Failed to register SVG icon "${iconId}":`, err)
  }
}
