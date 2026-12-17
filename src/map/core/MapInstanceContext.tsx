import { createContext, useContext, type ReactNode } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'

const MapInstanceContext = createContext<MapLibreMap | null>(null)

export interface MapInstanceProviderProps {
  map: MapLibreMap | null
  children: ReactNode
}

export function MapInstanceProvider({
  map,
  children,
}: MapInstanceProviderProps) {
  return (
    <MapInstanceContext.Provider value={map}>
      {children}
    </MapInstanceContext.Provider>
  )
}

export function useMapInstance(): MapLibreMap | null {
  return useContext(MapInstanceContext)
}
