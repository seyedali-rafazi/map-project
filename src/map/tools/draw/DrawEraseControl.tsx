import { useTranslation } from 'react-i18next'
import { useDrawLayers } from '../context/DrawLayersContext'
import type { ToolItemConfig } from '../types/mapTools.types'
import { EraserIcon } from '../ui/Icons'
import { ToolIconButton } from '../ui/ToolIconButton'

export function DrawEraseControl(_props?: { config?: ToolItemConfig }) {
  const { t } = useTranslation()
  const { drawnLayers, isEraserMode, toggleEraserMode } = useDrawLayers()

  return (
    <ToolIconButton
      active={isEraserMode}
      dangerActive
      onClick={toggleEraserMode}
      tooltip={
        isEraserMode
          ? t('mapTools.eraser.active')
          : t('mapTools.eraser.idle', { count: drawnLayers.length })
      }
    >
      <EraserIcon size={18} />
    </ToolIconButton>
  )
}
