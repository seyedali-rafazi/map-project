import { useTranslation } from 'react-i18next'
import { Button, Input, Label, Separator } from '@/shared/components/ui'
import { useMapTool } from '../context/MapToolContext'
import type { DrawControlProps } from '../draw/DrawCircleControl'
import { ExtraActionButtons } from '../ui/ExtraActionButtons'
import { CropIcon, DownloadIcon } from '../ui/Icons'
import { Modal } from '../ui/Modal'
import { ToolIconButton } from '../ui/ToolIconButton'
import { useAreaCapture } from './useAreaCapture'

export function CaptureAreaControl({
  config,
  extraActions: propExtraActions,
}: DrawControlProps) {
  const { t } = useTranslation()
  const { extraActions: contextExtraActions } = useMapTool()
  const mergedActions =
    propExtraActions || config?.extraActions || contextExtraActions

  const {
    map,
    isActive,
    setIsActive,
    modalOpen,
    setModalOpen,
    capturedImage,
    fileName,
    setFileName,
    handleDownload,
  } = useAreaCapture()

  return (
    <>
      <ToolIconButton
        active={isActive}
        onClick={() => setIsActive(!isActive)}
        tooltip={
          isActive
            ? t('mapTools.capture.activeTooltip')
            : t('mapTools.capture.idleTooltip')
        }
      >
        <CropIcon size={18} />
      </ToolIconButton>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('mapTools.capture.title')}
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              {t('mapTools.common.cancel')}
            </Button>
            <Button type="button" onClick={handleDownload}>
              <DownloadIcon size={14} /> {t('mapTools.capture.downloadPng')}
            </Button>
          </>
        }
      >
        {capturedImage && (
          <div className="mb-3 flex max-h-[300px] w-full items-center justify-center overflow-hidden rounded-[10px] border border-border bg-black/15">
            <img
              src={capturedImage}
              alt={t('mapTools.capture.altPreview')}
              className="max-h-[300px] max-w-full object-contain"
            />
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label>{t('mapTools.capture.fileName')}</Label>
          <Input
            type="text"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
          />
        </div>

        <div className="mt-2 pt-3">
          <Separator className="mb-3 bg-border" />
          <div className="mb-2 text-xs font-semibold text-muted-foreground">
            {t('mapTools.common.quickActions')}
          </div>
          <ExtraActionButtons
            actions={mergedActions}
            context={{
              tool: 'capture',
              properties: { dataUrl: capturedImage, fileName },
              map,
              closeModal: () => setModalOpen(false),
            }}
          />
        </div>
      </Modal>
    </>
  )
}
