import type { TFunction } from 'i18next'
import type { SourceSpecification, StyleSpecification } from 'maplibre-gl'
import { MARTIN_SERVER_URL } from '../../app/config/env'
import {
  FLAT_SKY_SPEC,
  GLOBE_SKY_SPEC,
  createMapStyle,
} from '../core/mapStyle'
import type { MapProjectionMode, ThemeId } from '../core/mapTypes'
import {
  createMapServerWeatherOverlays,
  type MapOverlayDefinition,
} from '../layers/weather/weatherOverlays'
import { mountWindAnimation } from '../layers/weather/windAnimationController'
import type { BasemapLayerOption } from '../overlays/basemapConfig'
import type {
  LocalizedText,
  MapCatalogResponse,
  RemoteBasemapDescriptor,
  RemoteOverlayDescriptor,
  WeatherOverlayPresetId,
} from './mapCatalog.types'

const WEATHER_PRESET_TO_OVERLAY_ID: Record<WeatherOverlayPresetId, string> = {
  weather_current: 'weather-current',
  weather_clouds: 'weather-cloud',
  weather_wind: 'weather-winds',
  weather_icing: 'weather-icing',
  weather_turbulence: 'weather-turbulence',
}

export function resolveLocalizedText(
  value: LocalizedText | undefined,
  language: string,
  fallback = ''
): string {
  if (!value) return fallback
  if (typeof value === 'string') return value
  const shortLang = language.split('-')[0]
  return (
    value[language] ??
    value[shortLang] ??
    value.en ??
    value.fa ??
    Object.values(value).find((v): v is string => typeof v === 'string') ??
    fallback
  )
}

export function resolveCatalogUrl(
  rawUrl: string,
  baseUrl?: string
): string {
  const trimmed = rawUrl.trim()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  const cleanBase = (baseUrl || MARTIN_SERVER_URL).replace(/\/+$/, '')
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return `${cleanBase}${cleanPath}`
}

function inferUiTheme(descriptor: RemoteBasemapDescriptor): ThemeId {
  if (descriptor.uiTheme) return descriptor.uiTheme
  if (descriptor.kind === 'builtin-vector') return descriptor.themeKey
  const idLower = descriptor.id.toLowerCase()
  if (idLower.includes('blueprint')) return 'blueprint'
  if (
    idLower.includes('dark') ||
    idLower.includes('night') ||
    idLower.includes('satellite')
  ) {
    return 'dark'
  }
  return 'osm'
}

function buildBasemapStyle(
  descriptor: RemoteBasemapDescriptor,
  projection: MapProjectionMode,
  catalogTileServerUrl?: string
): StyleSpecification | string {
  const isGlobe = projection === 'globe'

  switch (descriptor.kind) {
    case 'builtin-vector':
      return createMapStyle({
        themeKey: descriptor.themeKey,
        projection,
        worldTiles: descriptor.sources.world.tiles.map((u) =>
          resolveCatalogUrl(u, catalogTileServerUrl)
        ),
        countriesTiles: descriptor.sources.countries.tiles.map((u) =>
          resolveCatalogUrl(u, catalogTileServerUrl)
        ),
        glyphsUrl: resolveCatalogUrl(descriptor.glyphs, catalogTileServerUrl),
        spriteUrl: resolveCatalogUrl(descriptor.sprite, catalogTileServerUrl),
      })

    case 'style':
      return resolveCatalogUrl(descriptor.styleUrl, catalogTileServerUrl)

    case 'raster': {
      const tiles = descriptor.tiles.map((u) =>
        resolveCatalogUrl(u, catalogTileServerUrl)
      )
      return {
        version: 8,
        name: descriptor.id,
        projection: { type: isGlobe ? 'globe' : 'mercator' },
        sky: isGlobe ? GLOBE_SKY_SPEC : FLAT_SKY_SPEC,
        sources: {
          'basemap-raster': {
            type: 'raster',
            tiles,
            tileSize: descriptor.tileSize ?? 256,
            minzoom: descriptor.minzoom ?? 0,
            maxzoom: descriptor.maxzoom ?? 19,
            ...(descriptor.attribution
              ? { attribution: descriptor.attribution }
              : {}),
          },
        },
        layers: [
          {
            id: 'basemap-raster-layer',
            type: 'raster',
            source: 'basemap-raster',
          },
        ],
      }
    }

    case 'vector': {
      const tiles = descriptor.tiles.map((u) =>
        resolveCatalogUrl(u, catalogTileServerUrl)
      )
      return {
        version: 8,
        name: descriptor.id,
        projection: { type: isGlobe ? 'globe' : 'mercator' },
        sky: isGlobe ? GLOBE_SKY_SPEC : FLAT_SKY_SPEC,
        ...(descriptor.glyphs
          ? {
              glyphs: resolveCatalogUrl(
                descriptor.glyphs,
                catalogTileServerUrl
              ),
            }
          : {}),
        ...(descriptor.sprite
          ? {
              sprite: resolveCatalogUrl(
                descriptor.sprite,
                catalogTileServerUrl
              ),
            }
          : {}),
        sources: {
          'basemap-vector': {
            type: 'vector',
            tiles,
            minzoom: descriptor.minzoom ?? 0,
            maxzoom: descriptor.maxzoom ?? 14,
          },
        },
        layers: descriptor.layers.map((layer) => ({
          source: 'basemap-vector',
          ...layer,
        })) as StyleSpecification['layers'],
      }
    }
  }
}

export function buildBasemapOptionsFromCatalog(
  catalog: MapCatalogResponse,
  projection: MapProjectionMode,
  language: string
): BasemapLayerOption[] {
  return catalog.basemaps
    .filter((item) => item.enabled !== false)
    .map((item) => ({
      id: item.id,
      name: resolveLocalizedText(item.name, language, item.id),
      description: resolveLocalizedText(item.description, language) || undefined,
      previewBg: item.previewBg,
      thumbnail: item.thumbnail
        ? resolveCatalogUrl(item.thumbnail, catalog.tileServerUrl)
        : undefined,
      default: item.default || item.id === catalog.defaultBasemapId,
      uiTheme: inferUiTheme(item),
      supportsOsmLayers:
        item.supportsOsmLayers ?? item.kind === 'builtin-vector',
      style: buildBasemapStyle(item, projection, catalog.tileServerUrl),
    }))
}

function buildSingleOverlay(
  descriptor: RemoteOverlayDescriptor,
  catalogTileServerUrl: string | undefined,
  language: string,
  t: TFunction
): MapOverlayDefinition | null {
  const name = resolveLocalizedText(descriptor.name, language, descriptor.id)
  const description =
    resolveLocalizedText(descriptor.description, language) || undefined
  const legend = descriptor.legend?.map((stop) => ({
    color: stop.color,
    label: resolveLocalizedText(stop.label, language),
  }))

  switch (descriptor.kind) {
    case 'weather-preset': {
      // Only uses the template styling/icons from weatherOverlays; all tile URLs come strictly from `descriptor`.
      const presets = createMapServerWeatherOverlays('', t)
      const targetId = WEATHER_PRESET_TO_OVERLAY_ID[descriptor.preset]
      const matched = presets.find((p) => p.id === targetId)
      if (!matched) return null

      if (descriptor.preset === 'weather_wind') {
        const bandsSpec = descriptor.sources.bands
        const vectorsSpec = descriptor.sources.vectors
        const hasBands = Boolean(bandsSpec && bandsSpec.tiles.length > 0)
        const hasVectors = Boolean(vectorsSpec && vectorsSpec.tiles.length > 0)
        if (!hasBands && !hasVectors) return null

        const styleSources: Record<string, SourceSpecification> = {}
        if (hasBands && bandsSpec) {
          styleSources.bands = {
            type: 'vector',
            tiles: bandsSpec.tiles.map((u) =>
              resolveCatalogUrl(u, catalogTileServerUrl)
            ),
            minzoom: bandsSpec.minzoom ?? 0,
            maxzoom: bandsSpec.maxzoom ?? 12,
          }
        }
        if (hasVectors && vectorsSpec) {
          styleSources.vectors = {
            type: 'vector',
            tiles: vectorsSpec.tiles.map((u) =>
              resolveCatalogUrl(u, catalogTileServerUrl)
            ),
            minzoom: vectorsSpec.minzoom ?? 0,
            maxzoom: vectorsSpec.maxzoom ?? 10,
          }
        }

        const templateLayers =
          matched.style && typeof matched.style === 'object'
            ? (matched.style.layers ?? [])
            : []

        const bandsSourceLayer = bandsSpec?.sourceLayer || 'weather_wind_bands'
        const vectorsSourceLayer = vectorsSpec?.sourceLayer || 'weather_winds'

        const filteredLayers = templateLayers
          .filter((lyr) => {
            const src = 'source' in lyr ? lyr.source : undefined
            if (src === 'bands') return hasBands
            if (src === 'vectors') return hasVectors
            return true
          })
          .map((lyr) => {
            const src = 'source' in lyr ? lyr.source : undefined
            if (src === 'bands') {
              return { ...lyr, 'source-layer': bandsSourceLayer }
            }
            if (src === 'vectors') {
              return { ...lyr, 'source-layer': vectorsSourceLayer }
            }
            return lyr
          })

        return {
          ...matched,
          id: descriptor.id,
          name: name || matched.name,
          description: description ?? matched.description,
          opacity: descriptor.opacity ?? matched.opacity,
          default: descriptor.default ?? matched.default,
          legend: legend ?? matched.legend,
          prepare: hasVectors ? matched.prepare : undefined,
          mountEffect: hasVectors
            ? (map, initialOpacity) =>
                mountWindAnimation(
                  map,
                  `mlt-ovl-${descriptor.id}-vectors`,
                  vectorsSourceLayer,
                  initialOpacity
                )
            : undefined,
          style: {
            sources: styleSources,
            layers: filteredLayers,
          },
        }
      }

      if (!descriptor.tiles || descriptor.tiles.length === 0) return null

      const resolvedTiles = descriptor.tiles.map((u) =>
        resolveCatalogUrl(u, catalogTileServerUrl)
      )
      const templateLayers =
        matched.style && typeof matched.style === 'object'
          ? (matched.style.layers ?? [])
          : (matched.layers ?? [])

      const resolvedLayers = templateLayers.map((lyr) => {
        const copy = { ...(lyr as Record<string, unknown> & { id: string; type: string }) }
        delete copy.source
        if (descriptor.sourceLayer) {
          copy['source-layer'] = descriptor.sourceLayer
        }
        return copy
      })

      return {
        ...matched,
        id: descriptor.id,
        name: name || matched.name,
        description: description ?? matched.description,
        opacity: descriptor.opacity ?? matched.opacity,
        default: descriptor.default ?? matched.default,
        legend: legend ?? matched.legend,
        style: undefined,
        source: {
          type: 'vector',
          tiles: resolvedTiles,
          minzoom: descriptor.minzoom ?? 0,
          maxzoom: descriptor.maxzoom ?? 12,
        },
        layers: resolvedLayers,
      }
    }

    case 'raster': {
      if (!descriptor.tiles || descriptor.tiles.length === 0) return null
      const tiles = descriptor.tiles.map((u) =>
        resolveCatalogUrl(u, catalogTileServerUrl)
      )
      return {
        id: descriptor.id,
        name,
        description,
        opacity: descriptor.opacity ?? 0.85,
        default: descriptor.default,
        legend,
        source: {
          type: 'raster',
          tiles,
          tileSize: descriptor.tileSize ?? 256,
          minzoom: descriptor.minzoom ?? 0,
          maxzoom: descriptor.maxzoom ?? 19,
        },
        layers: [
          {
            id: 'raster',
            type: 'raster',
            paint: {
              'raster-opacity': descriptor.opacity ?? 0.85,
            },
          },
        ],
      }
    }

    case 'vector': {
      if (!descriptor.tiles || descriptor.tiles.length === 0) return null
      const tiles = descriptor.tiles.map((u) =>
        resolveCatalogUrl(u, catalogTileServerUrl)
      )
      const fallbackColor = descriptor.color || '#38bdf8'
      const layers =
        descriptor.layers && descriptor.layers.length > 0
          ? descriptor.layers
          : descriptor.sourceLayer
            ? [
                {
                  id: 'fill',
                  type: 'fill',
                  'source-layer': descriptor.sourceLayer,
                  paint: {
                    'fill-color': fallbackColor,
                    'fill-opacity': 0.3,
                  },
                },
                {
                  id: 'outline',
                  type: 'line',
                  'source-layer': descriptor.sourceLayer,
                  paint: {
                    'line-color': fallbackColor,
                    'line-width': 1.4,
                    'line-opacity': 0.85,
                  },
                },
              ]
            : []

      return {
        id: descriptor.id,
        name,
        description,
        opacity: descriptor.opacity ?? 1,
        default: descriptor.default,
        legend,
        source: {
          type: 'vector',
          tiles,
          minzoom: descriptor.minzoom ?? 0,
          maxzoom: descriptor.maxzoom ?? 14,
        },
        layers,
      }
    }

    case 'style':
      if (!descriptor.styleUrl) return null
      return {
        id: descriptor.id,
        name,
        description,
        opacity: descriptor.opacity ?? 1,
        default: descriptor.default,
        legend,
        style: resolveCatalogUrl(descriptor.styleUrl, catalogTileServerUrl),
      }
  }
}

export function buildOverlaysFromCatalog(
  catalog: MapCatalogResponse,
  language: string,
  t: TFunction
): MapOverlayDefinition[] {
  const result: MapOverlayDefinition[] = []
  for (const item of catalog.overlays) {
    if (item.enabled === false) continue
    const built = buildSingleOverlay(item, catalog.tileServerUrl, language, t)
    if (built) result.push(built)
  }
  return result
}
