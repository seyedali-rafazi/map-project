import { useState } from 'react'
import Map from './components/Map'
import Sidebar from './components/Sidebar'

const MARTIN_SERVER_URL = 'http://localhost:3000'

export default function App() {
  const [theme, setTheme] = useState('osm') // 'osm' | 'dark' | 'blueprint'
  const [activePanel, setActivePanel] = useState(null) // null (Home/collapsed) | 'settings'

  const [layersState, setLayersState] = useState({
    earth: true,
    water: true,
    landuse: true,
    roads: true,
    borders: true,
    labels: true,
  })

  return (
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
  )
}
