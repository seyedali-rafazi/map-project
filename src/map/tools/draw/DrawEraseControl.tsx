import { useTranslation } from 'react-i18next'
import { useDrawLayers } from '../context/DrawLayersContext'
import type { ToolItemConfig } from '../types/mapTools.types'
import { EraserIcon } from '../ui/Icons'

export function DrawEraseControl(_props?: { config?: ToolItemConfig }) {
  const { t } = useTranslation()
  const { drawnLayers, isEraserMode, toggleEraserMode } = useDrawLayers()

  return (
    <button
      type="button"
      className={`mlt-icon-btn ${isEraserMode ? 'mlt-icon-btn-active' : ''}`}
      onClick={toggleEraserMode}
      title={
        isEraserMode
          ? t('mapTools.eraser.active')
          : t('mapTools.eraser.idle', { count: drawnLayers.length })
      }
      style={
        isEraserMode
          ? {
              backgroundColor: 'rgba(255, 59, 48, 0.2)',
              color: 'var(--mlt-danger, #ff3b30)',
              borderColor: 'rgba(255, 59, 48, 0.4)',
            }
          : undefined
      }
    >
      <EraserIcon size={18} />
    </button>
  )
}
