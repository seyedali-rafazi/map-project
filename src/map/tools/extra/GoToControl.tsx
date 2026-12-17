import { useState, type FormEvent, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from '../../../shared/components/ui/Toast'
import { useMapInstance } from '../../core/MapInstanceContext'
import type { ToolItemConfig } from '../types/mapTools.types'
import { FlightIcon, GpsIcon } from '../ui/Icons'
import { Popover } from '../ui/Popover'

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
      <button
        type="button"
        className={`mlt-icon-btn ${open ? 'mlt-icon-btn-active' : ''}`}
        onClick={(e: MouseEvent<HTMLButtonElement>) =>
          setAnchorEl(anchorEl ? null : e.currentTarget)
        }
        title={t('mapTools.goto.tooltip')}
      >
        <GpsIcon size={18} />
      </button>

      <Popover open={open} anchorEl={anchorEl} onClose={handleClose} width={240}>
        <form
          onSubmit={handleFlyTo}
          style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
        >
          <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
            {t('mapTools.goto.title')}
          </div>

          <div className="mlt-form-group">
            <label className="mlt-form-label">
              {t('mapTools.common.latitude')}
            </label>
            <input
              type="text"
              className="mlt-input"
              placeholder={t('mapTools.goto.latPlaceholder')}
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              autoFocus
            />
          </div>

          <div className="mlt-form-group">
            <label className="mlt-form-label">
              {t('mapTools.common.longitude')}
            </label>
            <input
              type="text"
              className="mlt-input"
              placeholder={t('mapTools.goto.lngPlaceholder')}
              value={lng}
              onChange={(e) => setLng(e.target.value)}
            />
          </div>

          <div className="mlt-form-group">
            <label className="mlt-form-label">
              {t('mapTools.goto.zoomLevel')}
            </label>
            <input
              type="number"
              className="mlt-input"
              min={1}
              max={22}
              value={zoom}
              onChange={(e) => setZoom(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="mlt-btn mlt-btn-primary"
            style={{ marginTop: '4px', width: '100%', justifyContent: 'center' }}
          >
            <FlightIcon size={14} /> {t('mapTools.goto.submit')}
          </button>
        </form>
      </Popover>
    </>
  )
}
