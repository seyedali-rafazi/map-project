import { useCallback, useEffect, useState } from 'react'
import { selectMapTheme } from '@/features/settings'
import { cn } from '@/shared/lib/utils'
import { MapViewport } from './layout/MapViewport'
import { Sidebar, type SidebarPanelId } from './layout/Sidebar'
import { AppProviders } from './providers/AppProviders'
import { useAppSelector } from './store/hooks'

function AppContent() {
  const theme = useAppSelector(selectMapTheme)
  const [activePanel, setActivePanel] = useState<SidebarPanelId>(null)

  useEffect(() => {
    const root = document.documentElement
    root.classList.add('dark')
    root.classList.remove('theme-dark', 'theme-osm', 'theme-blueprint')
    root.classList.add(`theme-${theme}`)
  }, [theme])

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
    <div
      className={cn(
        'dark relative flex h-screen w-screen overflow-hidden bg-background text-foreground',
        `theme-${theme}`
      )}
    >
      <Sidebar activePanel={activePanel} onPanelChange={setActivePanel} />

      <main className="relative h-screen flex-1 overflow-hidden bg-background">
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
