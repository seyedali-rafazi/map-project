import { useAppDispatch, useAppSelector } from '@/app/store/hooks'
import { Accordion } from '@/shared/components/ui'
import { LAYER_ACCORDIONS } from '../constants/settingsConfig'
import {
  selectCoordinateFormat,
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
  const viewportLoading = useAppSelector(selectViewportLoading)

  return (
    <div className="thin-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3.5 pt-1 pb-3.5 pe-2.5">
      <div className="flex flex-col gap-2.5">
        <LanguageCard
          activeLang={activeLang}
          onLanguageChange={(lang) => dispatch(setLanguage(lang))}
        />

        <MapDisplayCard
          coordinateFormat={coordinateFormat}
          showScaleBar={showScaleBar}
          showGraticule={showGraticule}
          viewportLoading={viewportLoading}
          onCoordinateFormatChange={(fmt) => dispatch(setCoordinateFormat(fmt))}
          onToggleScaleBar={() => dispatch(toggleScaleBar())}
          onToggleGraticule={() => dispatch(toggleGraticule())}
          onToggleViewportLoading={() => dispatch(toggleViewportLoading())}
        />

        <Accordion
          type="multiple"
          defaultValue={['aircrafts']}
          className="flex flex-col gap-2.5"
        >
          {LAYER_ACCORDIONS.map((item) => (
            <LayerAccordionCard
              key={item.category}
              config={item}
              settings={layerSettings[item.category]}
              onIconSizeChange={(iconSize) =>
                dispatch(setLayerIconSize({ category: item.category, iconSize }))
              }
              onToggleLabels={() => dispatch(toggleLayerLabels(item.category))}
            />
          ))}
        </Accordion>
      </div>
    </div>
  )
}

export default SettingsPanel
