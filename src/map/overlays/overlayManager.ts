import type {
  AddLayerObject,
  Map as MapLibreMap,
  SourceSpecification,
} from 'maplibre-gl'
import { toast } from '../../shared/components/ui/Toast'
import { isMapStyleReady } from '../core/mapUtils'
import type { MapOverlayDefinition } from '../layers/weather/weatherOverlays'
import type { OverlayRuntimeController } from '../layers/weather/windAnimationController'
import { BRIGHTNESS_LAYER_ID } from './brightnessLayer'
import { DAY_NIGHT_PREFIX } from './dayNightLayer'

export interface OverlayRegistry {
  baseOpacities: Map<string, number>
  controllers: Map<string, OverlayRuntimeController>
}

export function createOverlayRegistry(): OverlayRegistry {
  return {
    baseOpacities: new Map(),
    controllers: new Map(),
  }
}

export function destroyOverlayRegistry(registry: OverlayRegistry): void {
  for (const ctrl of registry.controllers.values()) {
    ctrl.destroy()
  }
  registry.controllers.clear()
  registry.baseOpacities.clear()
}

function getFirstOverlayAnchorLayerId(map: MapLibreMap): string | undefined {
  if (!isMapStyleReady(map)) return undefined
  try {
    const styleLayers = map.getStyle()?.layers ?? []
    for (const lyr of styleLayers) {
      if (
        lyr.id.startsWith(DAY_NIGHT_PREFIX) ||
        lyr.id === BRIGHTNESS_LAYER_ID ||
        lyr.id.startsWith('deck-maplibre-layer-group') ||
        lyr.id.startsWith('ase-') ||
        lyr.id.startsWith('mlt-draw-')
      ) {
        return lyr.id
      }
    }
  } catch {
    return undefined
  }
  return undefined
}

function recordLayerBaseOpacity(
  registry: OverlayRegistry,
  layerDef: { id: string; type: string; paint?: Record<string, unknown> }
): void {
  const paint = layerDef.paint
  if (!paint) return
  let raw: unknown
  if (layerDef.type === 'raster') raw = paint['raster-opacity']
  else if (layerDef.type === 'line') raw = paint['line-opacity']
  else if (layerDef.type === 'fill') raw = paint['fill-opacity']
  else if (layerDef.type === 'circle') raw = paint['circle-opacity']
  else if (layerDef.type === 'heatmap') raw = paint['heatmap-opacity']
  else if (layerDef.type === 'symbol') {
    raw = paint['icon-opacity'] ?? paint['text-opacity']
  }

  if (typeof raw === 'number' && Number.isFinite(raw)) {
    registry.baseOpacities.set(layerDef.id, raw)
  }
}

export function setOverlayLayerOpacity(
  map: MapLibreMap,
  registry: OverlayRegistry,
  lyr: { id: string; type: string },
  opacity: number
): void {
  if (!map.getLayer(lyr.id)) return
  const base = registry.baseOpacities.get(lyr.id) ?? 1
  const effective = Number(Math.max(0, Math.min(1, base * opacity)).toFixed(3))
  try {
    if (lyr.type === 'raster') {
      map.setPaintProperty(lyr.id, 'raster-opacity', effective)
    } else if (lyr.type === 'line') {
      map.setPaintProperty(lyr.id, 'line-opacity', effective)
    } else if (lyr.type === 'fill') {
      map.setPaintProperty(lyr.id, 'fill-opacity', effective)
    } else if (lyr.type === 'circle') {
      map.setPaintProperty(lyr.id, 'circle-opacity', effective)
    } else if (lyr.type === 'heatmap') {
      map.setPaintProperty(lyr.id, 'heatmap-opacity', effective)
    } else if (lyr.type === 'symbol') {
      map.setPaintProperty(lyr.id, 'icon-opacity', effective)
      map.setPaintProperty(lyr.id, 'text-opacity', effective)
    }
  } catch {
    // Ignore transient style errors
  }
}

export function updateOverlayOpacityOnMap(
  map: MapLibreMap,
  registry: OverlayRegistry,
  ovId: string,
  opacity: number
): void {
  registry.controllers.get(ovId)?.setOpacity(opacity)
  if (!isMapStyleReady(map)) return

  const prefix = `mlt-ovl-${ovId}`
  try {
    const styleObj = map.getStyle()
    if (styleObj?.layers) {
      for (const lyr of styleObj.layers) {
        if (lyr.id.startsWith(prefix)) {
          setOverlayLayerOpacity(map, registry, lyr, opacity)
        }
      }
    }
  } catch (err) {
    console.warn('Could not update layer opacity:', err)
  }
}

export async function applyOverlayOnMap(
  map: MapLibreMap,
  registry: OverlayRegistry,
  ov: MapOverlayDefinition,
  opacity: number,
  isStillActive: () => boolean
): Promise<void> {
  if (!isMapStyleReady(map)) return

  const prefix = `mlt-ovl-${ov.id}`
  const srcId = `${prefix}-source`
  const lyrId = `${prefix}-layer`

  const ensureMountEffect = () => {
    if (typeof ov.mountEffect !== 'function') return
    const existingCtrl = registry.controllers.get(ov.id)
    if (!existingCtrl) {
      const ctrl = ov.mountEffect(map, opacity)
      if (ctrl) {
        registry.controllers.set(ov.id, ctrl)
      }
    } else {
      existingCtrl.setOpacity(opacity)
    }
  }

  try {
    if (typeof ov.prepare === 'function') {
      await ov.prepare(map)
      if (!isMapStyleReady(map) || !isStillActive()) return
    }

    const beforeId = getFirstOverlayAnchorLayerId(map)

    if (ov.source && ov.layers) {
      if (!map.getSource(srcId)) {
        map.addSource(srcId, ov.source)
      }
      for (const l of ov.layers) {
        const dynamicLyrId = `${prefix}-${l.id}`
        if (!map.getLayer(dynamicLyrId)) {
          const def = { ...l, id: dynamicLyrId, source: srcId }
          recordLayerBaseOpacity(
            registry,
            def as { id: string; type: string; paint?: Record<string, unknown> }
          )
          map.addLayer(def as unknown as AddLayerObject, beforeId)
          setOverlayLayerOpacity(map, registry, def, opacity)
        }
      }
      ensureMountEffect()
      return
    }

    if (typeof ov.style === 'string') {
      const styleUrl = ov.style.trim()
      const isTileUrl =
        styleUrl.includes('{z}') ||
        styleUrl.endsWith('.png') ||
        styleUrl.endsWith('.jpg') ||
        styleUrl.endsWith('.webp')

      if (!isTileUrl && (styleUrl.endsWith('.json') || styleUrl.includes('/style'))) {
        const response = await fetch(styleUrl)
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const styleJson = (await response.json()) as {
          sources?: Record<string, SourceSpecification>
          layers?: Array<Record<string, unknown> & { id: string; type: string; source?: string }>
        }
        addStyleSpecOverlay(map, registry, prefix, styleJson, opacity, beforeId)
      } else {
        if (!map.getSource(srcId)) {
          map.addSource(srcId, { type: 'raster', tiles: [styleUrl], tileSize: 256 })
        }
        if (!map.getLayer(lyrId)) {
          map.addLayer(
            {
              id: lyrId,
              type: 'raster',
              source: srcId,
              paint: { 'raster-opacity': opacity },
            },
            beforeId
          )
        }
      }
      return
    }

    if (ov.style && typeof ov.style === 'object') {
      addStyleSpecOverlay(map, registry, prefix, ov.style, opacity, beforeId)
      ensureMountEffect()
    }
  } catch (err) {
    console.error(`Failed to load overlay "${ov.name}":`, err)
    toast.error(`Failed to load overlay: ${ov.name}`)
  }
}

function addStyleSpecOverlay(
  map: MapLibreMap,
  registry: OverlayRegistry,
  prefix: string,
  spec: {
    sources?: Record<string, SourceSpecification>
    layers?: Array<Record<string, unknown> & { id: string; type: string; source?: string }>
  },
  opacity: number,
  beforeId?: string
): void {
  if (spec.sources) {
    for (const [key, sSpec] of Object.entries(spec.sources)) {
      const sId = `${prefix}-${key}`
      if (!map.getSource(sId)) {
        map.addSource(sId, sSpec)
      }
    }
  }
  if (spec.layers && Array.isArray(spec.layers)) {
    for (const layerDef of spec.layers) {
      const lId = `${prefix}-${layerDef.id}`
      if (!map.getLayer(lId)) {
        const copy = { ...layerDef, id: lId }
        if (copy.source && spec.sources?.[copy.source]) {
          copy.source = `${prefix}-${copy.source}`
        }
        recordLayerBaseOpacity(
          registry,
          copy as { id: string; type: string; paint?: Record<string, unknown> }
        )
        map.addLayer(copy as unknown as AddLayerObject, beforeId)
        setOverlayLayerOpacity(map, registry, copy, opacity)
      }
    }
  }
}

export function removeOverlayFromMap(
  map: MapLibreMap,
  registry: OverlayRegistry,
  ovId: string
): void {
  const ctrl = registry.controllers.get(ovId)
  if (ctrl) {
    ctrl.destroy()
    registry.controllers.delete(ovId)
  }

  if (!isMapStyleReady(map)) return
  const prefix = `mlt-ovl-${ovId}`

  try {
    const styleObj = map.getStyle()
    if (styleObj?.layers) {
      for (const l of styleObj.layers) {
        if (l.id.startsWith(prefix) && map.getLayer(l.id)) {
          map.removeLayer(l.id)
        }
      }
    }
    if (styleObj?.sources) {
      for (const s of Object.keys(styleObj.sources)) {
        if (s.startsWith(prefix) && map.getSource(s)) {
          map.removeSource(s)
        }
      }
    }
  } catch (err) {
    console.warn(`Error removing overlay ${ovId}:`, err)
  }
}
