import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppDispatch, useAppSelector } from '../../../app/store/hooks'
import { isRtlLanguage, type AppLanguage } from '../../../i18n'
import type { LayerCategory } from '../../../shared/types/entities'
import { LAYER_ACCORDIONS } from '../constants/settingsConfig'
import { selectLayerDisplaySettings } from '../store/settingsSelectors'
import { setLayerIconSize, toggleLayerLabels } from '../store/settingsSlice'
import { LanguageCard } from './LanguageCard'
import { LayerAccordionCard } from './LayerAccordionCard'

export function SettingsPanel() {
  const { i18n } = useTranslation()
  const dispatch = useAppDispatch()
  const layerSettings = useAppSelector(selectLayerDisplaySettings)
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
        <LanguageCard activeLang={activeLang} />

        {LAYER_ACCORDIONS.map((item) => (
          <LayerAccordionCard
            key={item.category}
            config={item}
            settings={layerSettings[item.category]}
            isOpen={expandedMap[item.category]}
            sliderDirection={sliderDirection}
            onToggleOpen={() => toggleAccordion(item.category)}
            onIconSizeChange={(iconSize) =>
              dispatch(setLayerIconSize({ category: item.category, iconSize }))
            }
            onToggleLabels={() => dispatch(toggleLayerLabels(item.category))}
          />
        ))}
      </div>
    </div>
  )
}

export default SettingsPanel
