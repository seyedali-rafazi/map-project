import type { Map as MapLibreMap } from 'maplibre-gl'
import {
  AIRCRAFT_ATLAS_URL,
  getAircraftIconMapping,
} from '../../../shared/lib/resolveAircraftIcon'

let atlasImagePromise: Promise<HTMLImageElement> | null = null

function loadAtlasImage(): Promise<HTMLImageElement> {
  if (!atlasImagePromise) {
    atlasImagePromise = new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = (err) => {
        atlasImagePromise = null
        reject(err)
      }
      img.src = AIRCRAFT_ATLAS_URL
    })
  }
  return atlasImagePromise
}

export async function ensureAircraftAtlasSprites(
  map: MapLibreMap,
  iconIds: string[]
): Promise<void> {
  if (!map || iconIds.length === 0) return

  const mapping = getAircraftIconMapping()
  const missingIds = iconIds.filter((id) => !map.hasImage(`ac-${id}`))
  if (missingIds.length === 0) return

  try {
    const atlasImg = await loadAtlasImage()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return

    for (const iconId of missingIds) {
      if (map.hasImage(`ac-${iconId}`)) continue
      const frame = mapping[iconId] ?? mapping.unknown ?? mapping.Unidentified
      if (!frame) continue

      canvas.width = frame.width
      canvas.height = frame.height
      ctx.clearRect(0, 0, frame.width, frame.height)
      ctx.drawImage(
        atlasImg,
        frame.x,
        frame.y,
        frame.width,
        frame.height,
        0,
        0,
        frame.width,
        frame.height
      )

      const imageData = ctx.getImageData(0, 0, frame.width, frame.height)
      if (!map.hasImage(`ac-${iconId}`)) {
        map.addImage(
          `ac-${iconId}`,
          {
            width: frame.width,
            height: frame.height,
            data: new Uint8Array(imageData.data.buffer),
          },
          { pixelRatio: 2 }
        )
      }
    }
  } catch (err) {
    console.warn('Failed to load aircraft atlas sprites:', err)
  }
}
