import { useState, type ReactNode } from 'react'
import {
  Plane,
  Building2,
  Ship,
  RadioTower,
  ChevronUp,
  ChevronDown,
} from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { setLayerIconSize, toggleLayerLabels } from '../store/settingsSlice'
import type { LayerCategory } from '../types/entities'

interface AccordionConfig {
  category: LayerCategory
  title: string
  toggleLabel: string
  minSize: number
  maxSize: number
  icon: ReactNode
}

const LAYER_ACCORDIONS: AccordionConfig[] = [
  {
    category: 'aircrafts',
    title: 'Airplane Settings',
    toggleLabel: 'Show altitude labels',
    minSize: 16,
    maxSize: 56,
    icon: <Plane size={17} />,
  },
  {
    category: 'airports',
    title: 'Airport Settings',
    toggleLabel: 'Show IATA labels',
    minSize: 16,
    maxSize: 48,
    icon: <Building2 size={17} />,
  },
  {
    category: 'ships',
    title: 'Ship Settings',
    toggleLabel: 'Show vessel labels',
    minSize: 14,
    maxSize: 48,
    icon: <Ship size={17} />,
  },
  {
    category: 'maritimeTowers',
    title: 'Tower Settings',
    toggleLabel: 'Show station labels',
    minSize: 14,
    maxSize: 48,
    icon: <RadioTower size={17} />,
  },
]

export default function SettingsPanel() {
  const dispatch = useAppDispatch()
  const layerSettings = useAppSelector((state) => state.settings.layers)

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

  return (
    <div className="drawer-body ase-settings-scroll">
      <div className="ase-settings-stack">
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
                  <span className="ase-accordion-title">{item.title}</span>
                </span>
                <span className="ase-accordion-chevron">
                  {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </span>
              </button>

              {isOpen && (
                <div className="ase-accordion-body">
                  <div className="ase-slider-group">
                    <div className="ase-slider-label">
                      Icon size: {current.iconSize}px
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
                        background: `linear-gradient(to right, #1976d2 0%, #1976d2 ${progress}%, rgba(25, 118, 210, 0.28) ${progress}%, rgba(25, 118, 210, 0.28) 100%)`,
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
                    <span className="ase-toggle-label">{item.toggleLabel}</span>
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
