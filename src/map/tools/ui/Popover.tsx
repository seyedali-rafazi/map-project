import { useMemo, type CSSProperties, type ReactNode } from 'react'
import {
  Popover as RadixPopover,
  PopoverAnchor,
  PopoverContent,
} from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import { isDarkColor } from '@/shared/utils/color'
import { useMapTool } from '../context/MapToolContext'

export interface PopoverProps {
  open: boolean
  anchorEl: HTMLElement | null
  onClose: () => void
  children?: ReactNode
  width?: number
  backgroundColor?: string
  style?: CSSProperties
  className?: string
  placement?: 'auto' | 'left' | 'right' | 'top' | 'bottom'
  closeOnClickOutside?: boolean
}

export function Popover({
  open,
  anchorEl,
  onClose,
  children,
  width = 240,
  backgroundColor,
  style,
  className = '',
  placement = 'auto',
  closeOnClickOutside = true,
}: PopoverProps) {
  const { popoverBackground, popoverStyle, themeColor } = useMapTool()
  const effectiveBg = backgroundColor ?? popoverBackground ?? themeColor
  const isDark = isDarkColor(effectiveBg)

  const virtualRef = useMemo(
    () => ({ current: anchorEl }),
    [anchorEl]
  )

  if (!open || !anchorEl) return null

  let resolvedSide: 'left' | 'right' | 'top' | 'bottom' = 'left'
  if (placement && placement !== 'auto') {
    resolvedSide = placement
  } else {
    const rect = anchorEl.getBoundingClientRect()
    const anchorCenter = rect.left + rect.width / 2
    resolvedSide = anchorCenter < window.innerWidth / 2 ? 'right' : 'left'
  }

  return (
    <RadixPopover
      open={open}
      modal={false}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && closeOnClickOutside) {
          onClose()
        }
      }}
    >
      <PopoverAnchor virtualRef={virtualRef} />
      <PopoverContent
        side={resolvedSide}
        align="start"
        sideOffset={10}
        collisionPadding={10}
        onOpenAutoFocus={(e) => {
          if (!closeOnClickOutside) e.preventDefault()
        }}
        onPointerDownOutside={(e) => {
          if (!closeOnClickOutside) {
            e.preventDefault()
            return
          }
          const target = e.target as Node | null
          if (anchorEl && target && anchorEl.contains(target)) {
            e.preventDefault()
          }
        }}
        onInteractOutside={(e) => {
          if (!closeOnClickOutside) {
            e.preventDefault()
          }
        }}
        className={cn(
          isDark
            ? 'dark border-white/18 text-white'
            : 'border-black/12 bg-white/95 text-slate-900',
          className
        )}
        style={{
          width,
          ...(effectiveBg ? { background: effectiveBg } : {}),
          ...popoverStyle,
          ...style,
        }}
      >
        {children}
      </PopoverContent>
    </RadixPopover>
  )
}
