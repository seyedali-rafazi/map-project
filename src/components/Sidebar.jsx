import React from 'react'
import {
  Home,
  Settings,
  Globe2,
  CheckCircle2,
  ShieldCheck,
  Eye,
  X,
} from 'lucide-react'
import { THEMES } from '../style/mapStyle'

const PANEL_TITLES = {
  settings: 'Setting',
}

export default function Sidebar({
  activePanel = null,
  onPanelChange,
  theme,
  setTheme,
}) {
  const isDrawerOpen = Boolean(activePanel)

  const handleRailClick = (panelId) => {
    if (panelId === 'home') {
      onPanelChange?.(null)
      return
    }
    onPanelChange?.(activePanel === panelId ? null : panelId)
  }

  return (
    <aside className="sidebar-shell" aria-label="Sidebar Navigation">
      {/* Persistent Left Icon Rail */}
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
        {isDrawerOpen && (
          <div className="drawer-inner">
            <div className="drawer-header">
              <h2 className="drawer-title">{PANEL_TITLES[activePanel] || 'Panel'}</h2>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => onPanelChange?.(null)}
                title="Close panel"
                aria-label="Close panel"
              >
                <X size={16} />
              </button>
            </div>

            {/* SETTINGS PANEL */}
            {activePanel === 'settings' && (
              <div className="drawer-body">
                <div className="drawer-settings-card">
                  <div className="brand-badge">
                    <Globe2 className="brand-icon" size={20} />
                    <div>
                      <div className="brand-title">MapStack Offline</div>
                      <span className="brand-sub">React + MapLibre + Martin (OSM)</span>
                    </div>
                  </div>
                  <div className="status-pill status-online">
                    <ShieldCheck size={14} />
                    <span className="status-text">100% Offline (Zero Foreign Requests)</span>
                  </div>
                </div>

                <div className="drawer-section-label">MAP STYLE THEME</div>

                <div className="drawer-list">
                  {Object.keys(THEMES).map((key) => {
                    const t = THEMES[key]
                    const isSelected = theme === t.id
                    return (
                      <div
                        key={t.id}
                        className={`drawer-list-row ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => setTheme(t.id)}
                      >
                        <div className="drawer-row-text">
                          <div className="drawer-row-title-wrap">
                            <span
                              className="theme-swatch-dot"
                              style={{
                                background: `linear-gradient(135deg, ${t.ocean} 0%, ${t.earth} 55%, ${t.roads} 100%)`,
                              }}
                            />
                            <span className="drawer-row-title">{t.name}</span>
                          </div>
                          <span className="drawer-row-sub">{t.desc}</span>
                        </div>
                        <span className={`row-eye-btn ${isSelected ? 'is-visible' : ''}`}>
                          {isSelected ? <CheckCircle2 size={17} /> : <Eye size={17} />}
                        </span>
                      </div>
                    )
                  })}
                </div>

                <div className="drawer-footer">
                  Air-gapped Ready • OpenStreetMap PMTiles + PostGIS
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
