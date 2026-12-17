import { useTranslation } from 'react-i18next'
import { Modal } from '../ui/Modal'

export interface KeyboardShortcutsModalProps {
  open: boolean
  onClose: () => void
}

interface ShortcutRow {
  keys: string[]
  labelKey: string
}

const SHORTCUT_GROUPS: Array<{ titleKey: string; items: ShortcutRow[] }> = [
  {
    titleKey: 'shortcuts.groups.navigation',
    items: [
      { keys: ['+'], labelKey: 'shortcuts.items.zoomIn' },
      { keys: ['-'], labelKey: 'shortcuts.items.zoomOut' },
      { keys: ['H', '0'], labelKey: 'shortcuts.items.home' },
      { keys: ['N'], labelKey: 'shortcuts.items.resetNorth' },
      { keys: ['F'], labelKey: 'shortcuts.items.fullscreen' },
    ],
  },
  {
    titleKey: 'shortcuts.groups.display',
    items: [
      { keys: ['G'], labelKey: 'shortcuts.items.graticule' },
      { keys: ['C'], labelKey: 'shortcuts.items.coordFormat' },
      { keys: ['B'], labelKey: 'shortcuts.items.theme' },
      { keys: ['3'], labelKey: 'shortcuts.items.projection' },
      { keys: ['L'], labelKey: 'shortcuts.items.dayNight' },
      { keys: ['P'], labelKey: 'shortcuts.items.print' },
    ],
  },
  {
    titleKey: 'shortcuts.groups.panels',
    items: [
      { keys: ['1'], labelKey: 'shortcuts.items.layersPanel' },
      { keys: ['2'], labelKey: 'shortcuts.items.filterPanel' },
      { keys: ['4'], labelKey: 'shortcuts.items.settingsPanel' },
      { keys: ['Esc'], labelKey: 'shortcuts.items.escape' },
      { keys: ['?'], labelKey: 'shortcuts.items.help' },
    ],
  },
]

export function KeyboardShortcutsModal({
  open,
  onClose,
}: KeyboardShortcutsModalProps) {
  const { t } = useTranslation()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('shortcuts.title')}
      maxWidth={460}
      footer={
        <button
          type="button"
          className="mlt-btn mlt-btn-primary"
          onClick={onClose}
        >
          {t('mapTools.common.close')}
        </button>
      }
    >
      <div
        style={{
          fontSize: '0.78rem',
          color: 'var(--mlt-text-muted)',
          marginTop: -6,
        }}
      >
        {t('shortcuts.subtitle')}
      </div>

      <div className="mlt-shortcuts-groups">
        {SHORTCUT_GROUPS.map((group) => (
          <div key={group.titleKey} className="mlt-shortcuts-group">
            <div className="mlt-shortcuts-group-title">{t(group.titleKey)}</div>
            <div className="mlt-shortcuts-list">
              {group.items.map((item) => (
                <div key={item.labelKey} className="mlt-shortcut-row">
                  <span className="mlt-shortcut-desc">{t(item.labelKey)}</span>
                  <span className="mlt-shortcut-keys">
                    {item.keys.map((k) => (
                      <kbd key={k} className="mlt-kbd">
                        {k}
                      </kbd>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  )
}
