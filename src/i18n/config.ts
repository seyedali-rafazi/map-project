import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import enTranslation from './locales/en/translation.json'
import faTranslation from './locales/fa/translation.json'

export type AppLanguage = 'en' | 'fa'

export function isRtlLanguage(lang: string): boolean {
  return lang === 'fa' || lang.startsWith('fa-')
}

export function applyDocumentLanguage(lang: string): void {
  if (typeof document === 'undefined') return
  const normalized: AppLanguage = isRtlLanguage(lang) ? 'fa' : 'en'
  document.documentElement.lang = normalized
  document.documentElement.dir = normalized === 'fa' ? 'rtl' : 'ltr'
}

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: enTranslation },
    fa: { translation: faTranslation },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
})

applyDocumentLanguage('en')

i18n.on('languageChanged', (nextLang) => {
  applyDocumentLanguage(nextLang)
})

export function syncAppLanguage(lang: AppLanguage): Promise<void> {
  const normalized: AppLanguage = isRtlLanguage(lang) ? 'fa' : 'en'
  applyDocumentLanguage(normalized)
  if (i18n.language === normalized) {
    return Promise.resolve()
  }
  return i18n.changeLanguage(normalized).then(() => undefined)
}

export default i18n
