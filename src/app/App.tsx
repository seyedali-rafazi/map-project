import { useCallback, useState } from 'react'
import { selectMapTheme } from '../features/settings'
import { MapViewport } from './layout/MapViewport'
import { Sidebar, type SidebarPanelId } from './layout/Sidebar'
import { AppProviders } from './providers/AppProviders'
import { useAppSelector } from './store/hooks'

function AppContent() {
  const theme = useAppSelector(selectMapTheme)
  const [activePanel, setActivePanel] = useState<SidebarPanelId>(null)

  const handleTogglePanel = useCallback(
    (panel: Exclude<SidebarPanelId, null>) => {
      setActivePanel((prev) => (prev === panel ? null : panel))
    },
    []
  )

  const handleClosePanel = useCallback(() => {
    setActivePanel(null)
  }, [])

  return (
    <div className={`app-root theme-${theme}`}>
      <Sidebar activePanel={activePanel} onPanelChange={setActivePanel} />

      <main className="map-view-area">
        <MapViewport
          onTogglePanel={handleTogglePanel}
          onClosePanel={handleClosePanel}
        />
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
