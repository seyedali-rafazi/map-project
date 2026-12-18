import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Input } from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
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
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1.5">
        <Input
          type="text"
          placeholder={t('mapTools.basemap.searchOsm')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-7.5 flex-1 px-2.5 text-[0.78rem]"
        />
        <Button
          type="button"
          variant="secondary"
          size="xs"
          className="h-7.5 whitespace-nowrap px-2.5 text-[0.72rem]"
          onClick={() => onSetAllLayers(!allVisible)}
        >
          {allVisible
            ? t('mapTools.common.hideAll')
            : t('mapTools.common.showAll')}
        </Button>
      </div>

      <div className="thin-scrollbar flex max-h-[240px] flex-col gap-1.5 overflow-y-auto">
        {filteredItems.length === 0 ? (
          <div className="py-3 text-center text-[0.78rem] text-muted-foreground">
            {t('mapTools.basemap.noMatchingLayers', { query })}
          </div>
        ) : (
          filteredItems.map((item) => {
            const isVisible = layersState[item.key] !== false
            return (
              <div
                key={item.key}
                onClick={() => onToggleLayer(item.key)}
                className={cn(
                  'flex cursor-pointer items-center justify-between rounded-lg border px-2 py-1.5 transition-all',
                  isDark ? 'border-white/12' : 'border-black/10',
                  isVisible &&
                    (isDark
                      ? 'border-blue-500/50 bg-blue-500/12'
                      : 'border-blue-600/40 bg-blue-600/5')
                )}
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span
                    className={cn(
                      'truncate text-[0.8rem]',
                      isVisible
                        ? 'font-semibold text-foreground'
                        : 'font-medium text-muted-foreground'
                    )}
                  >
                    {item.name}
                  </span>
                  <span className="text-[0.68rem] text-muted-foreground">
                    {item.source}
                  </span>
                </div>

                <span
                  className="ms-2 inline-flex shrink-0 items-center"
                  style={{
                    color: isVisible ? activeAccentColor : undefined,
                  }}
                >
                  {isVisible ? (
                    <EyeIcon size={16} />
                  ) : (
                    <EyeOffIcon size={16} className="text-muted-foreground" />
                  )}
                </span>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
