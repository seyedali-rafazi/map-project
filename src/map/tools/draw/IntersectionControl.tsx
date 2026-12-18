import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/components/ui'
import { toast } from '@/shared/components/ui/Toast'
import { cn } from '@/shared/lib/utils'
import { copyToClipboard } from '@/shared/utils/export'
import { useAccordionContext } from '../context/AccordionContext'
import { useMapTool } from '../context/MapToolContext'
import { ExtraActionButtons } from '../ui/ExtraActionButtons'
import {
  CheckIcon,
  CopyIcon,
  NavigationIcon,
  SplitIcon,
  TrashIcon,
} from '../ui/Icons'
import { Popover } from '../ui/Popover'
import { ToolIconButton } from '../ui/ToolIconButton'
import type { DrawControlProps } from './DrawCircleControl'
import { useIntersectionDraw } from './useIntersectionDraw'

export function IntersectionControl({
  config,
  extraActions: propExtraActions,
}: DrawControlProps) {
  const { t } = useTranslation()
  const { extraActions: contextExtraActions } = useMapTool()
  const { backgroundColor } = useAccordionContext()
  const mergedActions =
    propExtraActions || config?.extraActions || contextExtraActions

  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)

  useEffect(() => {
    if (buttonRef.current && !anchorEl) {
      setAnchorEl(buttonRef.current)
    }
  }, [anchorEl])

  const {
    map,
    isIntersectMode,
    setIsIntersectMode,
    intersections,
    hasEnoughPoints,
    totalLines,
    handleFinishDrawing,
    handleCancelLine,
    clearAll,
    zoomToPoint,
  } = useIntersectionDraw()

  return (
    <>
      <ToolIconButton
        ref={(el) => {
          buttonRef.current = el
          if (el && !anchorEl) setAnchorEl(el)
        }}
        active={isIntersectMode}
        onClick={(e) => {
          setAnchorEl(e.currentTarget)
          setIsIntersectMode(!isIntersectMode)
        }}
        tooltip={
          isIntersectMode
            ? t('mapTools.intersection.activeTooltip')
            : t('mapTools.intersection.idleTooltip')
        }
      >
        <SplitIcon size={18} />
      </ToolIconButton>

      {isIntersectMode && hasEnoughPoints && (
        <ToolIconButton
          compact
          onClick={handleFinishDrawing}
          tooltip={t('mapTools.intersection.finishTooltip')}
          className="bg-emerald-500 text-white shadow-[0_2px_6px_rgba(16,185,129,0.4)] hover:bg-emerald-600 hover:text-white"
        >
          <CheckIcon size={16} />
        </ToolIconButton>
      )}

      <Popover
        open={isIntersectMode}
        anchorEl={anchorEl || buttonRef.current}
        onClose={() => {}}
        width={255}
        backgroundColor={backgroundColor}
        closeOnClickOutside={false}
      >
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[0.88rem] font-bold">
              {t('mapTools.intersection.title')}
            </span>
            <div
              className={cn(
                'size-[9px] rounded-full',
                isIntersectMode
                  ? 'bg-emerald-500 shadow-[0_0_6px_#10b981]'
                  : 'bg-zinc-500'
              )}
              title={
                isIntersectMode
                  ? t('mapTools.common.active')
                  : t('mapTools.common.inactive')
              }
            />
          </div>

          <div className="text-[0.74rem] leading-snug text-muted-foreground">
            {!hasEnoughPoints
              ? t('mapTools.intersection.hintStart')
              : t('mapTools.intersection.hintReady')}
          </div>

          {hasEnoughPoints && (
            <div className="flex gap-1.5">
              <Button
                type="button"
                size="sm"
                className="flex-1 text-xs"
                onClick={handleFinishDrawing}
              >
                <CheckIcon size={13} /> {t('mapTools.intersection.finishLine')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="text-xs"
                onClick={handleCancelLine}
              >
                {t('mapTools.common.cancel')}
              </Button>
            </div>
          )}

          <div className="flex items-center justify-between rounded-lg bg-white/8 px-2 py-1.5 text-[0.78rem]">
            <span>
              {t('mapTools.intersection.lines')} <strong>{totalLines}</strong>
            </span>
            <span>
              {t('mapTools.intersection.crossings')}{' '}
              <strong
                className={cn(intersections.length > 0 && 'text-red-400')}
              >
                {intersections.length}
              </strong>
            </span>
          </div>

          {intersections.length > 0 && (
            <div className="thin-scrollbar flex max-h-[130px] flex-col gap-1 overflow-y-auto">
              {intersections.map((pt, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-md bg-red-500/10 px-1.5 py-1 text-[0.72rem]"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-red-500" />
                    <span className="font-mono" dir="ltr">
                      [{pt[0].toFixed(4)}, {pt[1].toFixed(4)}]
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon-xs"
                      className="size-5.5 p-0"
                      onClick={() => zoomToPoint(pt)}
                      title={t('mapTools.common.zoom')}
                    >
                      <NavigationIcon size={10} />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-xs"
                      className="size-5.5 p-0"
                      onClick={() => {
                        void copyToClipboard(JSON.stringify(pt))
                        toast.success(
                          t('mapTools.intersection.copiedPoint', {
                            index: i + 1,
                          })
                        )
                      }}
                      title={t('mapTools.common.copy')}
                    >
                      <CopyIcon size={10} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-1 flex gap-1.5">
            {totalLines > 0 && (
              <Button
                type="button"
                variant="destructive-ghost"
                size="sm"
                onClick={clearAll}
              >
                <TrashIcon size={12} /> {t('mapTools.common.clear')}
              </Button>
            )}
            {intersections.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => {
                  void copyToClipboard(JSON.stringify(intersections))
                  toast.success(t('mapTools.intersection.copiedAll'))
                }}
              >
                <CopyIcon size={12} /> {t('mapTools.intersection.copyAll')}
              </Button>
            )}
          </div>

          <ExtraActionButtons
            actions={mergedActions}
            context={{
              tool: 'intersection',
              coordinates: intersections,
              properties: {
                count: intersections.length,
                linesCount: totalLines,
              },
              metrics: { pointCount: intersections.length },
              map,
              closeModal: () => setIsIntersectMode(false),
            }}
          />
        </div>
      </Popover>
    </>
  )
}
