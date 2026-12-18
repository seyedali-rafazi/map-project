import { useEffect, type ReactNode } from 'react'
import { Direction } from 'radix-ui'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { selectLanguage } from '@/features/settings'
import { isRtlLanguage, syncAppLanguage } from '@/i18n'
import { queryClient } from '@/services/query/queryClient'
import { TooltipProvider } from '@/shared/components/ui'
import { persistor, store } from '../store'
import { useAppSelector } from '../store/hooks'

export interface AppProvidersProps {
  children: ReactNode
}

function LanguageAndDirectionShell({ children }: { children: ReactNode }) {
  const language = useAppSelector(selectLanguage)
  const dir = isRtlLanguage(language) ? 'rtl' : 'ltr'

  useEffect(() => {
    void syncAppLanguage(language)
  }, [language])

  return (
    <Direction.DirectionProvider dir={dir}>
      <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
    </Direction.DirectionProvider>
  )
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <Provider store={store}>
        <PersistGate
          loading={null}
          persistor={persistor}
          onBeforeLift={() => syncAppLanguage(store.getState().settings.language)}
        >
          <LanguageAndDirectionShell>{children}</LanguageAndDirectionShell>
        </PersistGate>
      </Provider>
      {import.meta.env.DEV && (
        <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
      )}
    </QueryClientProvider>
  )
}
