import { Languages } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AppLanguage } from '@/i18n'
import { Button, Card } from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'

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
    <Card className="flex flex-col gap-2.5 px-3.5 py-3">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center text-primary">
            <Languages size={17} />
          </span>
          <span className="text-[0.88rem] font-medium text-foreground/95">
            {t('settings.language.title')}
          </span>
        </span>
      </div>
      <div
        className="grid grid-cols-2 gap-2"
        role="group"
        aria-label={t('settings.language.title')}
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn(
            'h-auto rounded-[10px] border-white/10 bg-white/[0.03] py-2 text-[0.8rem] font-medium text-[var(--rail-text)] hover:bg-white/[0.07] hover:text-slate-100',
            activeLang === 'en' &&
              'border-[var(--rail-accent-border)] bg-[var(--rail-accent-bg)] font-semibold text-[var(--rail-accent)] hover:bg-[var(--rail-accent-bg)] hover:text-[var(--rail-accent)]'
          )}
          onClick={() => onLanguageChange('en')}
          aria-pressed={activeLang === 'en'}
        >
          {t('settings.language.en')}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn(
            'h-auto rounded-[10px] border-white/10 bg-white/[0.03] py-2 text-[0.8rem] font-medium text-[var(--rail-text)] hover:bg-white/[0.07] hover:text-slate-100',
            activeLang === 'fa' &&
              'border-[var(--rail-accent-border)] bg-[var(--rail-accent-bg)] font-semibold text-[var(--rail-accent)] hover:bg-[var(--rail-accent-bg)] hover:text-[var(--rail-accent)]'
          )}
          onClick={() => onLanguageChange('fa')}
          aria-pressed={activeLang === 'fa'}
        >
          {t('settings.language.fa')}
        </Button>
      </div>
    </Card>
  )
}
