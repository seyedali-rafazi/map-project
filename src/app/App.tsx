import { useState } from 'react'
import { selectMapTheme } from '../features/settings'
import { MapViewport } from './layout/MapViewport'
import { Sidebar, type SidebarPanelId } from './layout/Sidebar'
import { AppProviders } from './providers/AppProviders'
import { useAppSelector } from './store/hooks'

function AppContent() {
  const theme = useAppSelector(selectMapTheme)
  const [activePanel, setActivePanel] = useState<SidebarPanelId>(null)

  return (
    <div className={`app-root theme-${theme}`}>
      <Sidebar activePanel={activePanel} onPanelChange={setActivePanel} />

      <main className="map-view-area">
        <MapViewport />
      </main>
    </div>
  )
}

export default function App() {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  )
}
