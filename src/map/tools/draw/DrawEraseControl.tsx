import { useDrawLayers } from '../context/DrawLayersContext'
import type { ToolItemConfig } from '../types/mapTools.types'
import { EraserIcon } from '../ui/Icons'

export function DrawEraseControl(_props?: { config?: ToolItemConfig }) {
  const { drawnLayers, isEraserMode, toggleEraserMode } = useDrawLayers()

  return (
    <button
      type="button"
      className={`mlt-icon-btn ${isEraserMode ? 'mlt-icon-btn-active' : ''}`}
      onClick={toggleEraserMode}
      title={
        isEraserMode
          ? 'Eraser Tool Active (Click any shape to delete it)'
          : `Erase Shapes (${drawnLayers.length} drawn)`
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
