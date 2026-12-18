import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import { isDarkColor } from '@/shared/utils/color'
import { useMapInstance } from '../../core/MapInstanceContext'
import { useAccordionContext } from '../context/AccordionContext'
import type { ControlMargin, ControlPosition } from '../types/mapTools.types'
import { MapControlBox } from './MapControlBox'

export interface MapButtonProps {
  icon?: ReactNode
  children?: ReactNode
  tooltip?: string
  title?: string
  label?: string
  active?: boolean
  disabled?: boolean
  onClick?: (
    e: MouseEvent<HTMLButtonElement>,
    map: MapLibreMap | null
  ) => void
  position?: ControlPosition
  margin?: ControlMargin
  backgroundColor?: string
  color?: string
  size?: number
  badge?: ReactNode
  style?: CSSProperties
  className?: string
  id?: string
}

export function MapButton({
  icon,
  children,
  tooltip,
  title,
  label,
  active = false,
  disabled = false,
  onClick,
  position,
  margin,
  backgroundColor,
  color,
  size,
  badge,
  style,
  className = '',
  id,
}: MapButtonProps) {
  const { isInAccordion } = useAccordionContext()
  const map = useMapInstance()

  const isStandalone = Boolean(position) || !isInAccordion
  const isDark = isDarkColor(backgroundColor)
  const effectiveTooltip = tooltip || title || label

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (disabled) return
    onClick?.(e, map)
  }

  const buttonSize = size ?? (isStandalone ? 32 : 36)

  const rawButton = (
    <Button
      id={id}
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        'relative rounded-lg p-0 transition-all duration-150 hover:scale-105 active:scale-95',
        !active &&
          (isDark || isInAccordion
            ? 'text-slate-200 hover:bg-white/10 hover:text-[#2e90fa]'
            : 'text-slate-600 hover:bg-black/6 hover:text-primary'),
        active &&
          'bg-[#1d75d8] text-white shadow-[0_2px_10px_rgba(29,117,216,0.45)] hover:bg-[#1d75d8] hover:text-white',
        className
      )}
      style={{
        width: buttonSize,
        height: buttonSize,
        ...(color ? { color } : {}),
        ...(!isStandalone ? style : {}),
      }}
      onClick={handleClick}
      aria-label={effectiveTooltip}
      disabled={disabled}
    >
      {icon}
      {children}
      {label && !icon && !children && (
        <span className="text-xs font-semibold">{label}</span>
      )}
      {badge !== undefined && (
        <span className="pointer-events-none absolute top-0.5 right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-red-500 px-0.5 text-[0.62rem] leading-none font-bold text-white shadow-xs">
          {badge}
        </span>
      )}
    </Button>
  )

  const buttonElement = effectiveTooltip ? (
    <Tooltip>
      <TooltipTrigger asChild>{rawButton}</TooltipTrigger>
      <TooltipContent>{effectiveTooltip}</TooltipContent>
    </Tooltip>
  ) : (
    rawButton
  )

  if (isStandalone) {
    return (
      <MapControlBox position={position ?? 'bottom-right'} margin={margin}>
        <div
          className={cn(
            'flex w-fit flex-col items-center rounded-[10px] border p-1 shadow-[0_6px_20px_rgba(0,0,0,0.36)] backdrop-blur-xl',
            isDark
              ? 'border-white/14 text-slate-100'
              : 'border-white/45 bg-white/92 text-slate-900'
          )}
          style={{
            ...(backgroundColor ? { background: backgroundColor } : {}),
            ...style,
          }}
        >
          {buttonElement}
        </div>
      </MapControlBox>
    )
  }

  return buttonElement
}
