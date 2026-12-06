import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from './Icons'
import { isDarkColor } from '../../utils/colorUtils'
import { useMapTool } from '../../context/MapToolContext'

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  maxWidth = 420,
  backgroundColor,
  style,
  className = '',
}: any) {
  const { modalBackground, modalStyle, themeColor } = useMapTool()
  const effectiveBg = backgroundColor ?? modalBackground ?? themeColor
  const isDark = isDarkColor(effectiveBg)

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div
      className="mlt-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={`mlt-modal ${isDark ? 'mlt-dark' : ''} ${className}`.trim()}
        style={{
          maxWidth,
          ...(effectiveBg ? { background: effectiveBg } : {}),
          ...modalStyle,
          ...style,
        }}
      >
        <div className="mlt-modal-header">
          <span>{title}</span>
          <button
            type="button"
            className="mlt-icon-btn"
            style={{ width: 28, height: 28 }}
            onClick={onClose}
            aria-label="Close modal"
          >
            <CloseIcon size={16} />
          </button>
        </div>

        <div className="mlt-modal-body">{children}</div>

        {footer && <div className="mlt-modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body
  )
}

export default Modal
