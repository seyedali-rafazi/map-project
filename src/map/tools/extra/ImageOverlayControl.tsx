import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from '../../../shared/components/ui/Toast'
import { useMapInstance } from '../../core/MapInstanceContext'
import { useLayerVisibility } from '../context/LayerVisibilityContext'
import type { ExtraAction, ToolItemConfig } from '../types/mapTools.types'
import { ImageIcon, TrashIcon, TuneIcon } from '../ui/Icons'
import { MapMarker } from '../ui/MapMarker'
import { Popover } from '../ui/Popover'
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
      <button
        type="button"
        className={`mlt-icon-btn ${menuAnchor ? 'mlt-icon-btn-active' : ''}`}
        onClick={(e) => setMenuAnchor(menuAnchor ? null : e.currentTarget)}
        title={t('mapTools.imageOverlay.tooltip')}
      >
        <ImageIcon size={18} />
      </button>

      <Popover
        open={Boolean(menuAnchor)}
        anchorEl={menuAnchor}
        onClose={() => setMenuAnchor(null)}
        width={260}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
              {t('mapTools.imageOverlay.title')}
            </span>
            <button
              type="button"
              className="mlt-btn mlt-btn-primary"
              onClick={() => {
                setModalOpen(true)
                setMenuAnchor(null)
              }}
              style={{ fontSize: '0.75rem', padding: '3px 8px' }}
            >
              {t('mapTools.imageOverlay.add')}
            </button>
          </div>

          {images.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--mlt-text-muted)' }}>
              {t('mapTools.imageOverlay.empty')}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {images.map((img) => (
                <div
                  key={img.id}
                  onClick={() => setActiveImageId(img.id)}
                  style={{
                    padding: '6px 8px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    backgroundColor:
                      activeImageId === img.id
                        ? 'rgba(0, 122, 255, 0.12)'
                        : 'transparent',
                    border:
                      activeImageId === img.id
                        ? '1px solid #007aff'
                        : '1px solid transparent',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                    {img.name}
                  </span>
                  <TuneIcon size={14} style={{ color: 'var(--mlt-text-muted)' }} />
                </div>
              ))}
            </div>
          )}

          {activeImage && (
            <div
              style={{
                marginTop: '6px',
                paddingTop: '8px',
                borderTop: '1px solid var(--mlt-border)',
              }}
            >
              <div
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  marginBottom: '6px',
                }}
              >
                {t('mapTools.imageOverlay.adjust', { name: activeImage.name })}
              </div>

              <div className="mlt-form-group">
                <label className="mlt-form-label">
                  {t('mapTools.imageOverlay.scale', {
                    scale: activeImage.scale.toFixed(1),
                  })}
                </label>
                <input
                  type="range"
                  className="mlt-slider"
                  min={0.2}
                  max={5}
                  step={0.1}
                  value={activeImage.scale}
                  onChange={(e) =>
                    updateActiveImage('scale', Number(e.target.value))
                  }
                />
              </div>

              <div className="mlt-form-group">
                <label className="mlt-form-label">
                  {t('mapTools.imageOverlay.rotation', {
                    deg: activeImage.rotation,
                  })}
                </label>
                <input
                  type="range"
                  className="mlt-slider"
                  min={-180}
                  max={180}
                  value={activeImage.rotation}
                  onChange={(e) =>
                    updateActiveImage('rotation', Number(e.target.value))
                  }
                />
              </div>

              <div className="mlt-form-group">
                <label className="mlt-form-label">
                  {t('mapTools.common.opacity', {
                    value: (activeImage.opacity * 100).toFixed(0),
                  })}
                </label>
                <input
                  type="range"
                  className="mlt-slider"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={activeImage.opacity}
                  onChange={(e) =>
                    updateActiveImage('opacity', Number(e.target.value))
                  }
                />
              </div>

              <button
                type="button"
                className="mlt-btn mlt-btn-danger"
                onClick={removeActiveImage}
                style={{
                  width: '100%',
                  marginTop: '8px',
                  justifyContent: 'center',
                  fontSize: '0.75rem',
                }}
              >
                <TrashIcon size={13} />{' '}
                {t('mapTools.imageOverlay.deleteOverlay')}
              </button>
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
              style={{
                cursor: 'grab',
                outline:
                  activeImageId === image.id
                    ? '2px solid #007aff'
                    : '1px dashed rgba(255,255,255,0.6)',
                borderRadius: '4px',
                display: 'inline-block',
              }}
            >
              <img
                src={image.src}
                alt={image.name}
                draggable={false}
                style={{
                  width: '240px',
                  display: 'block',
                  transform: `scale(${image.scale}) rotate(${image.rotation}deg)`,
                  opacity: image.opacity,
                  pointerEvents: 'auto',
                  transformOrigin: 'center center',
                  transition: 'transform 0.1s ease, opacity 0.1s ease',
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
