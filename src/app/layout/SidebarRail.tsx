import {
  Globe,
  Home,
  Languages,
  Layers,
  Settings,
  SlidersHorizontal,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'

export type SidebarPanelId = 'layers' | 'filter' | 'settings' | null

export interface SidebarRailProps {
  activePanel: SidebarPanelId
  isGlobeMode: boolean
  activeCategoryCount: number
  isFilterActive: boolean
  activeRuleCount: number
  onSelectPanel: (panelId: 'home' | Exclude<SidebarPanelId, null>) => void
  onToggleGlobe: () => void
  onToggleLanguage: () => void
}

export function SidebarRail({
  activePanel,
  isGlobeMode,
  activeCategoryCount,
  isFilterActive,
  activeRuleCount,
  onSelectPanel,
  onToggleGlobe,
  onToggleLanguage,
}: SidebarRailProps) {
  const { t } = useTranslation()
  const isDrawerOpen = Boolean(activePanel)

  return (
    <nav className="sidebar-rail" aria-label={t('sidebar.primaryRailAriaLabel')}>
      {/* PAGES Section */}
      <div className="rail-section">
        <span className="rail-section-title">{t('sidebar.sections.pages')}</span>

        <div className={`rail-item-slot ${!isDrawerOpen ? 'is-active' : ''}`}>
          <button
            type="button"
            className={`rail-item ${!isDrawerOpen ? 'is-active' : ''}`}
            onClick={() => onSelectPanel('home')}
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
            onClick={() => onSelectPanel('layers')}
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
            onClick={() => onSelectPanel('filter')}
            title={t('sidebar.tooltips.filter')}
            aria-pressed={activePanel === 'filter'}
          >
            <div className="rail-icon-wrap">
              <SlidersHorizontal size={22} strokeWidth={1.85} />
              {(isFilterActive || activeRuleCount > 0) && (
                <span
                  className={`rail-badge ${isFilterActive ? 'rail-badge-live' : ''}`}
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
            onClick={onToggleGlobe}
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
            onClick={onToggleLanguage}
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
            onClick={() => onSelectPanel('settings')}
            title={t('sidebar.tooltips.setting')}
            aria-pressed={activePanel === 'settings'}
          >
            <Settings size={22} strokeWidth={1.85} />
            <span className="rail-label">{t('sidebar.items.setting')}</span>
          </button>
        </div>
      </div>
    </nav>
  )
}
