import type { IconLayerProps } from '@deck.gl/layers'
import { AIRPORT_ICON_ID, AIRPORT_PIN_SVG } from './airport/airportIcons'
import {
  TOWER_ACTIVE_ICON_ID,
  TOWER_ACTIVE_SVG,
  TOWER_STANDBY_ICON_ID,
  TOWER_STANDBY_SVG,
} from './maritime/towerIcons'
import {
  ALL_SHIP_CATEGORIES,
  SHIP_CATEGORY_PALETTE,
  buildMovingShipSvg,
  buildStationaryShipSvg,
  getShipIconId,
} from './ship/shipIcons'

export type DeckIconMapping = Exclude<IconLayerProps['iconMapping'], string | undefined>

export interface EntitySpriteAtlas {
  url: string
  mapping: DeckIconMapping
}

interface SpriteEntry {
  id: string
  svg: string
  anchorX: number
  anchorY: number
}

const CELL_SIZE = 128
const CELL_PADDING = 4
const CELL_STRIDE = CELL_SIZE + CELL_PADDING * 2
const COLUMNS = 5

function buildSpriteEntries(): SpriteEntry[] {
  const entries: SpriteEntry[] = [
    {
      id: AIRPORT_ICON_ID,
      svg: AIRPORT_PIN_SVG,
      anchorX: 64,
      anchorY: 118,
    },
    {
      id: TOWER_ACTIVE_ICON_ID,
      svg: TOWER_ACTIVE_SVG,
      anchorX: 64,
      anchorY: 64,
    },
    {
      id: TOWER_STANDBY_ICON_ID,
      svg: TOWER_STANDBY_SVG,
      anchorX: 64,
      anchorY: 64,
    },
  ]

  for (const cat of ALL_SHIP_CATEGORIES) {
    const { fill, stroke } = SHIP_CATEGORY_PALETTE[cat]
    entries.push(
      {
        id: getShipIconId(cat, false),
        svg: buildMovingShipSvg(fill, stroke),
        anchorX: 64,
        anchorY: 64,
      },
      {
        id: getShipIconId(cat, true),
        svg: buildStationaryShipSvg(fill, stroke),
        anchorX: 64,
        anchorY: 64,
      }
    )
  }

  return entries
}

function loadSvgImage(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image(CELL_SIZE, CELL_SIZE)
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`
  })
}

let cachedAtlasPromise: Promise<EntitySpriteAtlas> | null = null

/**
 * Rasterizes all vector entity icons (airports, maritime towers, ships) once
 * into a single padded PNG sprite atlas + deck.gl IconMapping.
 */
export function getEntitySpriteAtlas(): Promise<EntitySpriteAtlas> {
  if (!cachedAtlasPromise) {
    cachedAtlasPromise = (async () => {
      const entries = buildSpriteEntries()
      const images = await Promise.all(entries.map((entry) => loadSvgImage(entry.svg)))

      const rows = Math.ceil(entries.length / COLUMNS)
      const canvas = document.createElement('canvas')
      canvas.width = COLUMNS * CELL_STRIDE
      canvas.height = rows * CELL_STRIDE

      const ctx = canvas.getContext('2d')
      if (!ctx) {
        throw new Error('Could not acquire 2D canvas context for entity sprite atlas')
      }

      const mapping: DeckIconMapping = {}

      entries.forEach((entry, idx) => {
        const col = idx % COLUMNS
        const row = Math.floor(idx / COLUMNS)
        const x = col * CELL_STRIDE + CELL_PADDING
        const y = row * CELL_STRIDE + CELL_PADDING

        ctx.drawImage(images[idx], x, y, CELL_SIZE, CELL_SIZE)
        mapping[entry.id] = {
          x,
          y,
          width: CELL_SIZE,
          height: CELL_SIZE,
          anchorX: entry.anchorX,
          anchorY: entry.anchorY,
          mask: false,
        }
      })

      return {
        url: canvas.toDataURL('image/png'),
        mapping,
      }
    })().catch((err) => {
      cachedAtlasPromise = null
      throw err
    })
  }

  return cachedAtlasPromise
}
