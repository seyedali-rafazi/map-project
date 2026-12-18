import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Button,
  Separator,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import { isDarkColor } from '@/shared/utils/color'
import { AccordionContextProvider } from '../context/AccordionContext'
import { useAccordionGroupItem } from '../context/AccordionGroupContext'
import { ArrowUpIcon } from './Icons'

export interface ExpandableBoxProps {
  children?: ReactNode
  accordionText: string
  accordionIcon?: ReactNode
  id?: string
  tooltip?: string
  footer?: ReactNode
  backgroundColor?: string
  style?: CSSProperties
  className?: string
}

export function ExpandableBox({
  children,
  accordionText,
  accordionIcon,
  id,
  tooltip,
  footer,
  backgroundColor,
  style,
  className = '',
}: ExpandableBoxProps) {
  const { t } = useTranslation()
  const effectiveId = id ?? accordionText
  const { expanded, setExpanded } = useAccordionGroupItem(effectiveId)
  const isDark = isDarkColor(backgroundColor)

  const containerStyle: CSSProperties = {
    ...(backgroundColor ? { background: backgroundColor } : {}),
    ...style,
  }

  const tooltipText =
    tooltip || t('mapTools.accordions.toolsTooltip', { name: accordionText })

  return (
    <div
      className={cn(
        'flex w-12 flex-col items-center overflow-hidden rounded-[10px] border backdrop-blur-md transition-all duration-300',
        isDark
          ? 'border-white/14 text-slate-100 shadow-[0_6px_20px_rgba(0,0,0,0.36)] hover:shadow-[0_10px_30px_rgba(0,0,0,0.42)]'
          : 'border-white/45 bg-white/92 text-slate-900 shadow-[0_8px_30px_rgba(0,0,0,0.14)]',
        expanded &&
          (isDark
            ? 'border-[#2e90fa]/45 shadow-[0_10px_28px_rgba(0,0,0,0.45)]'
            : 'border-[#2e90fa]/40 shadow-[0_12px_36px_rgba(0,0,0,0.28)]'),
        className
      )}
      style={containerStyle}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className={cn(
              'flex h-12 min-h-12 w-12 shrink-0 flex-col items-center justify-center gap-0.5 rounded-[10px] border-0 bg-transparent transition-all duration-200 outline-none active:scale-95',
              !expanded &&
                (isDark
                  ? 'text-slate-200 hover:bg-white/8 hover:text-white'
                  : 'text-slate-500 hover:bg-black/5 hover:text-slate-900'),
              expanded &&
                (isDark
                  ? 'bg-[#2e90fa]/14 text-[#2e90fa] hover:bg-[#2e90fa]/14 hover:text-[#2e90fa]'
                  : 'bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary')
            )}
            onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}
          >
            {accordionIcon}
            <span className="text-[0.54rem] leading-none font-bold tracking-[0.5px] uppercase">
              {accordionText}
            </span>
          </button>
        </TooltipTrigger>
        <TooltipContent side="left">{tooltipText}</TooltipContent>
      </Tooltip>

      <div
        className={cn(
          'grid w-full transition-all duration-300 ease-out',
          expanded
            ? 'pointer-events-auto visible grid-rows-[1fr] opacity-100'
            : 'pointer-events-none invisible grid-rows-[0fr] opacity-0'
        )}
        aria-hidden={!expanded}
      >
        <div
          className={cn(
            'flex flex-col items-center gap-1.5 overflow-hidden px-1 transition-all duration-300',
            expanded ? 'translate-y-0 py-1.5' : '-translate-y-2 py-0'
          )}
        >
          <AccordionContextProvider
            value={{
              isInAccordion: true,
              accordionId: effectiveId,
              backgroundColor,
              isDark,
            }}
          >
            {children}
          </AccordionContextProvider>

          <Separator
            className={cn('my-1 w-3/5', isDark ? 'bg-white/12' : 'bg-black/8')}
          />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="size-7 text-slate-300 transition-transform hover:-translate-y-0.5 hover:bg-primary/15 hover:text-[#38a1f3]"
                onClick={() => setExpanded(false)}
                tabIndex={expanded ? 0 : -1}
              >
                <ArrowUpIcon size={14} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="left">
              {t('mapTools.common.collapse')}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {footer && (
        <div className="flex w-full justify-center p-1">{footer}</div>
      )}
    </div>
  )
}
