import { useState } from 'react'
import { Provider } from 'react-redux'
import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { MARTIN_SERVER_URL, queryClient } from './api'
import { store } from './store'
import { useAppDispatch, useAppSelector } from './store/hooks'
import {
  setMapBrightness,
  setMapTheme,
  setShowDayNightLine,
} from './store/settingsSlice'
import Map, { type OsmLayersState } from './components/Map'
import Sidebar, { type SidebarPanelId } from './components/Sidebar'
import { MapLayersProvider } from './context/MapLayersContext'
import { QueryFilterProvider } from './context/QueryFilterContext'

function AppContent() {
  const dispatch = useAppDispatch()
  const theme = useAppSelector((state) => state.settings.mapTheme)
  const mapBrightness = useAppSelector((state) => state.settings.mapBrightness)
  const showDayNightLine = useAppSelector(
    (state) => state.settings.showDayNightLine
  )
  const mapProjection = useAppSelector((state) => state.settings.mapProjection)
  const [activePanel, setActivePanel] = useState<SidebarPanelId>(null)

  const [layersState, setLayersState] = useState<OsmLayersState>({
    earth: true,
    water: true,
    landuse: true,
    roads: true,
    borders: true,
    labels: true,
  })

  return (
    <MapLayersProvider>
      <QueryFilterProvider>
        <div className={`app-root theme-${theme}`}>
          <Sidebar
            activePanel={activePanel}
            onPanelChange={setActivePanel}
          />

          <main className="map-view-area">
            <Map
              theme={theme}
              onThemeChange={(nextTheme) => dispatch(setMapTheme(nextTheme))}
              brightness={mapBrightness}
              onBrightnessChange={(nextBrightness) =>
                dispatch(setMapBrightness(nextBrightness))
              }
              dayNightEnabled={showDayNightLine}
              onDayNightChange={(enabled) =>
                dispatch(setShowDayNightLine(enabled))
              }
              projection={mapProjection}
              serverUrl={MARTIN_SERVER_URL}
              layersState={layersState}
              setLayersState={setLayersState}
            />
          </main>
        </div>
      </QueryFilterProvider>
    </MapLayersProvider>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Provider store={store}>
        <AppContent />
      </Provider>
      {import.meta.env.DEV && (
        <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
      )}
    </QueryClientProvider>
  )
}
