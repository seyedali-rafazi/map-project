import {
  Home,
  Settings,
  X,
  Layers,
  SlidersHorizontal,
  Globe,
  Languages,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useMapLayers } from '../context/MapLayersContext'
import { useQueryFilter } from '../context/QueryFilterContext'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { toggleMapProjection } from '../store/settingsSlice'
import { toggleAppLanguage } from '../i18n'
import LayersPanel from './LayersPanel'
import FilterPanel from './FilterPanel'
import SettingsPanel from './SettingsPanel'

export type SidebarPanelId = 'layers' | 'filter' | 'settings' | null

const PANEL_TITLE_KEYS: Record<Exclude<SidebarPanelId, null>, string> = {
  layers: 'sidebar.items.layers',
  filter: 'sidebar.items.filter',
  settings: 'sidebar.items.setting',
}

export interface SidebarProps {
  activePanel: SidebarPanelId
  onPanelChange: (panel: SidebarPanelId) => void
}

export default function Sidebar({
  activePanel = null,
  onPanelChange,
}: SidebarProps) {
  const { t } = useTranslation()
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
    <aside className="sidebar-shell" aria-label={t('sidebar.ariaLabel')}>
      {/* Persistent Navigation Rail */}
      <nav className="sidebar-rail" aria-label={t('sidebar.primaryRailAriaLabel')}>
        {/* PAGES Section */}
        <div className="rail-section">
          <span className="rail-section-title">{t('sidebar.sections.pages')}</span>

          <div className={`rail-item-slot ${!isDrawerOpen ? 'is-active' : ''}`}>
            <button
              type="button"
              className={`rail-item ${!isDrawerOpen ? 'is-active' : ''}`}
              onClick={() => handleRailClick('home')}
              title={t('sidebar.tooltips.home')}
              aria-current={!isDrawerOpen ? 'page' : undefined}
            >
              <Home size={22} strokeWidth={1.85} />
              <span className="rail-label">{t('sidebar.items.home')}</span>
            </button>
          </div>
        </div>

        <div className="rail-section-divider" aria-hidden="true" />

        {/* MAP Section */}
        <div className="rail-section">
          <span className="rail-section-title">{t('sidebar.sections.map')}</span>

          <div
            className={`rail-item-slot ${activePanel === 'layers' ? 'is-active' : ''}`}
          >
            <button
              type="button"
              className={`rail-item ${activePanel === 'layers' ? 'is-active' : ''}`}
              onClick={() => handleRailClick('layers')}
              title={t('sidebar.tooltips.layers')}
              aria-pressed={activePanel === 'layers'}
            >
              <div className="rail-icon-wrap">
                <Layers size={22} strokeWidth={1.85} />
                {activeCategoryCount > 0 && (
                  <span className="rail-badge">{activeCategoryCount}</span>
                )}
              </div>
              <span className="rail-label">{t('sidebar.items.layers')}</span>
            </button>
          </div>

          <div
            className={`rail-item-slot ${activePanel === 'filter' ? 'is-active' : ''}`}
          >
            <button
              type="button"
              className={`rail-item ${activePanel === 'filter' ? 'is-active' : ''}`}
              onClick={() => handleRailClick('filter')}
              title={t('sidebar.tooltips.filter')}
              aria-pressed={activePanel === 'filter'}
            >
              <div className="rail-icon-wrap">
                <SlidersHorizontal size={22} strokeWidth={1.85} />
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
              <span className="rail-label">{t('sidebar.items.filter')}</span>
            </button>
          </div>

          <div className={`rail-item-slot ${isGlobeMode ? 'is-active' : ''}`}>
            <button
              type="button"
              className={`rail-item ${isGlobeMode ? 'is-globe-active' : ''}`}
              onClick={() => dispatch(toggleMapProjection())}
              title={
                isGlobeMode
                  ? t('sidebar.tooltips.globeTo2d')
                  : t('sidebar.tooltips.globeTo3d')
              }
              aria-pressed={isGlobeMode}
            >
              <div className="rail-icon-wrap">
                <Globe size={22} strokeWidth={1.85} />
                {isGlobeMode && (
                  <span className="rail-badge rail-badge-globe">
                    {t('sidebar.badges.globe3d')}
                  </span>
                )}
              </div>
              <span className="rail-label">{t('sidebar.items.globe')}</span>
            </button>
          </div>
        </div>

        <div className="rail-spacer" aria-hidden="true" />
        <div className="rail-section-divider" aria-hidden="true" />

        {/* ACCOUNT / PREFERENCES Section */}
        <div className="rail-section">
          <span className="rail-section-title">
            {t('sidebar.sections.account')}
          </span>

          <div className="rail-item-slot">
            <button
              type="button"
              className="rail-item"
              onClick={() => void toggleAppLanguage()}
              title={t('sidebar.tooltips.switchLanguage')}
            >
              <Languages size={22} strokeWidth={1.85} />
              <span className="rail-label">
                {t('sidebar.items.switchLanguage')}
              </span>
            </button>
          </div>

          <div
            className={`rail-item-slot ${activePanel === 'settings' ? 'is-active' : ''}`}
          >
            <button
              type="button"
              className={`rail-item ${activePanel === 'settings' ? 'is-active' : ''}`}
              onClick={() => handleRailClick('settings')}
              title={t('sidebar.tooltips.setting')}
              aria-pressed={activePanel === 'settings'}
            >
              <Settings size={22} strokeWidth={1.85} />
              <span className="rail-label">{t('sidebar.items.setting')}</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Expandable Side Drawer */}
      <div className={`sidebar-drawer ${isDrawerOpen ? 'is-open' : ''}`}>
        {activePanel && (
          <div className="drawer-inner">
            <div className="drawer-header">
              <h2 className="drawer-title">{t(PANEL_TITLE_KEYS[activePanel])}</h2>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => onPanelChange(null)}
                title={t('sidebar.closePanel')}
                aria-label={t('sidebar.closePanel')}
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
