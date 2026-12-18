import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import { isDarkColor } from '@/shared/utils/color'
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

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose()
      }}
    >
      <DialogContent
        hideCloseButton
        aria-describedby={undefined}
        className={cn(
          isDark
            ? 'dark border-white/18 text-white'
            : 'border-black/12 bg-white/95 text-slate-900',
          className
        )}
        style={{
          maxWidth,
          ...(effectiveBg ? { background: effectiveBg } : {}),
          ...modalStyle,
          ...style,
        }}
      >
        <DialogHeader className={cn(isDark ? 'border-white/12' : 'border-black/10')}>
          <DialogTitle>{title}</DialogTitle>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="size-7 text-muted-foreground hover:bg-white/12 hover:text-white"
            onClick={onClose}
            aria-label={t('mapTools.common.closeModal')}
          >
            <CloseIcon size={16} />
          </Button>
        </DialogHeader>

        <div className="thin-scrollbar flex flex-col gap-3.5 overflow-y-auto px-5 py-4">
          {children}
        </div>

        {footer && (
          <DialogFooter className={cn(isDark ? 'border-white/12' : 'border-black/10')}>
            {footer}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
