import { useState, type MouseEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLayerVisibility } from '../context/LayerVisibilityContext'
import type { VisibilityToolKey } from '../types/mapTools.types'
import {
  CircleIcon,
  EyeIcon,
  EyeOffIcon,
  FreehandIcon,
  ImageIcon,
  LineIcon,
  PinIcon,
  PolygonIcon,
  RectangleIcon,
  RulerIcon,
  SplitIcon,
} from '../ui/Icons'
import { Popover } from '../ui/Popover'

interface VisibilityLayerItem {
  id: VisibilityToolKey
  labelKey: string
  icon: LucideIcon
}

const LAYER_ITEMS: VisibilityLayerItem[] = [
  { id: 'marker', labelKey: 'mapTools.layerVisibility.items.marker', icon: PinIcon },
  { id: 'line', labelKey: 'mapTools.layerVisibility.items.line', icon: LineIcon },
  { id: 'polygon', labelKey: 'mapTools.layerVisibility.items.polygon', icon: PolygonIcon },
  { id: 'circle', labelKey: 'mapTools.layerVisibility.items.circle', icon: CircleIcon },
  { id: 'rectangle', labelKey: 'mapTools.layerVisibility.items.rectangle', icon: RectangleIcon },
  { id: 'freedraw', labelKey: 'mapTools.layerVisibility.items.freedraw', icon: FreehandIcon },
  { id: 'intersection', labelKey: 'mapTools.layerVisibility.items.intersection', icon: SplitIcon },
  { id: 'ruler', labelKey: 'mapTools.layerVisibility.items.ruler', icon: RulerIcon },
  { id: 'overlay', labelKey: 'mapTools.layerVisibility.items.overlay', icon: ImageIcon },
]

export interface LayerVisibilityControlProps {
  buttonSize?: number
}

export function LayerVisibilityControl({
  buttonSize = 36,
}: LayerVisibilityControlProps) {
  const { t } = useTranslation()
  const { visibility, toggleToolVisibility, setAllVisibility } =
    useLayerVisibility()
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(anchorEl ? null : e.currentTarget)
  }

  const open = Boolean(anchorEl)
  const allVisible = Object.values(visibility).every(Boolean)

  return (
    <>
      <button
        type="button"
        className={`mlt-icon-btn ${open ? 'mlt-icon-btn-active' : ''}`}
        style={{ width: buttonSize, height: buttonSize }}
        onClick={handleClick}
        title={t('mapTools.layerVisibility.tooltip')}
      >
        {allVisible ? <EyeIcon size={18} /> : <EyeOffIcon size={18} />}
      </button>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        width={250}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
              {t('mapTools.layerVisibility.title')}
            </span>
            <button
              type="button"
              className="mlt-btn mlt-btn-secondary"
              onClick={() => setAllVisibility(!allVisible)}
              style={{ fontSize: '0.7rem', padding: '2px 6px' }}
            >
              {allVisible
                ? t('mapTools.common.hideAll')
                : t('mapTools.common.showAll')}
            </button>
          </div>

          <div className="mlt-popover-divider" />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {LAYER_ITEMS.map((item) => {
              const Icon = item.icon
              const isVisible = visibility[item.id] ?? true

              return (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '6px 8px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                  }}
                  onClick={() => toggleToolVisibility(item.id)}
                >
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                  >
                    <Icon
                      size={16}
                      style={{
                        color: isVisible ? '#2563eb' : 'var(--mlt-text-muted)',
                      }}
                    />
                    <span
                      style={{
                        fontSize: '0.82rem',
                        color: isVisible
                          ? 'var(--mlt-text)'
                          : 'var(--mlt-text-muted)',
                      }}
                    >
                      {t(item.labelKey)}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={isVisible}
                    onChange={() => {}}
                    style={{ cursor: 'pointer', accentColor: '#2563eb' }}
                  />
                </div>
              )
            })}
          </div>
        </div>
      </Popover>
    </>
  )
}
