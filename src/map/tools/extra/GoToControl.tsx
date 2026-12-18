import { useState, type FormEvent, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Input, Label } from '@/shared/components/ui'
import { toast } from '@/shared/components/ui/Toast'
import { useMapInstance } from '../../core/MapInstanceContext'
import type { ToolItemConfig } from '../types/mapTools.types'
import { FlightIcon, GpsIcon } from '../ui/Icons'
import { Popover } from '../ui/Popover'
import { ToolIconButton } from '../ui/ToolIconButton'

export function GoToControl(_props?: { config?: ToolItemConfig }) {
  const { t } = useTranslation()
  const map = useMapInstance()

  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const [zoom, setZoom] = useState('12')

  const handleClose = () => setAnchorEl(null)

  const handleFlyTo = (e: FormEvent) => {
    e.preventDefault()
    const latNum = parseFloat(lat.trim())
    const lngNum = parseFloat(lng.trim())
    const zoomNum = parseFloat(zoom.trim()) || 12

    if (Number.isNaN(latNum) || latNum < -90 || latNum > 90) {
      toast.error(t('mapTools.goto.invalidLat'))
      return
    }
    if (Number.isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
      toast.error(t('mapTools.goto.invalidLng'))
      return
    }

    if (map) {
      map.flyTo({ center: [lngNum, latNum], zoom: zoomNum, essential: true })
      toast.success(
        t('mapTools.goto.navigating', {
          lat: latNum.toFixed(4),
          lng: lngNum.toFixed(4),
        })
      )
      handleClose()
    }
  }

  const open = Boolean(anchorEl)

  return (
    <>
      <ToolIconButton
        active={open}
        onClick={(e: MouseEvent<HTMLButtonElement>) =>
          setAnchorEl(anchorEl ? null : e.currentTarget)
        }
        tooltip={t('mapTools.goto.tooltip')}
      >
        <GpsIcon size={18} />
      </ToolIconButton>

      <Popover open={open} anchorEl={anchorEl} onClose={handleClose} width={240}>
        <form onSubmit={handleFlyTo} className="flex flex-col gap-2.5">
          <div className="text-[0.9rem] font-bold">
            {t('mapTools.goto.title')}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>{t('mapTools.common.latitude')}</Label>
            <Input
              type="text"
              placeholder={t('mapTools.goto.latPlaceholder')}
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>{t('mapTools.common.longitude')}</Label>
            <Input
              type="text"
              placeholder={t('mapTools.goto.lngPlaceholder')}
              value={lng}
              onChange={(e) => setLng(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>{t('mapTools.goto.zoomLevel')}</Label>
            <Input
              type="number"
              min={1}
              max={22}
              value={zoom}
              onChange={(e) => setZoom(e.target.value)}
            />
          </div>

          <Button type="submit" className="mt-1 w-full">
            <FlightIcon size={14} /> {t('mapTools.goto.submit')}
          </Button>
        </form>
      </Popover>
    </>
  )
}
