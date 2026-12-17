import { useEffect, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Keyboard } from 'lucide-react'
import { toast } from '../../../shared/components/ui/Toast'
import { isDarkColor } from '../../../shared/utils/color'
import { FullscreenExitIcon, FullscreenIcon } from '../ui/Icons'

export interface MapViewControlProps {
  backgroundColor?: string
  style?: CSSProperties
  className?: string
  onOpenShortcuts?: () => void
}

export function MapViewControl({
  backgroundColor,
  style,
  className = '',
  onOpenShortcuts,
}: MapViewControlProps) {
  const { t } = useTranslation()
  const [isFullscreen, setIsFullscreen] = useState(false)
  const isDark = isDarkColor(backgroundColor)

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err: Error) => {
        toast.error(
          t('mapTools.viewControl.fullscreenError', { message: err.message })
        )
      })
    } else {
      document.exitFullscreen().catch((err: Error) => {
        toast.error(
          t('mapTools.viewControl.exitFullscreenError', {
            message: err.message,
          })
        )
      })
    }
  }

  return (
    <div
      className={`mlt-panel mlt-view-control ${isDark ? 'mlt-dark' : ''} ${className}`.trim()}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '4px',
        gap: '3px',
        width: 'fit-content',
        ...(backgroundColor ? { background: backgroundColor } : {}),
        ...style,
      }}
    >
      {onOpenShortcuts && (
        <button
          type="button"
          className="mlt-icon-btn"
          style={{ width: 32, height: 32 }}
          onClick={onOpenShortcuts}
          title={t('mapTools.viewControl.keyboardShortcuts')}
          aria-label={t('mapTools.viewControl.keyboardShortcuts')}
        >
          <Keyboard size={16} />
        </button>
      )}
      <button
        type="button"
        className={`mlt-icon-btn ${isFullscreen ? 'mlt-icon-btn-active' : ''}`}
        style={{ width: 32, height: 32 }}
        onClick={toggleFullscreen}
        title={
          isFullscreen
            ? t('mapTools.viewControl.exitFullscreen')
            : t('mapTools.viewControl.enterFullscreen')
        }
      >
        {isFullscreen ? (
          <FullscreenExitIcon size={16} />
        ) : (
          <FullscreenIcon size={16} />
        )}
      </button>
    </div>
  )
}
