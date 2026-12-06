import { useState } from 'react'
import Map, { type OsmLayersState } from './components/Map'
import Sidebar, { type SidebarPanelId } from './components/Sidebar'
import { MapLayersProvider } from './context/MapLayersContext'
import type { ThemeId } from './style/mapStyle'

const MARTIN_SERVER_URL = 'http://localhost:3000'

export default function App() {
  const [theme, setTheme] = useState<ThemeId>('osm')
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
      <div className={`app-root theme-${theme}`}>
        <Sidebar
          activePanel={activePanel}
          onPanelChange={setActivePanel}
          theme={theme}
          setTheme={setTheme}
        />

        <main className="map-view-area">
          <Map
            theme={theme}
            onThemeChange={setTheme}
            serverUrl={MARTIN_SERVER_URL}
            layersState={layersState}
            setLayersState={setLayersState}
          />
        </main>
      </div>
    </MapLayersProvider>
  )
}
