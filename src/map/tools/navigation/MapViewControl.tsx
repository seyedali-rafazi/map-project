import { useEffect, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Keyboard } from 'lucide-react'
import { toast } from '@/shared/components/ui/Toast'
import { cn } from '@/shared/lib/utils'
import { isDarkColor } from '@/shared/utils/color'
import { FullscreenExitIcon, FullscreenIcon } from '../ui/Icons'
import { ToolIconButton } from '../ui/ToolIconButton'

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
      className={cn(
        'flex w-fit flex-col items-center gap-[3px] rounded-[10px] border p-1 backdrop-blur-xl',
        isDark
          ? 'border-white/14 text-slate-100 shadow-[0_6px_20px_rgba(0,0,0,0.36)]'
          : 'border-white/45 bg-white/92 text-slate-900 shadow-[0_8px_30px_rgba(0,0,0,0.14)]',
        className
      )}
      style={{
        ...(backgroundColor ? { background: backgroundColor } : {}),
        ...style,
      }}
    >
      {onOpenShortcuts && (
        <ToolIconButton
          compact
          light={!isDark}
          tooltipSide="left"
          onClick={onOpenShortcuts}
          tooltip={t('mapTools.viewControl.keyboardShortcuts')}
        >
          <Keyboard size={16} />
        </ToolIconButton>
      )}
      <ToolIconButton
        compact
        light={!isDark}
        tooltipSide="left"
        active={isFullscreen}
        onClick={toggleFullscreen}
        tooltip={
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
      </ToolIconButton>
    </div>
  )
}
