import { SlidersHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  COORDINATE_FORMATS,
  type CoordinateFormat,
} from '../../../map/utils/coordinateFormats'

export interface MapDisplayCardProps {
  coordinateFormat: CoordinateFormat
  showScaleBar: boolean
  showGraticule: boolean
  enableClustering: boolean
  viewportLoading: boolean
  onCoordinateFormatChange: (fmt: CoordinateFormat) => void
  onToggleScaleBar: () => void
  onToggleGraticule: () => void
  onToggleClustering: () => void
  onToggleViewportLoading: () => void
}

export function MapDisplayCard({
  coordinateFormat,
  showScaleBar,
  showGraticule,
  enableClustering,
  viewportLoading,
  onCoordinateFormatChange,
  onToggleScaleBar,
  onToggleGraticule,
  onToggleClustering,
  onToggleViewportLoading,
}: MapDisplayCardProps) {
  const { t } = useTranslation()

  const toggleRows = [
    {
      id: 'scaleBar',
      label: t('settings.mapDisplay.scaleBar'),
      checked: showScaleBar,
      onToggle: onToggleScaleBar,
    },
    {
      id: 'graticule',
      label: t('settings.mapDisplay.graticule'),
      checked: showGraticule,
      onToggle: onToggleGraticule,
    },
    {
      id: 'clustering',
      label: t('settings.mapDisplay.clustering'),
      checked: enableClustering,
      onToggle: onToggleClustering,
    },
    {
      id: 'viewportLoading',
      label: t('settings.mapDisplay.viewportLoading'),
      checked: viewportLoading,
      onToggle: onToggleViewportLoading,
    },
  ]

  return (
    <div className="ase-accordion-card ase-lang-card">
      <div className="ase-lang-header">
        <span className="ase-accordion-title-group">
          <span className="ase-accordion-icon">
            <SlidersHorizontal size={17} />
          </span>
          <span className="ase-accordion-title">
            {t('settings.mapDisplay.title')}
          </span>
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="drawer-switch-text" style={{ fontSize: '0.75rem' }}>
            {t('settings.mapDisplay.coordinateFormat')}
          </span>
          <div
            className="ase-lang-options"
            style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}
            role="group"
            aria-label={t('settings.mapDisplay.coordinateFormat')}
          >
            {COORDINATE_FORMATS.map((fmt) => (
              <button
                key={fmt}
                type="button"
                className={`ase-lang-option ${coordinateFormat === fmt ? 'is-active' : ''}`}
                onClick={() => onCoordinateFormatChange(fmt)}
                aria-pressed={coordinateFormat === fmt}
                style={{ fontSize: '0.72rem', padding: '6px 4px' }}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {toggleRows.map((row) => (
            <label
              key={row.id}
              className="drawer-switch-label"
              style={{ justifyContent: 'space-between', width: '100%' }}
            >
              <span className="drawer-switch-text">{row.label}</span>
              <button
                type="button"
                role="switch"
                aria-checked={row.checked}
                className={`drawer-switch ${row.checked ? 'is-on' : ''}`}
                onClick={row.onToggle}
              >
                <span className="drawer-switch-thumb" />
              </button>
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}
