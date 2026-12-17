import { useState, type ReactNode } from 'react'
import {
  Plane,
  Building2,
  Ship,
  RadioTower,
  ChevronUp,
  ChevronDown,
  Languages,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { setLayerIconSize, toggleLayerLabels } from '../store/settingsSlice'
import { isRtlLanguage, setAppLanguage, type AppLanguage } from '../i18n'
import type { LayerCategory } from '../types/entities'

interface AccordionConfig {
  category: LayerCategory
  titleKey: string
  toggleLabelKey: string
  minSize: number
  maxSize: number
  icon: ReactNode
}

const LAYER_ACCORDIONS: AccordionConfig[] = [
  {
    category: 'aircrafts',
    titleKey: 'settings.layers.aircrafts.title',
    toggleLabelKey: 'settings.layers.aircrafts.toggleLabel',
    minSize: 16,
    maxSize: 56,
    icon: <Plane size={17} />,
  },
  {
    category: 'airports',
    titleKey: 'settings.layers.airports.title',
    toggleLabelKey: 'settings.layers.airports.toggleLabel',
    minSize: 16,
    maxSize: 48,
    icon: <Building2 size={17} />,
  },
  {
    category: 'ships',
    titleKey: 'settings.layers.ships.title',
    toggleLabelKey: 'settings.layers.ships.toggleLabel',
    minSize: 14,
    maxSize: 48,
    icon: <Ship size={17} />,
  },
  {
    category: 'maritimeTowers',
    titleKey: 'settings.layers.maritimeTowers.title',
    toggleLabelKey: 'settings.layers.maritimeTowers.toggleLabel',
    minSize: 14,
    maxSize: 48,
    icon: <RadioTower size={17} />,
  },
]

export default function SettingsPanel() {
  const { t, i18n } = useTranslation()
  const dispatch = useAppDispatch()
  const layerSettings = useAppSelector((state) => state.settings.layers)
  const isRtl = isRtlLanguage(i18n.language)
  const activeLang: AppLanguage = isRtl ? 'fa' : 'en'

  const [expandedMap, setExpandedMap] = useState<Record<LayerCategory, boolean>>({
    aircrafts: true,
    airports: false,
    ships: false,
    maritimeTowers: false,
  })

  const toggleAccordion = (category: LayerCategory) => {
    setExpandedMap((prev) => ({
      ...prev,
      [category]: !prev[category],
    }))
  }

  const sliderDirection = isRtl ? 'to left' : 'to right'

  return (
    <div className="drawer-body ase-settings-scroll">
      <div className="ase-settings-stack">
        {/* Language Switcher Card */}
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
          <div className="ase-lang-options" role="group" aria-label={t('settings.language.title')}>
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

        {/* Layer Display Accordions */}
        {LAYER_ACCORDIONS.map((item) => {
          const isOpen = expandedMap[item.category]
          const current = layerSettings[item.category]
          const progress =
            ((current.iconSize - item.minSize) / (item.maxSize - item.minSize)) *
            100

          return (
            <div key={item.category} className="ase-accordion-card">
              <button
                type="button"
                className="ase-accordion-header"
                onClick={() => toggleAccordion(item.category)}
                aria-expanded={isOpen}
              >
                <span className="ase-accordion-title-group">
                  <span className="ase-accordion-icon">{item.icon}</span>
                  <span className="ase-accordion-title">{t(item.titleKey)}</span>
                </span>
                <span className="ase-accordion-chevron">
                  {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </span>
              </button>

              {isOpen && (
                <div className="ase-accordion-body">
                  <div className="ase-slider-group">
                    <div className="ase-slider-label">
                      {t('settings.iconSize', { size: current.iconSize })}
                    </div>
                    <input
                      type="range"
                      min={item.minSize}
                      max={item.maxSize}
                      step={2}
                      value={current.iconSize}
                      onChange={(e) =>
                        dispatch(
                          setLayerIconSize({
                            category: item.category,
                            iconSize: Number(e.target.value),
                          })
                        )
                      }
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
                      aria-checked={current.showLabels}
                      className={`ase-pill-switch ${current.showLabels ? 'is-on' : ''}`}
                      onClick={() => dispatch(toggleLayerLabels(item.category))}
                    >
                      <span className="ase-pill-switch-thumb" />
                    </button>
                    <span className="ase-toggle-label">
                      {t(item.toggleLabelKey)}
                    </span>
                  </label>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
