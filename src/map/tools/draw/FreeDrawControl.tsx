import { useTranslation } from 'react-i18next'
import { Button, Label, Slider } from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import { useMapTool } from '../context/MapToolContext'
import { ExtraActionButtons } from '../ui/ExtraActionButtons'
import { FreehandIcon, TrashIcon } from '../ui/Icons'
import { Popover } from '../ui/Popover'
import { ToolIconButton } from '../ui/ToolIconButton'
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
  const { t } = useTranslation()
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
      <ToolIconButton
        active={isDrawingMode}
        onClick={(e) => {
          if (!isDrawingMode) {
            setIsDrawingMode(true)
            setSettingsAnchor(e.currentTarget)
          } else {
            setIsDrawingMode(false)
            setSettingsAnchor(null)
          }
        }}
        tooltip={
          isDrawingMode
            ? t('mapTools.freedraw.activeTooltip')
            : t('mapTools.freedraw.idleTooltip')
        }
      >
        <FreehandIcon size={18} />
      </ToolIconButton>

      <Popover
        open={Boolean(settingsAnchor)}
        anchorEl={settingsAnchor}
        onClose={() => setSettingsAnchor(null)}
        width={240}
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[0.9rem] font-bold">
              {t('mapTools.freedraw.brushSettings')}
            </span>
            <div
              className="rounded-full border-2 border-black/15"
              style={{
                width: Math.min(24, Math.max(10, lineWidth * 1.5)),
                height: Math.min(24, Math.max(10, lineWidth * 1.5)),
                backgroundColor: lineColor,
                boxShadow: `0 0 8px ${lineColor}66`,
              }}
              title={t('mapTools.freedraw.strokePreview')}
            />
          </div>

          <div className="flex items-center gap-1.5">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setLineColor(c)}
                className={cn(
                  'size-[22px] rounded-full p-0 transition-transform hover:scale-110',
                  lineColor === c
                    ? 'border-2 border-white ring-2 ring-sky-400'
                    : 'border border-black/15'
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>{t('mapTools.freedraw.customColor')}</Label>
            <input
              type="color"
              className="h-9 w-full cursor-pointer rounded-lg border border-white/15 bg-white/10 p-0.5"
              value={lineColor}
              onChange={(e) => setLineColor(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex justify-between">
              <Label>{t('mapTools.freedraw.strokeWidth')}</Label>
              <span className="text-xs font-semibold tabular-nums">
                {lineWidth}px
              </span>
            </div>
            <Slider
              min={1}
              max={20}
              step={1}
              value={[lineWidth]}
              onValueChange={([val]) => {
                if (val !== undefined) setLineWidth(val)
              }}
            />
          </div>

          <div className="mt-1 flex gap-2">
            <Button
              type="button"
              variant="destructive-ghost"
              size="sm"
              className="flex-1"
              onClick={clearAllFreeDraw}
            >
              <TrashIcon size={13} /> {t('mapTools.common.clear')}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setSettingsAnchor(null)}
            >
              {t('mapTools.common.done')}
            </Button>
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
