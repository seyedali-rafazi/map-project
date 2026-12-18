import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LayersPanel, selectActiveCategoryCount } from '@/features/entities'
import { FilterPanel, useActiveFilter } from '@/features/filter'
import {
  SettingsPanel,
  selectIsGlobeMode,
  toggleLanguage,
  toggleMapProjection,
} from '@/features/settings'
import { Button } from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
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
    <aside
      className="relative z-20 flex h-screen w-[84px] min-w-[84px] shrink-0"
      aria-label={t('sidebar.ariaLabel')}
    >
      <SidebarRail
        activePanel={activePanel}
        isGlobeMode={isGlobeMode}
        activeCategoryCount={activeCategoryCount}
        isFilterActive={isFilterActive}
        activeRuleCount={activeRuleCount}
        onSelectPanel={handleRailClick}
        onToggleGlobe={() => dispatch(toggleMapProjection())}
        onToggleLanguage={() => dispatch(toggleLanguage())}
      />

      <div
        className={cn(
          'absolute top-0 bottom-0 start-full z-[21] h-screen w-[288px] min-w-[288px] overflow-hidden border-e border-border bg-drawer shadow-[10px_0_32px_rgba(0,0,0,0.5)] rtl:shadow-[-10px_0_32px_rgba(0,0,0,0.5)] transition-all duration-250 ease-out',
          isDrawerOpen
            ? 'pointer-events-auto visible translate-x-0 opacity-100'
            : 'pointer-events-none invisible -translate-x-full opacity-0 rtl:translate-x-full'
        )}
      >
        {activePanel && (
          <div className="flex h-full w-full min-w-[288px] flex-col">
            <div className="flex items-center justify-between px-4 pt-4 pb-3">
              <h2 className="m-0 text-[1.05rem] font-semibold tracking-[-0.01em] text-foreground">
                {t(PANEL_TITLE_KEYS[activePanel])}
              </h2>
              <Button
                type="button"
                variant="secondary"
                size="icon-xs"
                className="size-7 rounded-full border-white/6 bg-surface-elevated text-muted-foreground hover:bg-[#353942] hover:text-white"
                onClick={() => onPanelChange(null)}
                title={t('sidebar.closePanel')}
                aria-label={t('sidebar.closePanel')}
              >
                <X size={16} />
              </Button>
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
