import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { OsmLayerItem } from '../../types/mapTools.types'
import { EyeIcon, EyeOffIcon } from '../../ui/Icons'

export interface OsmLayersTabProps {
  items: OsmLayerItem[]
  layersState: Record<string, boolean>
  allVisible: boolean
  isDark: boolean
  activeAccentColor: string
  onToggleLayer: (key: string) => void
  onSetAllLayers: (visible: boolean) => void
}

export function OsmLayersTab({
  items,
  layersState,
  allVisible,
  isDark,
  activeAccentColor,
  onToggleLayer,
  onSetAllLayers,
}: OsmLayersTabProps) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q)
    )
  }, [items, query])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <input
          type="text"
          className="mlt-input"
          placeholder={t('mapTools.basemap.searchOsm')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ flex: 1, padding: '5px 9px', fontSize: '0.78rem' }}
        />
        <button
          type="button"
          className="mlt-btn mlt-btn-secondary"
          onClick={() => onSetAllLayers(!allVisible)}
          style={{ fontSize: '0.72rem', padding: '5px 8px', whiteSpace: 'nowrap' }}
        >
          {allVisible
            ? t('mapTools.common.hideAll')
            : t('mapTools.common.showAll')}
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '5px',
          maxHeight: 240,
          overflowY: 'auto',
        }}
      >
        {filteredItems.length === 0 ? (
          <div
            style={{
              fontSize: '0.78rem',
              color: 'var(--mlt-text-muted)',
              textAlign: 'center',
              padding: '12px 0',
            }}
          >
            {t('mapTools.basemap.noMatchingLayers', { query })}
          </div>
        ) : (
          filteredItems.map((item) => {
            const isVisible = layersState[item.key] !== false
            return (
              <div
                key={item.key}
                onClick={() => onToggleLayer(item.key)}
                className={`mlt-overlay-row ${isVisible ? 'active' : ''}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '6px 8px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  border: isVisible
                    ? '1px solid rgba(37, 99, 235, 0.4)'
                    : '1px solid var(--mlt-border)',
                  backgroundColor: isVisible
                    ? 'rgba(37, 99, 235, 0.05)'
                    : 'transparent',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1px',
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: isVisible ? 600 : 500,
                      color: isVisible
                        ? 'var(--mlt-text)'
                        : 'var(--mlt-text-muted)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.name}
                  </span>
                  <span
                    style={{
                      fontSize: '0.68rem',
                      color: isDark
                        ? 'rgba(226, 232, 240, 0.72)'
                        : 'var(--mlt-text-muted)',
                    }}
                  >
                    {item.source}
                  </span>
                </div>

                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    color: isVisible ? activeAccentColor : 'var(--mlt-text-muted)',
                    flexShrink: 0,
                    marginLeft: '8px',
                  }}
                >
                  {isVisible ? <EyeIcon size={16} /> : <EyeOffIcon size={16} />}
                </span>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
