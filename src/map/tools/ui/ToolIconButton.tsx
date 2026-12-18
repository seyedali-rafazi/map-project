import * as React from 'react'
import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'

export interface ToolIconButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  active?: boolean
  dangerActive?: boolean
  tooltip?: string
  tooltipSide?: 'top' | 'right' | 'bottom' | 'left'
  compact?: boolean
  light?: boolean
}

export const ToolIconButton = React.forwardRef<
  HTMLButtonElement,
  ToolIconButtonProps
>(
  (
    {
      active = false,
      dangerActive = false,
      tooltip,
      tooltipSide = 'left',
      compact = false,
      light = false,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const btn = (
      <Button
        ref={ref}
        type="button"
        variant="ghost"
        size="icon"
        aria-label={props['aria-label'] ?? tooltip}
        className={cn(
          'relative rounded-lg p-0 transition-all duration-150 hover:scale-105 active:scale-95',
          compact ? 'size-8' : 'size-9',
          !active &&
            (light
              ? 'text-slate-600 hover:bg-black/6 hover:text-primary'
              : 'text-slate-200 hover:bg-white/10 hover:text-[#2e90fa]'),
          active &&
            !dangerActive &&
            'bg-[#1d75d8] text-white shadow-[0_2px_10px_rgba(29,117,216,0.45)] hover:bg-[#1d75d8] hover:text-white',
          active &&
            dangerActive &&
            'border border-red-500/40 bg-red-500/20 text-red-400 hover:bg-red-500/20 hover:text-red-400',
          className
        )}
        {...props}
      >
        {children}
      </Button>
    )

    if (!tooltip) return btn

    return (
      <Tooltip>
        <TooltipTrigger asChild>{btn}</TooltipTrigger>
        <TooltipContent side={tooltipSide}>{tooltip}</TooltipContent>
      </Tooltip>
    )
  }
)
ToolIconButton.displayName = 'ToolIconButton'
