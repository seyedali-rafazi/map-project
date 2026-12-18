import { useTranslation } from 'react-i18next'
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Label,
  Slider,
  Switch,
} from '@/shared/components/ui'
import type { LayerAccordionConfig } from '../constants/settingsConfig'
import type { LayerDisplaySettings } from '../store/settings.types'

export interface LayerAccordionCardProps {
  config: LayerAccordionConfig
  settings: LayerDisplaySettings
  onIconSizeChange: (iconSize: number) => void
  onToggleLabels: () => void
}

export function LayerAccordionCard({
  config,
  settings,
  onIconSizeChange,
  onToggleLabels,
}: LayerAccordionCardProps) {
  const { t } = useTranslation()

  return (
    <AccordionItem value={config.category}>
      <AccordionTrigger>
        <span className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center text-primary">
            {config.icon}
          </span>
          <span>{t(config.titleKey)}</span>
        </span>
      </AccordionTrigger>

      <AccordionContent>
        <div className="flex flex-col gap-2.5">
          <span className="text-[0.8rem] text-foreground/60">
            {t('settings.iconSize', { size: settings.iconSize })}
          </span>
          <Slider
            min={config.minSize}
            max={config.maxSize}
            step={2}
            value={[settings.iconSize]}
            onValueChange={([val]) => {
              if (val !== undefined) onIconSizeChange(val)
            }}
          />
        </div>

        <Label className="flex cursor-pointer items-center gap-3">
          <Switch
            checked={settings.showLabels}
            onCheckedChange={onToggleLabels}
          />
          <span className="text-[0.84rem] font-normal text-foreground/92">
            {t(config.toggleLabelKey)}
          </span>
        </Label>
      </AccordionContent>
    </AccordionItem>
  )
}
