import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Label, Separator, Slider } from '@/shared/components/ui'
import { toast } from '@/shared/components/ui/Toast'
import { cn } from '@/shared/lib/utils'
import { useMapInstance } from '../../core/MapInstanceContext'
import { useLayerVisibility } from '../context/LayerVisibilityContext'
import type { ExtraAction, ToolItemConfig } from '../types/mapTools.types'
import { ImageIcon, TrashIcon, TuneIcon } from '../ui/Icons'
import { MapMarker } from '../ui/MapMarker'
import { Popover } from '../ui/Popover'
import { ToolIconButton } from '../ui/ToolIconButton'
import { ImageOverlayModal } from './ImageOverlayModal'

interface ImageOverlayItem {
  id: string
  name: string
  src: string
  lng: number
  lat: number
  scale: number
  rotation: number
  opacity: number
}

export interface ImageOverlayControlProps {
  config?: ToolItemConfig
  extraActions?: ExtraAction[]
}

export function ImageOverlayControl(_props: ImageOverlayControlProps) {
  const { t } = useTranslation()
  const map = useMapInstance()
  const { isToolVisible } = useLayerVisibility()

  const [images, setImages] = useState<ImageOverlayItem[]>([])
  const [activeImageId, setActiveImageId] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)

  const [imgUrl, setImgUrl] = useState('')
  const [imgName, setImgName] = useState('')

  const activeImage = images.find((img) => img.id === activeImageId) ?? null

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImgUrl(reader.result)
        if (!imgName.trim()) {
          setImgName(file.name.replace(/\.[^/.]+$/, ''))
        }
      }
    }
    reader.readAsDataURL(file)
  }

  const handleAddImage = (e: FormEvent) => {
    e.preventDefault()
    if (!imgUrl.trim()) {
      toast.error(t('mapTools.imageOverlay.missingUrl'))
      return
    }

    const center = map ? map.getCenter() : { lng: 51.389, lat: 35.6892 }

    const newOverlay: ImageOverlayItem = {
      id: `img-${Date.now()}`,
      name:
        imgName.trim() ||
        t('mapTools.imageOverlay.defaultName', { index: images.length + 1 }),
      src: imgUrl.trim(),
      lng: center.lng,
      lat: center.lat,
      scale: 1,
      rotation: 0,
      opacity: 0.8,
    }

    setImages((prev) => [...prev, newOverlay])
    setActiveImageId(newOverlay.id)
    setModalOpen(false)
    setImgUrl('')
    setImgName('')
    toast.success(t('mapTools.imageOverlay.placedToast'))
  }

  const updateActiveImage = (
    key: 'scale' | 'rotation' | 'opacity',
    value: number
  ) => {
    if (!activeImageId) return
    setImages((prev) =>
      prev.map((img) =>
        img.id === activeImageId ? { ...img, [key]: value } : img
      )
    )
  }

  const removeActiveImage = () => {
    if (!activeImageId) return
    setImages((prev) => prev.filter((img) => img.id !== activeImageId))
    setActiveImageId(null)
    toast.info(t('mapTools.imageOverlay.removedToast'))
  }

  return (
    <>
      <ToolIconButton
        active={Boolean(menuAnchor)}
        onClick={(e) => setMenuAnchor(menuAnchor ? null : e.currentTarget)}
        tooltip={t('mapTools.imageOverlay.tooltip')}
      >
        <ImageIcon size={18} />
      </ToolIconButton>

      <Popover
        open={Boolean(menuAnchor)}
        anchorEl={menuAnchor}
        onClose={() => setMenuAnchor(null)}
        width={260}
      >
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[0.9rem] font-bold">
              {t('mapTools.imageOverlay.title')}
            </span>
            <Button
              type="button"
              size="xs"
              onClick={() => {
                setModalOpen(true)
                setMenuAnchor(null)
              }}
            >
              {t('mapTools.imageOverlay.add')}
            </Button>
          </div>

          {images.length === 0 ? (
            <div className="text-[0.8rem] text-muted-foreground">
              {t('mapTools.imageOverlay.empty')}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {images.map((img) => (
                <div
                  key={img.id}
                  onClick={() => setActiveImageId(img.id)}
                  className={cn(
                    'flex cursor-pointer items-center justify-between rounded-md border px-2 py-1.5 transition-colors',
                    activeImageId === img.id
                      ? 'border-sky-500 bg-sky-500/12'
                      : 'border-transparent hover:bg-white/6'
                  )}
                >
                  <span className="text-[0.8rem] font-semibold">
                    {img.name}
                  </span>
                  <TuneIcon size={14} className="text-muted-foreground" />
                </div>
              ))}
            </div>
          )}

          {activeImage && (
            <div className="mt-1 flex flex-col gap-3 pt-2">
              <Separator className="bg-border" />
              <div className="text-xs font-semibold">
                {t('mapTools.imageOverlay.adjust', { name: activeImage.name })}
              </div>

              <div className="flex flex-col gap-2">
                <Label>
                  {t('mapTools.imageOverlay.scale', {
                    scale: activeImage.scale.toFixed(1),
                  })}
                </Label>
                <Slider
                  min={0.2}
                  max={5}
                  step={0.1}
                  value={[activeImage.scale]}
                  onValueChange={([val]) => {
                    if (val !== undefined) updateActiveImage('scale', val)
                  }}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label>
                  {t('mapTools.imageOverlay.rotation', {
                    deg: activeImage.rotation,
                  })}
                </Label>
                <Slider
                  min={-180}
                  max={180}
                  step={1}
                  value={[activeImage.rotation]}
                  onValueChange={([val]) => {
                    if (val !== undefined) updateActiveImage('rotation', val)
                  }}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label>
                  {t('mapTools.common.opacity', {
                    value: (activeImage.opacity * 100).toFixed(0),
                  })}
                </Label>
                <Slider
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={[activeImage.opacity]}
                  onValueChange={([val]) => {
                    if (val !== undefined) updateActiveImage('opacity', val)
                  }}
                />
              </div>

              <Button
                type="button"
                variant="destructive-ghost"
                size="sm"
                className="w-full"
                onClick={removeActiveImage}
              >
                <TrashIcon size={13} />{' '}
                {t('mapTools.imageOverlay.deleteOverlay')}
              </Button>
            </div>
          )}
        </div>
      </Popover>

      {isToolVisible('overlay') &&
        images.map((image) => (
          <MapMarker
            key={image.id}
            longitude={image.lng}
            latitude={image.lat}
            anchor="center"
            draggable
            onDragEnd={(e) => {
              setImages((prev) =>
                prev.map((img) =>
                  img.id === image.id
                    ? { ...img, lng: e.lngLat.lng, lat: e.lngLat.lat }
                    : img
                )
              )
            }}
          >
            <div
              onClick={() => setActiveImageId(image.id)}
              className={cn(
                'inline-block cursor-grab rounded',
                activeImageId === image.id
                  ? 'outline-2 outline-sky-500'
                  : 'outline-1 outline-dashed outline-white/60'
              )}
            >
              <img
                src={image.src}
                alt={image.name}
                draggable={false}
                className="pointer-events-auto block w-[240px] origin-center transition-[transform,opacity] duration-100"
                style={{
                  transform: `scale(${image.scale}) rotate(${image.rotation}deg)`,
                  opacity: image.opacity,
                }}
              />
            </div>
          </MapMarker>
        ))}

      <ImageOverlayModal
        open={modalOpen}
        imgName={imgName}
        imgUrl={imgUrl}
        onNameChange={setImgName}
        onUrlChange={setImgUrl}
        onFileChange={handleFileChange}
        onSubmit={handleAddImage}
        onClose={() => setModalOpen(false)}
      />
    </>
  )
}
