import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { isDarkColor } from '../../utils/colorUtils'
import { useMapTool } from '../../context/MapToolContext'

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
}: any) {
  const popoverRef = useRef(null)
  const { popoverBackground, popoverStyle, themeColor } = useMapTool()
  const effectiveBg = backgroundColor ?? popoverBackground ?? themeColor
  const isDark = isDarkColor(effectiveBg)

  useEffect(() => {
    if (!open || closeOnClickOutside === false) return

    const handleClickOutside = (e) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target) &&
        anchorEl &&
        !anchorEl.contains(e.target)
      ) {
        onClose()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open, anchorEl, onClose, closeOnClickOutside])

  if (!open || !anchorEl) return null

  const rect = anchorEl.getBoundingClientRect()
  const padding = 10

  let effectivePlacement = placement
  if (!effectivePlacement || effectivePlacement === 'auto') {
    const anchorCenter = rect.left + rect.width / 2
    effectivePlacement = anchorCenter < window.innerWidth / 2 ? 'right' : 'left'
  }

  let top = rect.top
  let left = rect.left

  switch (effectivePlacement) {
    case 'right':
      left = rect.right + padding
      top = rect.top
      break
    case 'bottom':
      left = rect.left + rect.width / 2 - width / 2
      top = rect.bottom + padding
      break
    case 'top':
      left = rect.left + rect.width / 2 - width / 2
      top = rect.top - padding
      break
    case 'left':
    default:
      left = rect.left - width - padding
      top = rect.top
      break
  }

  const estimatedHeight = 440
  let adjustedTop = top
  if (adjustedTop + estimatedHeight > window.innerHeight - padding) {
    adjustedTop = Math.max(padding, window.innerHeight - estimatedHeight - padding)
  }

  const clampedLeft = Math.max(
    padding,
    Math.min(window.innerWidth - width - padding, left)
  )
  const clampedTop = Math.max(
    padding,
    Math.min(window.innerHeight - 120, adjustedTop)
  )
  const maxAvailableHeight = Math.max(
    160,
    window.innerHeight - clampedTop - padding * 2
  )

  return createPortal(
    <div
      ref={popoverRef}
      className={`mlt-popover ${isDark ? 'mlt-dark' : ''} ${className}`.trim()}
      style={{
        position: 'fixed',
        top: clampedTop,
        left: clampedLeft,
        width,
        maxHeight: maxAvailableHeight,
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        overflow: 'hidden',
        ...(effectiveBg ? { background: effectiveBg } : {}),
        ...popoverStyle,
        ...style,
      }}
    >
      {children}
    </div>,
    document.body
  )
}

export default Popover
