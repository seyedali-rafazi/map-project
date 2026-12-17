import { useEffect, type ReactNode } from 'react'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { selectLanguage } from '../../features/settings'
import { syncAppLanguage } from '../../i18n'
import { queryClient } from '../../services/query/queryClient'
import { persistor, store } from '../store'
import { useAppSelector } from '../store/hooks'

export interface AppProvidersProps {
  children: ReactNode
}

function LanguageSync() {
  const language = useAppSelector(selectLanguage)

  useEffect(() => {
    void syncAppLanguage(language)
  }, [language])

  return null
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
          <LanguageSync />
          {children}
        </PersistGate>
      </Provider>
      {import.meta.env.DEV && (
        <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
      )}
    </QueryClientProvider>
  )
}
