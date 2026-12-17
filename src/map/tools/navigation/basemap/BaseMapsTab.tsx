import { useTranslation } from 'react-i18next'
import type { BasemapLayerOption } from '../../../overlays/basemapConfig'
import { MAX_BRIGHTNESS, MIN_BRIGHTNESS } from '../../../overlays/brightnessLayer'
import { CheckIcon, LayersIcon } from '../../ui/Icons'
import {
  BrightSunIcon,
  DayNightPreviewSvg,
  DimSunIcon,
} from './BasemapPreviewIcons'

export interface BaseMapsTabProps {
  layers: BasemapLayerOption[]
  activeLayerId: string | null
  isDark: boolean
  activeAccentColor: string
  showBrightnessControl: boolean
  activeBrightness: number
  showDayNightControl: boolean
  activeDayNight: boolean
  onSelectLayer: (layer: BasemapLayerOption) => void
  onBrightnessChange: (value: number) => void
  onToggleDayNight: () => void
}

export function BaseMapsTab({
  layers,
  activeLayerId,
  isDark,
  activeAccentColor,
  showBrightnessControl,
  activeBrightness,
  showDayNightControl,
  activeDayNight,
  onSelectLayer,
  onBrightnessChange,
  onToggleDayNight,
}: BaseMapsTabProps) {
  const { t } = useTranslation()
  const brightnessProgress =
    ((activeBrightness - MIN_BRIGHTNESS) / (MAX_BRIGHTNESS - MIN_BRIGHTNESS)) *
    100

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns:
            layers.length === 3 ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)',
          gap: '7px',
        }}
      >
        {layers.map((l) => {
          const isCurrent = l.id === activeLayerId
          const isDarkCard =
            l.id.toLowerCase().includes('dark') ||
            l.id.toLowerCase().includes('blueprint')

          return (
            <div
              key={l.id}
              className={`mlt-basemap-card ${isCurrent ? 'active' : ''}`}
              onClick={() => onSelectLayer(l)}
              style={{
                position: 'relative',
                borderRadius: '8px',
                padding: '6px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
                border: isCurrent
                  ? '2px solid #2563eb'
                  : '1px solid var(--mlt-border)',
                backgroundColor: isCurrent
                  ? 'rgba(37, 99, 235, 0.08)'
                  : 'rgba(0, 0, 0, 0.02)',
                transition: 'all 0.15s ease',
                boxShadow: isCurrent
                  ? '0 2px 8px rgba(37, 99, 235, 0.15)'
                  : 'none',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: 46,
                  borderRadius: '5px',
                  background: l.thumbnail
                    ? `url(${l.thumbnail}) center/cover no-repeat`
                    : l.previewBg
                      ? l.previewBg
                      : isDarkCard
                        ? 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)'
                        : 'linear-gradient(135deg, #e2e8f0 0%, #f8fafc 100%)',
                  position: 'relative',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1px solid rgba(0,0,0,0.06)',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    opacity: 0.2,
                    backgroundImage:
                      'linear-gradient(to right, #888 1px, transparent 1px), linear-gradient(to bottom, #888 1px, transparent 1px)',
                    backgroundSize: '12px 12px',
                  }}
                />
                {l.icon ?? (
                  <LayersIcon
                    size={16}
                    style={{
                      color: isDarkCard ? '#94a3b8' : '#64748b',
                      position: 'relative',
                    }}
                  />
                )}

                {isCurrent && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      backgroundColor: '#2563eb',
                      borderRadius: '50%',
                      width: 15,
                      height: 15,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff',
                    }}
                  >
                    <CheckIcon size={9} strokeWidth={3} />
                  </div>
                )}
              </div>

              <div
                style={{
                  fontSize: '0.73rem',
                  fontWeight: isCurrent ? 700 : 500,
                  color: isCurrent ? activeAccentColor : 'var(--mlt-text)',
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {l.name}
              </div>
            </div>
          )
        })}
      </div>

      {showBrightnessControl && (
        <>
          <div className="mlt-popover-divider" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  color: 'var(--mlt-text)',
                }}
              >
                {t('mapTools.basemap.brightness')}
              </span>
              <button
                type="button"
                onClick={() => onBrightnessChange(MAX_BRIGHTNESS)}
                title={
                  activeBrightness < MAX_BRIGHTNESS
                    ? t('mapTools.basemap.resetBrightness')
                    : t('mapTools.basemap.mapBrightness')
                }
                style={{
                  border: 'none',
                  background: 'transparent',
                  padding: '1px 4px',
                  borderRadius: '4px',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                  color:
                    activeBrightness < MAX_BRIGHTNESS
                      ? '#f5b400'
                      : 'var(--mlt-text-muted)',
                  cursor:
                    activeBrightness < MAX_BRIGHTNESS ? 'pointer' : 'default',
                }}
              >
                {activeBrightness}%
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                type="button"
                className="mlt-brightness-icon-btn"
                onClick={() =>
                  onBrightnessChange(
                    Math.max(MIN_BRIGHTNESS, activeBrightness - 15)
                  )
                }
                title={t('mapTools.basemap.darkerMap')}
                aria-label={t('mapTools.basemap.decreaseBrightness')}
              >
                <DimSunIcon size={18} />
              </button>

              <input
                type="range"
                min={MIN_BRIGHTNESS}
                max={MAX_BRIGHTNESS}
                step={1}
                value={activeBrightness}
                onChange={(e) => onBrightnessChange(Number(e.target.value))}
                className="mlt-brightness-slider"
                aria-label={t('mapTools.basemap.mapBrightness')}
                style={{
                  background: `linear-gradient(to right, #f5b400 0%, #f5b400 ${brightnessProgress}%, ${
                    isDark ? 'rgba(255, 255, 255, 0.22)' : '#9ca3af'
                  } ${brightnessProgress}%, ${
                    isDark ? 'rgba(255, 255, 255, 0.22)' : '#9ca3af'
                  } 100%)`,
                }}
              />

              <button
                type="button"
                className="mlt-brightness-icon-btn"
                onClick={() => onBrightnessChange(MAX_BRIGHTNESS)}
                title={t('mapTools.basemap.fullBrightness')}
                aria-label={t('mapTools.basemap.resetFullBrightness')}
              >
                <BrightSunIcon size={18} />
              </button>
            </div>
          </div>
        </>
      )}

      {showDayNightControl && (
        <>
          <div className="mlt-popover-divider" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'var(--mlt-text-muted)',
              }}
            >
              {t('mapTools.basemap.dayNightHeading')}
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button
                type="button"
                className={`mlt-daynight-card ${activeDayNight ? 'is-on' : ''}`}
                onClick={onToggleDayNight}
                aria-pressed={activeDayNight}
                title={
                  activeDayNight
                    ? t('mapTools.basemap.dayNightOn')
                    : t('mapTools.basemap.dayNightOff')
                }
              >
                <span className="mlt-daynight-preview">
                  <DayNightPreviewSvg enabled={activeDayNight} />
                </span>
                <span className="mlt-daynight-status">
                  {activeDayNight
                    ? t('mapTools.common.on')
                    : t('mapTools.common.off')}
                </span>
              </button>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  minWidth: 0,
                }}
              >
                <span
                  style={{
                    fontSize: '0.78rem',
                    lineHeight: 1.4,
                    color: 'var(--mlt-text-secondary)',
                  }}
                >
                  {t('mapTools.basemap.dayNightDesc')}
                </span>
                {activeDayNight && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '0.68rem',
                      fontWeight: 600,
                      color: '#f5b400',
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: '#f5b400',
                        flexShrink: 0,
                      }}
                    />
                    {t('mapTools.basemap.liveUtc')}
                  </span>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
