import { Home, Settings, X, Layers, Filter, Globe } from 'lucide-react'
import { useMapLayers } from '../context/MapLayersContext'
import { useQueryFilter } from '../context/QueryFilterContext'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { toggleMapProjection } from '../store/settingsSlice'
import LayersPanel from './LayersPanel'
import FilterPanel from './FilterPanel'
import SettingsPanel from './SettingsPanel'

export type SidebarPanelId = 'layers' | 'filter' | 'settings' | null

const PANEL_TITLES: Record<Exclude<SidebarPanelId, null>, string> = {
  layers: 'Layers',
  filter: 'Filter',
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
  const dispatch = useAppDispatch()
  const mapProjection = useAppSelector((state) => state.settings.mapProjection)
  const isGlobeMode = mapProjection === 'globe'
  const { categoryEnabled } = useMapLayers()
  const { isFilterActive, activeRuleCount } = useQueryFilter()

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

          <button
            type="button"
            className={`rail-item ${activePanel === 'filter' ? 'is-active' : ''}`}
            onClick={() => handleRailClick('filter')}
            title="Advanced Query Filter"
          >
            <div className="rail-icon-wrap">
              <Filter size={20} strokeWidth={1.9} />
              {(isFilterActive || activeRuleCount > 0) && (
                <span
                  className={`rail-badge ${
                    isFilterActive ? 'rail-badge-live' : ''
                  }`}
                >
                  {activeRuleCount > 0 ? activeRuleCount : '●'}
                </span>
              )}
            </div>
            <span className="rail-label">Filter</span>
          </button>
        </div>

        <div className="rail-bottom-group">
          <button
            type="button"
            className={`rail-item ${isGlobeMode ? 'is-globe-active' : ''}`}
            onClick={() => dispatch(toggleMapProjection())}
            title={
              isGlobeMode
                ? 'Switch to Flat 2D Map'
                : 'Switch to 3D Globe Mode'
            }
            aria-pressed={isGlobeMode}
          >
            <div className="rail-icon-wrap">
              <Globe size={20} strokeWidth={1.9} />
              {isGlobeMode && (
                <span className="rail-badge rail-badge-globe">3D</span>
              )}
            </div>
            <span className="rail-label">Globe</span>
          </button>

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
            {activePanel === 'filter' && <FilterPanel />}
            {activePanel === 'settings' && <SettingsPanel />}
          </div>
        )}
      </div>
    </aside>
  )
}
