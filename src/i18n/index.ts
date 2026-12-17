import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import fa from './locales/fa.json'

export type AppLanguage = 'en' | 'fa'

const STORAGE_KEY = 'mapstack.language'

export function isRtlLanguage(lang: string): boolean {
  return lang === 'fa' || lang.startsWith('fa-')
}

function getInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en'
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'fa' || saved === 'en') {
      return saved
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return 'en'
}

export function applyDocumentLanguage(lang: string) {
  if (typeof document === 'undefined') return
  const normalized: AppLanguage = isRtlLanguage(lang) ? 'fa' : 'en'
  document.documentElement.lang = normalized
  document.documentElement.dir = normalized === 'fa' ? 'rtl' : 'ltr'
}

const initialLanguage = getInitialLanguage()

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    fa: { translation: fa },
  },
  lng: initialLanguage,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
})

applyDocumentLanguage(initialLanguage)

i18n.on('languageChanged', (nextLang) => {
  const normalized: AppLanguage = isRtlLanguage(nextLang) ? 'fa' : 'en'
  applyDocumentLanguage(normalized)
  try {
    window.localStorage.setItem(STORAGE_KEY, normalized)
  } catch {
    // Ignore storage access errors
  }
})

export function toggleAppLanguage(): Promise<void> {
  const next: AppLanguage = isRtlLanguage(i18n.language) ? 'en' : 'fa'
  return i18n.changeLanguage(next).then(() => undefined)
}

export function setAppLanguage(lang: AppLanguage): Promise<void> {
  return i18n.changeLanguage(lang).then(() => undefined)
}

export default i18n
