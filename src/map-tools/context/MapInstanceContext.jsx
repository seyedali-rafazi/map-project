import { createContext, useContext } from 'react'

const MapInstanceContext = createContext({ map: null })

export function MapInstanceProvider({ map, children }) {
  return (
    <MapInstanceContext.Provider value={{ map }}>
      {children}
    </MapInstanceContext.Provider>
  )
}

export function useMapInstance() {
  return useContext(MapInstanceContext).map
}

export default MapInstanceContext
