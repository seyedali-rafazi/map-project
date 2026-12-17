import { useMapTool } from '../context/MapToolContext'
import { ExtraActionButtons } from '../ui/ExtraActionButtons'
import { FreehandIcon, TrashIcon } from '../ui/Icons'
import { Popover } from '../ui/Popover'
import type { DrawControlProps } from './DrawCircleControl'
import { useFreeDraw } from './useFreeDraw'

const PRESET_COLORS = [
  '#ff2d55',
  '#007aff',
  '#34c759',
  '#ff9500',
  '#af52de',
  '#1c1c1e',
] as const

export function FreeDrawControl({
  config,
  extraActions: propExtraActions,
}: DrawControlProps) {
  const { extraActions: contextExtraActions } = useMapTool()
  const mergedActions =
    propExtraActions || config?.extraActions || contextExtraActions

  const {
    map,
    isDrawingMode,
    setIsDrawingMode,
    lineColor,
    setLineColor,
    lineWidth,
    setLineWidth,
    settingsAnchor,
    setSettingsAnchor,
    featuresRef,
    clearAllFreeDraw,
  } = useFreeDraw()

  return (
    <>
      <button
        type="button"
        className={`mlt-icon-btn ${isDrawingMode ? 'mlt-icon-btn-active' : ''}`}
        onClick={(e) => {
          if (!isDrawingMode) {
            setIsDrawingMode(true)
            setSettingsAnchor(e.currentTarget)
          } else {
            setIsDrawingMode(false)
            setSettingsAnchor(null)
          }
        }}
        title={
          isDrawingMode
            ? 'Freehand Pen active (click to turn off)'
            : 'Freehand Pen Draw'
        }
      >
        <FreehandIcon size={18} />
      </button>

      <Popover
        open={Boolean(settingsAnchor)}
        anchorEl={settingsAnchor}
        onClose={() => setSettingsAnchor(null)}
        width={240}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
              Brush Settings
            </span>
            <div
              style={{
                width: Math.min(24, Math.max(10, lineWidth * 1.5)),
                height: Math.min(24, Math.max(10, lineWidth * 1.5)),
                borderRadius: '50%',
                backgroundColor: lineColor,
                border: '2px solid rgba(0,0,0,0.15)',
                boxShadow: `0 0 8px ${lineColor}66`,
              }}
              title="Stroke Preview"
            />
          </div>

          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setLineColor(c)}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  backgroundColor: c,
                  border:
                    lineColor === c
                      ? '2px solid #ffffff'
                      : '1px solid rgba(0,0,0,0.15)',
                  boxShadow:
                    lineColor === c
                      ? '0 0 0 2px var(--mlt-primary, #007aff)'
                      : 'none',
                  cursor: 'pointer',
                  padding: 0,
                }}
              />
            ))}
          </div>

          <div className="mlt-form-group">
            <label className="mlt-form-label">Custom Color</label>
            <input
              type="color"
              className="mlt-color-picker"
              value={lineColor}
              onChange={(e) => setLineColor(e.target.value)}
            />
          </div>

          <div className="mlt-form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <label className="mlt-form-label">Stroke Width</label>
              <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                {lineWidth}px
              </span>
            </div>
            <input
              type="range"
              className="mlt-slider"
              min={1}
              max={20}
              value={lineWidth}
              onChange={(e) => setLineWidth(Number(e.target.value))}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
            <button
              type="button"
              className="mlt-btn mlt-btn-danger"
              onClick={clearAllFreeDraw}
              style={{ fontSize: '0.75rem', padding: '5px 8px', flex: 1 }}
            >
              <TrashIcon size={13} /> Clear
            </button>
            <button
              type="button"
              className="mlt-btn mlt-btn-primary"
              onClick={() => setSettingsAnchor(null)}
              style={{ fontSize: '0.75rem', padding: '5px 12px' }}
            >
              Done
            </button>
          </div>

          <ExtraActionButtons
            actions={mergedActions}
            context={{
              tool: 'freedraw',
              feature: {
                type: 'FeatureCollection',
                features: featuresRef.current,
              },
              map,
              closeModal: () => setSettingsAnchor(null),
            }}
          />
        </div>
      </Popover>
    </>
  )
}
