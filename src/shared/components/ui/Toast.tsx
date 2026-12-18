import { useTranslation } from 'react-i18next'
import {
  Toaster as SonnerToaster,
  toast,
  type ExternalToast,
  type ToasterProps as SonnerToasterProps,
} from 'sonner'
import { isRtlLanguage } from '@/i18n'

export type ToastOptions = ExternalToast

export interface AppToasterProps extends Omit<SonnerToasterProps, 'theme' | 'dir'> {
  isDark?: boolean
}

export { toast }

export function Toaster({
  isDark = true,
  position = 'top-center',
  duration = 3200,
  richColors = true,
  closeButton = true,
  offset = 16,
  toastOptions,
  ...rest
}: AppToasterProps) {
  const { i18n } = useTranslation()
  const dir = isRtlLanguage(i18n.language) ? 'rtl' : 'ltr'

  return (
    <SonnerToaster
      theme={isDark ? 'dark' : 'light'}
      dir={dir}
      position={position}
      duration={duration}
      richColors={richColors}
      closeButton={closeButton}
      offset={offset}
      toastOptions={{
        ...toastOptions,
        style: {
          fontFamily: dir === 'rtl' ? 'var(--font-fa-fd)' : 'var(--font-sans-stack)',
          ...toastOptions?.style,
        },
      }}
      {...rest}
    />
  )
}
