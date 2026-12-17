import { useTranslation } from 'react-i18next'
import type { MapOverlayDefinition } from '../../../layers/weather/weatherOverlays'

export interface OverlaysTabProps {
  overlays: MapOverlayDefinition[]
  activeOverlayIds: string[]
  overlayOpacities: Record<string, number>
  isDark: boolean
  onToggleOverlay: (ov: MapOverlayDefinition) => void
  onOpacityChange: (ovId: string, opacity: number) => void
}

export function OverlaysTab({
  overlays,
  activeOverlayIds,
  overlayOpacities,
  isDark,
  onToggleOverlay,
  onOpacityChange,
}: OverlaysTabProps) {
  const { t } = useTranslation()
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '7px',
        maxHeight: 340,
        overflowY: 'auto',
        paddingRight: '2px',
      }}
    >
      {overlays.map((ov) => {
        const isChecked = activeOverlayIds.includes(ov.id)
        const opacity = overlayOpacities[ov.id] ?? 1

        return (
          <div
            key={ov.id}
            className={`mlt-overlay-row ${isChecked ? 'active' : ''}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              padding: '8px',
              borderRadius: '8px',
              border: isChecked
                ? '1px solid rgba(37, 99, 235, 0.4)'
                : '1px solid var(--mlt-border)',
              backgroundColor: isChecked
                ? 'rgba(37, 99, 235, 0.04)'
                : 'transparent',
              transition: 'all 0.15s ease',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
              }}
              onClick={() => onToggleOverlay(ov)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {ov.icon}
                <div>
                  <div
                    style={{
                      fontSize: '0.82rem',
                      fontWeight: isChecked ? 600 : 500,
                      color: isChecked
                        ? isDark
                          ? '#f8fafc'
                          : '#2563eb'
                        : 'var(--mlt-text)',
                    }}
                  >
                    {ov.name}
                  </div>
                  {ov.description && (
                    <div
                      style={{
                        fontSize: '0.7rem',
                        color: isDark
                          ? 'rgba(226, 232, 240, 0.72)'
                          : 'var(--mlt-text-muted)',
                      }}
                    >
                      {ov.description}
                    </div>
                  )}
                </div>
              </div>

              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => {}}
                style={{
                  cursor: 'pointer',
                  accentColor: '#2563eb',
                  width: 16,
                  height: 16,
                }}
              />
            </div>

            {isChecked && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  paddingTop: '5px',
                  borderTop: '1px dashed var(--mlt-border)',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {Array.isArray(ov.legend) && ov.legend.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '6px',
                    }}
                  >
                    {ov.legend.map((stop, idx) => (
                      <span
                        key={`${ov.id}-leg-${idx}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.66rem',
                          color: isDark
                            ? 'rgba(226, 232, 240, 0.82)'
                            : 'var(--mlt-text-muted)',
                        }}
                      >
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '2px',
                            backgroundColor: stop.color,
                            border: '1px solid rgba(255,255,255,0.22)',
                            flexShrink: 0,
                          }}
                        />
                        {stop.label}
                      </span>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      color: 'var(--mlt-text-muted)',
                      minWidth: 42,
                    }}
                  >
                    {t('mapTools.common.opacityLabel')}
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={opacity}
                    onChange={(e) =>
                      onOpacityChange(ov.id, parseFloat(e.target.value))
                    }
                    style={{
                      flex: 1,
                      cursor: 'pointer',
                      accentColor: '#2563eb',
                      height: '4px',
                    }}
                  />
                  <span
                    style={{
                      fontSize: '0.7rem',
                      color: 'var(--mlt-text-muted)',
                      minWidth: 32,
                      textAlign: 'right',
                    }}
                  >
                    {Math.round(opacity * 100)}%
                  </span>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
