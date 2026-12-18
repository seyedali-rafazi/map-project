import { useState, type MouseEvent } from 'react'
import type { LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, Checkbox, Separator } from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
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
import { ToolIconButton } from '../ui/ToolIconButton'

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
      <ToolIconButton
        active={open}
        style={{ width: buttonSize, height: buttonSize }}
        onClick={handleClick}
        tooltip={t('mapTools.layerVisibility.tooltip')}
      >
        {allVisible ? <EyeIcon size={18} /> : <EyeOffIcon size={18} />}
      </ToolIconButton>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        width={250}
      >
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[0.9rem] font-bold">
              {t('mapTools.layerVisibility.title')}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={() => setAllVisibility(!allVisible)}
            >
              {allVisible
                ? t('mapTools.common.hideAll')
                : t('mapTools.common.showAll')}
            </Button>
          </div>

          <Separator className="bg-border" />

          <div className="flex flex-col gap-1">
            {LAYER_ITEMS.map((item) => {
              const Icon = item.icon
              const isVisible = visibility[item.id] ?? true

              return (
                <div
                  key={item.id}
                  className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 transition-colors hover:bg-white/6"
                  onClick={() => toggleToolVisibility(item.id)}
                >
                  <div className="flex items-center gap-2">
                    <Icon
                      size={16}
                      className={cn(
                        isVisible ? 'text-blue-500' : 'text-muted-foreground'
                      )}
                    />
                    <span
                      className={cn(
                        'text-[0.82rem]',
                        isVisible ? 'text-foreground' : 'text-muted-foreground'
                      )}
                    >
                      {t(item.labelKey)}
                    </span>
                  </div>
                  <Checkbox
                    checked={isVisible}
                    onCheckedChange={() => toggleToolVisibility(item.id)}
                    onClick={(e) => e.stopPropagation()}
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
