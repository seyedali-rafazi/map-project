import { useState } from 'react'
import { useAppDispatch, useAppSelector } from '../../../app/store/hooks'
import { isRtlLanguage } from '../../../i18n'
import type { LayerCategory } from '../../../shared/types/entities'
import { LAYER_ACCORDIONS } from '../constants/settingsConfig'
import {
  selectCoordinateFormat,
  selectEnableClustering,
  selectLanguage,
  selectLayerDisplaySettings,
  selectShowGraticule,
  selectShowScaleBar,
  selectViewportLoading,
} from '../store/settingsSelectors'
import {
  setCoordinateFormat,
  setLanguage,
  setLayerIconSize,
  toggleClustering,
  toggleGraticule,
  toggleLayerLabels,
  toggleScaleBar,
  toggleViewportLoading,
} from '../store/settingsSlice'
import { LanguageCard } from './LanguageCard'
import { LayerAccordionCard } from './LayerAccordionCard'
import { MapDisplayCard } from './MapDisplayCard'

export function SettingsPanel() {
  const dispatch = useAppDispatch()
  const activeLang = useAppSelector(selectLanguage)
  const layerSettings = useAppSelector(selectLayerDisplaySettings)
  const coordinateFormat = useAppSelector(selectCoordinateFormat)
  const showScaleBar = useAppSelector(selectShowScaleBar)
  const showGraticule = useAppSelector(selectShowGraticule)
  const enableClustering = useAppSelector(selectEnableClustering)
  const viewportLoading = useAppSelector(selectViewportLoading)
  const isRtl = isRtlLanguage(activeLang)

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
        <LanguageCard
          activeLang={activeLang}
          onLanguageChange={(lang) => dispatch(setLanguage(lang))}
        />

        <MapDisplayCard
          coordinateFormat={coordinateFormat}
          showScaleBar={showScaleBar}
          showGraticule={showGraticule}
          enableClustering={enableClustering}
          viewportLoading={viewportLoading}
          onCoordinateFormatChange={(fmt) => dispatch(setCoordinateFormat(fmt))}
          onToggleScaleBar={() => dispatch(toggleScaleBar())}
          onToggleGraticule={() => dispatch(toggleGraticule())}
          onToggleClustering={() => dispatch(toggleClustering())}
          onToggleViewportLoading={() => dispatch(toggleViewportLoading())}
        />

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
