import { ChevronDown, ChevronUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { LayerAccordionConfig } from '../constants/settingsConfig'
import type { LayerDisplaySettings } from '../store/settings.types'

export interface LayerAccordionCardProps {
  config: LayerAccordionConfig
  settings: LayerDisplaySettings
  isOpen: boolean
  sliderDirection: 'to left' | 'to right'
  onToggleOpen: () => void
  onIconSizeChange: (iconSize: number) => void
  onToggleLabels: () => void
}

export function LayerAccordionCard({
  config,
  settings,
  isOpen,
  sliderDirection,
  onToggleOpen,
  onIconSizeChange,
  onToggleLabels,
}: LayerAccordionCardProps) {
  const { t } = useTranslation()
  const progress =
    ((settings.iconSize - config.minSize) / (config.maxSize - config.minSize)) *
    100

  return (
    <div className="ase-accordion-card">
      <button
        type="button"
        className="ase-accordion-header"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
      >
        <span className="ase-accordion-title-group">
          <span className="ase-accordion-icon">{config.icon}</span>
          <span className="ase-accordion-title">{t(config.titleKey)}</span>
        </span>
        <span className="ase-accordion-chevron">
          {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </span>
      </button>

      {isOpen && (
        <div className="ase-accordion-body">
          <div className="ase-slider-group">
            <div className="ase-slider-label">
              {t('settings.iconSize', { size: settings.iconSize })}
            </div>
            <input
              type="range"
              min={config.minSize}
              max={config.maxSize}
              step={2}
              value={settings.iconSize}
              onChange={(e) => onIconSizeChange(Number(e.target.value))}
              className="ase-range-slider"
              style={{
                background: `linear-gradient(${sliderDirection}, #38a1f3 0%, #38a1f3 ${progress}%, rgba(56, 161, 243, 0.28) ${progress}%, rgba(56, 161, 243, 0.28) 100%)`,
              }}
            />
          </div>

          <label className="ase-toggle-row">
            <button
              type="button"
              role="switch"
              aria-checked={settings.showLabels}
              className={`ase-pill-switch ${settings.showLabels ? 'is-on' : ''}`}
              onClick={onToggleLabels}
            >
              <span className="ase-pill-switch-thumb" />
            </button>
            <span className="ase-toggle-label">{t(config.toggleLabelKey)}</span>
          </label>
        </div>
      )}
    </div>
  )
}
