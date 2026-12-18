import type { ChangeEvent, FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Input, Label } from '@/shared/components/ui'
import { Modal } from '../ui/Modal'

export interface ImageOverlayModalProps {
  open: boolean
  imgName: string
  imgUrl: string
  onNameChange: (value: string) => void
  onUrlChange: (value: string) => void
  onFileChange: (event: ChangeEvent<HTMLInputElement>) => void
  onSubmit: (event: FormEvent) => void
  onClose: () => void
}

export function ImageOverlayModal({
  open,
  imgName,
  imgUrl,
  onNameChange,
  onUrlChange,
  onFileChange,
  onSubmit,
  onClose,
}: ImageOverlayModalProps) {
  const { t } = useTranslation()

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('mapTools.imageOverlay.modalTitle')}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('mapTools.common.cancel')}
          </Button>
          <Button type="button" onClick={onSubmit}>
            {t('mapTools.imageOverlay.placeOnMap')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-1.5">
        <Label>{t('mapTools.imageOverlay.overlayName')}</Label>
        <Input
          type="text"
          placeholder={t('mapTools.imageOverlay.overlayNamePlaceholder')}
          value={imgName}
          onChange={(e) => onNameChange(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>{t('mapTools.imageOverlay.uploadLocal')}</Label>
        <Input
          type="file"
          accept="image/*"
          onChange={onFileChange}
          className="h-auto p-1.5"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>{t('mapTools.imageOverlay.orUrl')}</Label>
        <Input
          type="text"
          placeholder={t('mapTools.imageOverlay.urlPlaceholder')}
          value={imgUrl}
          onChange={(e) => onUrlChange(e.target.value)}
        />
      </div>
    </Modal>
  )
}
