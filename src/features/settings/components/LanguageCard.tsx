import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AppLanguage } from '../../../i18n'

export interface LanguageCardProps {
  activeLang: AppLanguage
  onLanguageChange: (lang: AppLanguage) => void
}

export function LanguageCard({
  activeLang,
  onLanguageChange,
}: LanguageCardProps) {
  const { t } = useTranslation()

  return (
    <div className="ase-accordion-card ase-lang-card">
      <div className="ase-lang-header">
        <span className="ase-accordion-title-group">
          <span className="ase-accordion-icon">
            <Languages size={17} />
          </span>
          <span className="ase-accordion-title">
            {t('settings.language.title')}
          </span>
        </span>
      </div>
      <div
        className="ase-lang-options"
        role="group"
        aria-label={t('settings.language.title')}
      >
        <button
          type="button"
          className={`ase-lang-option ${activeLang === 'en' ? 'is-active' : ''}`}
          onClick={() => onLanguageChange('en')}
          aria-pressed={activeLang === 'en'}
        >
          {t('settings.language.en')}
        </button>
        <button
          type="button"
          className={`ase-lang-option ${activeLang === 'fa' ? 'is-active' : ''}`}
          onClick={() => onLanguageChange('fa')}
          aria-pressed={activeLang === 'fa'}
        >
          {t('settings.language.fa')}
        </button>
      </div>
    </div>
  )
}
