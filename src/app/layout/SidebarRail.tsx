import {
  Globe,
  Home,
  Languages,
  Layers,
  Settings,
  SlidersHorizontal,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  Separator,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'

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

interface RailButtonProps {
  active?: boolean
  tooltip: string
  label: string
  ariaCurrent?: 'page'
  ariaPressed?: boolean
  onClick: () => void
  children: React.ReactNode
}

function RailButton({
  active = false,
  tooltip,
  label,
  ariaCurrent,
  ariaPressed,
  onClick,
  children,
}: RailButtonProps) {
  return (
    <div className="relative flex w-full items-center justify-center">
      {active && (
        <span
          aria-hidden="true"
          className="absolute start-0 top-1/2 h-7 w-1 -translate-y-1/2 rounded-e bg-[var(--rail-accent)] shadow-[0_0_10px_rgba(56,161,243,0.45)]"
        />
      )}
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={onClick}
            aria-current={ariaCurrent}
            aria-pressed={ariaPressed}
            className={cn(
              'flex min-h-16 w-[68px] flex-col items-center justify-center gap-1.5 rounded-[22px] border border-transparent px-1 py-2.5 text-[var(--rail-text)] transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
              !active &&
                'hover:border-white/10 hover:bg-white/[0.045] hover:text-slate-100',
              active &&
                'border-[var(--rail-accent-border)] bg-[var(--rail-accent-bg)] text-[var(--rail-accent)] shadow-[inset_0_0_18px_rgba(56,161,243,0.08)]'
            )}
          >
            {children}
            <span
              className={cn(
                'whitespace-nowrap text-center text-[0.72rem] leading-tight font-medium tracking-[0.01em] rtl:text-[0.74rem] rtl:tracking-normal',
                active && 'font-semibold'
              )}
            >
              {label}
            </span>
          </button>
        </TooltipTrigger>
        <TooltipContent side="right">{tooltip}</TooltipContent>
      </Tooltip>
    </div>
  )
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
    <nav
      className="no-scrollbar relative z-[22] flex h-screen w-[84px] min-w-[84px] flex-col items-center overflow-x-hidden overflow-y-auto border-e border-border bg-rail pt-4 pb-4.5 select-none"
      aria-label={t('sidebar.primaryRailAriaLabel')}
    >
      {/* PAGES Section */}
      <div className="flex w-full flex-col items-center gap-2">
        <span className="mb-1 px-1 text-center text-[0.625rem] leading-tight font-bold tracking-[0.11em] text-gray-500 uppercase rtl:text-[0.68rem] rtl:tracking-normal">
          {t('sidebar.sections.pages')}
        </span>

        <RailButton
          active={!isDrawerOpen}
          tooltip={t('sidebar.tooltips.home')}
          label={t('sidebar.items.home')}
          ariaCurrent={!isDrawerOpen ? 'page' : undefined}
          onClick={() => onSelectPanel('home')}
        >
          <Home size={22} strokeWidth={1.85} />
        </RailButton>
      </div>

      <Separator className="my-3 w-12 bg-white/8" />

      {/* MAP Section */}
      <div className="flex w-full flex-col items-center gap-2">
        <span className="mb-1 px-1 text-center text-[0.625rem] leading-tight font-bold tracking-[0.11em] text-gray-500 uppercase rtl:text-[0.68rem] rtl:tracking-normal">
          {t('sidebar.sections.map')}
        </span>

        <RailButton
          active={activePanel === 'layers'}
          tooltip={t('sidebar.tooltips.layers')}
          label={t('sidebar.items.layers')}
          ariaPressed={activePanel === 'layers'}
          onClick={() => onSelectPanel('layers')}
        >
          <div className="relative inline-flex items-center justify-center">
            <Layers size={22} strokeWidth={1.85} />
            {activeCategoryCount > 0 && (
              <span className="absolute -top-1.5 -end-[9px] inline-flex h-4 min-w-4 items-center justify-center rounded-full border-[1.5px] border-rail bg-[#38a1f3] px-1 text-[0.58rem] leading-none font-bold text-white">
                {activeCategoryCount}
              </span>
            )}
          </div>
        </RailButton>

        <RailButton
          active={activePanel === 'filter'}
          tooltip={t('sidebar.tooltips.filter')}
          label={t('sidebar.items.filter')}
          ariaPressed={activePanel === 'filter'}
          onClick={() => onSelectPanel('filter')}
        >
          <div className="relative inline-flex items-center justify-center">
            <SlidersHorizontal size={22} strokeWidth={1.85} />
            {(isFilterActive || activeRuleCount > 0) && (
              <span
                className={cn(
                  'absolute -top-1.5 -end-[9px] inline-flex h-4 min-w-4 items-center justify-center rounded-full border-[1.5px] border-rail px-1 text-[0.58rem] leading-none font-bold text-white',
                  isFilterActive ? 'bg-emerald-500' : 'bg-[#38a1f3]'
                )}
              >
                {activeRuleCount > 0 ? activeRuleCount : '●'}
              </span>
            )}
          </div>
        </RailButton>

        <RailButton
          active={isGlobeMode}
          tooltip={
            isGlobeMode
              ? t('sidebar.tooltips.globeTo2d')
              : t('sidebar.tooltips.globeTo3d')
          }
          label={t('sidebar.items.globe')}
          ariaPressed={isGlobeMode}
          onClick={onToggleGlobe}
        >
          <div className="relative inline-flex items-center justify-center">
            <Globe size={22} strokeWidth={1.85} />
            {isGlobeMode && (
              <span className="latin-digits absolute -top-1.5 -end-[9px] inline-flex h-4 min-w-4 items-center justify-center rounded-full border-[1.5px] border-rail bg-sky-600 px-1 text-[0.52rem] leading-none font-bold tracking-[0.02em] text-white">
                {t('sidebar.badges.globe3d')}
              </span>
            )}
          </div>
        </RailButton>
      </div>

      <div className="min-h-3 flex-1" aria-hidden="true" />
      <Separator className="my-3 w-12 bg-white/8" />

      {/* ACCOUNT / PREFERENCES Section */}
      <div className="flex w-full flex-col items-center gap-2">
        <span className="mb-1 px-1 text-center text-[0.625rem] leading-tight font-bold tracking-[0.11em] text-gray-500 uppercase rtl:text-[0.68rem] rtl:tracking-normal">
          {t('sidebar.sections.account')}
        </span>

        <RailButton
          tooltip={t('sidebar.tooltips.switchLanguage')}
          label={t('sidebar.items.switchLanguage')}
          onClick={onToggleLanguage}
        >
          <Languages size={22} strokeWidth={1.85} />
        </RailButton>

        <RailButton
          active={activePanel === 'settings'}
          tooltip={t('sidebar.tooltips.setting')}
          label={t('sidebar.items.setting')}
          ariaPressed={activePanel === 'settings'}
          onClick={() => onSelectPanel('settings')}
        >
          <Settings size={22} strokeWidth={1.85} />
        </RailButton>
      </div>
    </nav>
  )
}
