import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from '../../../shared/components/ui/Toast'
import { copyToClipboard } from '../../../shared/utils/export'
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
      <button
        ref={(el) => {
          buttonRef.current = el
          if (el && !anchorEl) setAnchorEl(el)
        }}
        type="button"
        className={`mlt-icon-btn mlt-intersection-btn ${isIntersectMode ? 'mlt-icon-btn-active' : ''}`}
        onClick={(e) => {
          setAnchorEl(e.currentTarget)
          setIsIntersectMode(!isIntersectMode)
        }}
        title={
          isIntersectMode
            ? t('mapTools.intersection.activeTooltip')
            : t('mapTools.intersection.idleTooltip')
        }
      >
        <SplitIcon size={18} />
      </button>

      {isIntersectMode && hasEnoughPoints && (
        <button
          type="button"
          className="mlt-icon-btn"
          onClick={handleFinishDrawing}
          title={t('mapTools.intersection.finishTooltip')}
          style={{
            width: 32,
            height: 32,
            backgroundColor: '#10b981',
            color: '#ffffff',
            boxShadow: '0 2px 6px rgba(16, 185, 129, 0.4)',
          }}
        >
          <CheckIcon size={16} />
        </button>
      )}

      <Popover
        open={isIntersectMode}
        anchorEl={anchorEl || buttonRef.current}
        onClose={() => {}}
        width={255}
        backgroundColor={backgroundColor}
        closeOnClickOutside={false}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>
              {t('mapTools.intersection.title')}
            </span>
            <div
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                backgroundColor: isIntersectMode ? '#10b981' : '#86868b',
                boxShadow: isIntersectMode ? '0 0 6px #10b981' : 'none',
              }}
              title={
                isIntersectMode
                  ? t('mapTools.common.active')
                  : t('mapTools.common.inactive')
              }
            />
          </div>

          <div
            style={{
              fontSize: '0.74rem',
              color: 'var(--mlt-text-secondary, #86868b)',
              lineHeight: 1.4,
            }}
          >
            {!hasEnoughPoints
              ? t('mapTools.intersection.hintStart')
              : t('mapTools.intersection.hintReady')}
          </div>

          {hasEnoughPoints && (
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className="mlt-btn mlt-btn-primary"
                onClick={handleFinishDrawing}
                style={{ flex: 1, fontSize: '0.75rem', padding: '5px 8px' }}
              >
                <CheckIcon size={13} /> {t('mapTools.intersection.finishLine')}
              </button>
              <button
                type="button"
                className="mlt-btn mlt-btn-secondary"
                onClick={handleCancelLine}
                style={{ fontSize: '0.75rem', padding: '5px 8px' }}
              >
                {t('mapTools.common.cancel')}
              </button>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.78rem',
              padding: '6px 8px',
              borderRadius: 'var(--mlt-radius-sm, 8px)',
              background: 'var(--mlt-border, rgba(0, 0, 0, 0.05))',
            }}
          >
            <span>
              {t('mapTools.intersection.lines')} <strong>{totalLines}</strong>
            </span>
            <span>
              {t('mapTools.intersection.crossings')}{' '}
              <strong
                style={{
                  color:
                    intersections.length > 0
                      ? 'var(--mlt-danger, #ff3b30)'
                      : 'inherit',
                }}
              >
                {intersections.length}
              </strong>
            </span>
          </div>

          {intersections.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                maxHeight: '130px',
                overflowY: 'auto',
              }}
            >
              {intersections.map((pt, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '4px 6px',
                    borderRadius: '6px',
                    fontSize: '0.72rem',
                    background: 'rgba(255, 59, 48, 0.08)',
                  }}
                >
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        backgroundColor: '#ff3b30',
                      }}
                    />
                    <span style={{ fontFamily: 'monospace' }} dir="ltr">
                      [{pt[0].toFixed(4)}, {pt[1].toFixed(4)}]
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '3px' }}>
                    <button
                      type="button"
                      className="mlt-btn mlt-btn-secondary"
                      onClick={() => zoomToPoint(pt)}
                      style={{ padding: '2px 5px', fontSize: '0.68rem' }}
                      title={t('mapTools.common.zoom')}
                    >
                      <NavigationIcon size={10} />
                    </button>
                    <button
                      type="button"
                      className="mlt-btn mlt-btn-outlined"
                      onClick={() => {
                        void copyToClipboard(JSON.stringify(pt))
                        toast.success(
                          t('mapTools.intersection.copiedPoint', {
                            index: i + 1,
                          })
                        )
                      }}
                      style={{ padding: '2px 5px', fontSize: '0.68rem' }}
                      title={t('mapTools.common.copy')}
                    >
                      <CopyIcon size={10} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: '6px', marginTop: '4px' }}>
            {totalLines > 0 && (
              <button
                type="button"
                className="mlt-btn mlt-btn-danger"
                onClick={clearAll}
                style={{ fontSize: '0.75rem', padding: '5px 8px' }}
              >
                <TrashIcon size={12} /> {t('mapTools.common.clear')}
              </button>
            )}
            {intersections.length > 0 && (
              <button
                type="button"
                className="mlt-btn mlt-btn-outlined"
                onClick={() => {
                  void copyToClipboard(JSON.stringify(intersections))
                  toast.success(t('mapTools.intersection.copiedAll'))
                }}
                style={{ fontSize: '0.75rem', padding: '5px 8px', flex: 1 }}
              >
                <CopyIcon size={12} /> {t('mapTools.intersection.copyAll')}
              </button>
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
