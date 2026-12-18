import { useTranslation } from 'react-i18next'
import { Button, Kbd } from '@/shared/components/ui'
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
        <Button type="button" onClick={onClose}>
          {t('mapTools.common.close')}
        </Button>
      }
    >
      <div className="-mt-1.5 text-[0.78rem] text-muted-foreground">
        {t('shortcuts.subtitle')}
      </div>

      <div className="flex flex-col gap-3.5">
        {SHORTCUT_GROUPS.map((group) => (
          <div key={group.titleKey} className="flex flex-col gap-1.5">
            <div className="text-[0.7rem] font-bold tracking-[0.05em] text-sky-400 uppercase">
              {t(group.titleKey)}
            </div>
            <div className="flex flex-col gap-1">
              {group.items.map((item) => (
                <div
                  key={item.labelKey}
                  className="flex items-center justify-between gap-2.5 rounded-[7px] bg-white/[0.05] px-2 py-1.5 text-[0.78rem]"
                >
                  <span className="text-foreground">{t(item.labelKey)}</span>
                  <span className="inline-flex shrink-0 items-center gap-1" dir="ltr">
                    {item.keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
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
