import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LayersPanel, selectActiveCategoryCount } from '../../features/entities'
import { FilterPanel, useActiveFilter } from '../../features/filter'
import {
  SettingsPanel,
  selectIsGlobeMode,
  toggleMapProjection,
} from '../../features/settings'
import { toggleAppLanguage } from '../../i18n'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { SidebarRail, type SidebarPanelId } from './SidebarRail'

export type { SidebarPanelId }

const PANEL_TITLE_KEYS: Record<Exclude<SidebarPanelId, null>, string> = {
  layers: 'sidebar.items.layers',
  filter: 'sidebar.items.filter',
  settings: 'sidebar.items.setting',
}

export interface SidebarProps {
  activePanel: SidebarPanelId
  onPanelChange: (panel: SidebarPanelId) => void
}

export function Sidebar({ activePanel = null, onPanelChange }: SidebarProps) {
  const { t } = useTranslation()
  const dispatch = useAppDispatch()
  const isGlobeMode = useAppSelector(selectIsGlobeMode)
  const activeCategoryCount = useAppSelector(selectActiveCategoryCount)
  const { isFilterActive, activeRuleCount } = useActiveFilter()

  const isDrawerOpen = Boolean(activePanel)

  const handleRailClick = (panelId: 'home' | Exclude<SidebarPanelId, null>) => {
    if (panelId === 'home') {
      onPanelChange(null)
      return
    }
    onPanelChange(activePanel === panelId ? null : panelId)
  }

  return (
    <aside className="sidebar-shell" aria-label={t('sidebar.ariaLabel')}>
      <SidebarRail
        activePanel={activePanel}
        isGlobeMode={isGlobeMode}
        activeCategoryCount={activeCategoryCount}
        isFilterActive={isFilterActive}
        activeRuleCount={activeRuleCount}
        onSelectPanel={handleRailClick}
        onToggleGlobe={() => dispatch(toggleMapProjection())}
        onToggleLanguage={() => void toggleAppLanguage()}
      />

      <div className={`sidebar-drawer ${isDrawerOpen ? 'is-open' : ''}`}>
        {activePanel && (
          <div className="drawer-inner">
            <div className="drawer-header">
              <h2 className="drawer-title">
                {t(PANEL_TITLE_KEYS[activePanel])}
              </h2>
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
