import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { setAppLanguage, type AppLanguage } from '../../../i18n'

export interface LanguageCardProps {
  activeLang: AppLanguage
}

export function LanguageCard({ activeLang }: LanguageCardProps) {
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
          onClick={() => void setAppLanguage('en')}
          aria-pressed={activeLang === 'en'}
        >
          {t('settings.language.en')}
        </button>
        <button
          type="button"
          className={`ase-lang-option ${activeLang === 'fa' ? 'is-active' : ''}`}
          onClick={() => void setAppLanguage('fa')}
          aria-pressed={activeLang === 'fa'}
        >
          {t('settings.language.fa')}
        </button>
      </div>
    </div>
  )
}
