import { useEffect, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { isDarkColor } from '../../../shared/utils/color'
import { useMapTool } from '../context/MapToolContext'
import { CloseIcon } from './Icons'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  children?: ReactNode
  footer?: ReactNode
  maxWidth?: number | string
  backgroundColor?: string
  style?: CSSProperties
  className?: string
}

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
}: ModalProps) {
  const { t } = useTranslation()
  const { modalBackground, modalStyle, themeColor } = useMapTool()
  const effectiveBg = backgroundColor ?? modalBackground ?? themeColor
  const isDark = isDarkColor(effectiveBg)

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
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
            aria-label={t('mapTools.common.closeModal')}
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
