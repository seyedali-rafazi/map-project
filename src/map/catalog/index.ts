export {
  buildBasemapOptionsFromCatalog,
  buildOverlaysFromCatalog,
  resolveCatalogUrl,
  resolveLocalizedText,
} from './mapCatalog.adapter'
export {
  MAP_CATALOG_ENDPOINT,
  MAP_CATALOG_STALE_TIME_MS,
  buildMockMapCatalog,
  fetchMapCatalog,
} from './mapCatalog.api'
export type {
  LocalizedText,
  MapCatalogResponse,
  RemoteBasemapBase,
  RemoteBasemapDescriptor,
  RemoteBuiltinVectorBasemapDescriptor,
  RemoteOverlayBase,
  RemoteOverlayDescriptor,
  RemoteOverlayLegendItem,
  RemoteRasterBasemapDescriptor,
  RemoteRasterOverlayDescriptor,
  RemoteSingleWeatherOverlayDescriptor,
  RemoteStyleBasemapDescriptor,
  RemoteStyleOverlayDescriptor,
  RemoteTileSourceSpec,
  RemoteVectorBasemapDescriptor,
  RemoteVectorOverlayDescriptor,
  RemoteWeatherPresetOverlayDescriptor,
  RemoteWindWeatherOverlayDescriptor,
  SingleSourceWeatherPresetId,
  WeatherOverlayPresetId,
} from './mapCatalog.types'
export {
  mapCatalogQueryKeys,
  useMapCatalog,
  type UseMapCatalogResult,
} from './useMapCatalog'
