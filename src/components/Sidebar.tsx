import { Home, Settings, X, Layers } from 'lucide-react'
import { useMapLayers } from '../context/MapLayersContext'
import LayersPanel from './LayersPanel'
import SettingsPanel from './SettingsPanel'

export type SidebarPanelId = 'layers' | 'settings' | null

const PANEL_TITLES: Record<Exclude<SidebarPanelId, null>, string> = {
  layers: 'Layers',
  settings: 'Setting',
}

export interface SidebarProps {
  activePanel: SidebarPanelId
  onPanelChange: (panel: SidebarPanelId) => void
}

export default function Sidebar({
  activePanel = null,
  onPanelChange,
}: SidebarProps) {
  const isDrawerOpen = Boolean(activePanel)
  const { categoryEnabled } = useMapLayers()

  const activeCategoryCount = Object.values(categoryEnabled).filter(Boolean).length

  const handleRailClick = (panelId: 'home' | Exclude<SidebarPanelId, null>) => {
    if (panelId === 'home') {
      onPanelChange(null)
      return
    }
    onPanelChange(activePanel === panelId ? null : panelId)
  }

  return (
    <aside className="sidebar-shell" aria-label="Sidebar Navigation">
      {/* Persistent Left Icon Rail (asemanha-main style) */}
      <nav className="sidebar-rail" aria-label="Primary Rail">
        <div className="rail-top-group">
          <button
            type="button"
            className={`rail-item ${!isDrawerOpen ? 'is-active' : ''}`}
            onClick={() => handleRailClick('home')}
            title="Home (Collapse Panel)"
          >
            <Home size={20} strokeWidth={1.9} />
            <span className="rail-label">Home</span>
          </button>

          <button
            type="button"
            className={`rail-item ${activePanel === 'layers' ? 'is-active' : ''}`}
            onClick={() => handleRailClick('layers')}
            title="Manage Map Layers"
          >
            <div className="rail-icon-wrap">
              <Layers size={20} strokeWidth={1.9} />
              {activeCategoryCount > 0 && (
                <span className="rail-badge">{activeCategoryCount}</span>
              )}
            </div>
            <span className="rail-label">Layers</span>
          </button>
        </div>

        <div className="rail-bottom-group">
          <button
            type="button"
            className={`rail-item ${activePanel === 'settings' ? 'is-active' : ''}`}
            onClick={() => handleRailClick('settings')}
            title="Setting"
          >
            <Settings size={20} strokeWidth={1.9} />
            <span className="rail-label">Setting</span>
          </button>
        </div>
      </nav>

      {/* Expandable Side Drawer */}
      <div className={`sidebar-drawer ${isDrawerOpen ? 'is-open' : ''}`}>
        {activePanel && (
          <div className="drawer-inner">
            <div className="drawer-header">
              <h2 className="drawer-title">{PANEL_TITLES[activePanel]}</h2>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => onPanelChange(null)}
                title="Close panel"
                aria-label="Close panel"
              >
                <X size={16} />
              </button>
            </div>

            {activePanel === 'layers' && <LayersPanel />}
            {activePanel === 'settings' && <SettingsPanel />}
          </div>
        )}
      </div>
    </aside>
  )
}
