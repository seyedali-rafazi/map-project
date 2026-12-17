export type ThemeId = 'osm' | 'dark' | 'blueprint'

export type MapProjectionMode = 'mercator' | 'globe'

export interface OsmLayersState {
  earth: boolean
  water: boolean
  landuse: boolean
  roads: boolean
  borders: boolean
  labels: boolean
}

export interface LayerDisplaySettings {
  iconSize: number
  showLabels: boolean
}
