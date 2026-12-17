import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react'
import type { MapMouseEvent } from 'maplibre-gl'
import { useTranslation } from 'react-i18next'
import { useAppDispatch, useAppSelector } from '../../../app/store/hooks'
import {
  cycleCoordinateFormat,
  selectCoordinateFormat,
} from '../../../features/settings'
import { toast } from '../../../shared/components/ui/Toast'
import { isDarkColor } from '../../../shared/utils/color'
import { copyToClipboard } from '../../../shared/utils/export'
import { useMapInstance } from '../../core/MapInstanceContext'
import {
  formatCoordinateForDisplay,
  getNextCoordinateFormat,
} from '../../utils/coordinateFormats'
import { CheckIcon, CopyIcon } from '../ui/Icons'

interface CursorCoords {
  rawLng: number
  rawLat: number
}

export interface CoordinateDisplayProps {
  precision?: number
  showCopyButton?: boolean
  backgroundColor?: string
  style?: CSSProperties
  className?: string
  onCopy?: (info: {
    lat: string
    lng: string
    rawLat: number
    rawLng: number
    text: string
  }) => void
}

export function CoordinateDisplay({
  precision = 5,
  showCopyButton = true,
  backgroundColor,
  style,
  className = '',
  onCopy,
}: CoordinateDisplayProps) {
  const { t } = useTranslation()
  const dispatch = useAppDispatch()
  const format = useAppSelector(selectCoordinateFormat)
  const map = useMapInstance()
  const containerRef = useRef<HTMLDivElement | null>(null)

  const [coords, setCoords] = useState<CursorCoords | null>(null)
  const [zoom, setZoom] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [isPicking, setIsPicking] = useState(false)

  useEffect(() => {
    if (!map) return

    setZoom(map.getZoom()?.toFixed(2) ?? null)

    const handleMouseMove = (e: MapMouseEvent) => {
      if (
        !e?.lngLat ||
        !Number.isFinite(e.lngLat.lng) ||
        !Number.isFinite(e.lngLat.lat)
      ) {
        setCoords(null)
        return
      }
      const { lng, lat } = e.lngLat
      setCoords({ rawLng: lng, rawLat: lat })
    }

    const handleMouseOut = (e: MapMouseEvent) => {
      const related = e?.originalEvent?.relatedTarget as Node | null
      if (
        containerRef.current &&
        related &&
        containerRef.current.contains(related)
      ) {
        return
      }
      setCoords(null)
    }

    const handleZoom = () => {
      setZoom(map.getZoom()?.toFixed(2) ?? null)
    }

    map.on('mousemove', handleMouseMove)
    map.on('mouseout', handleMouseOut)
    map.on('zoom', handleZoom)

    return () => {
      map.off('mousemove', handleMouseMove)
      map.off('mouseout', handleMouseOut)
      map.off('zoom', handleZoom)
    }
  }, [map])

  const handleMapClick = useCallback(
    (e: MapMouseEvent) => {
      const { lng, lat } = e.lngLat
      const formatted = formatCoordinateForDisplay(lat, lng, format, precision)
      const text = formatted.copyText

      toast.dismiss('coord-pick-toast')

      void copyToClipboard(text).then(() => {
        setCopied(true)
        toast.success(t('mapTools.coordinates.copiedToast', { text }))
        onCopy?.({
          lat: lat.toFixed(precision),
          lng: lng.toFixed(precision),
          rawLat: lat,
          rawLng: lng,
          text,
        })
        window.setTimeout(() => setCopied(false), 1800)
      })

      setIsPicking(false)
      e.target?.getCanvas && (e.target.getCanvas().style.cursor = '')
    },
    [precision, format, onCopy, t]
  )

  useEffect(() => {
    if (!map) return

    if (isPicking) {
      map.getCanvas().style.cursor = 'crosshair'
      map.on('click', handleMapClick)
    } else {
      map.getCanvas().style.cursor = ''
      map.off('click', handleMapClick)
    }

    return () => {
      map.off('click', handleMapClick)
      try {
        map.getCanvas().style.cursor = ''
      } catch {
        // Ignore
      }
    }
  }, [isPicking, map, handleMapClick])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isPicking) {
        toast.dismiss('coord-pick-toast')
        setIsPicking(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isPicking])

  const handleTogglePick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    e.preventDefault()

    if (!isPicking) {
      toast.info(t('mapTools.coordinates.pickHint'), {
        id: 'coord-pick-toast',
      })
      setIsPicking(true)
    } else {
      toast.dismiss('coord-pick-toast')
      setIsPicking(false)
    }
  }

  const handleCycleFormat = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation()
    const next = getNextCoordinateFormat(format)
    dispatch(cycleCoordinateFormat())
    toast.info(t('mapTools.coordinates.formatSwitched', { format: next }), {
      id: 'coord-fmt-toast',
    })
  }

  const formatted = coords
    ? formatCoordinateForDisplay(coords.rawLat, coords.rawLng, format, precision)
    : null
  const isTwoPart = format === 'DD' || format === 'DMS'
  const isDark = isDarkColor(backgroundColor ?? '#313334')

  return (
    <div
      ref={containerRef}
      dir="ltr"
      className={`mlt-coordinate-display ${isDark ? 'mlt-dark' : 'mlt-light'} ${className}`.trim()}
      style={{
        ...(backgroundColor ? { background: backgroundColor } : {}),
        ...style,
      }}
      onMouseLeave={() => setCoords(null)}
      title={t('mapTools.coordinates.tooltip')}
    >
      <button
        type="button"
        className="mlt-coord-format-btn"
        onClick={handleCycleFormat}
        title={t('mapTools.coordinates.formatTooltip', { format })}
      >
        {format}
      </button>

      <span className="mlt-coord-sep" />

      {isTwoPart ? (
        <>
          <span className="mlt-coord-label">
            {t('mapTools.coordinates.lat')}
          </span>
          <span className="mlt-coord-value">
            {formatted ? formatted.primary : '-'}
          </span>

          {showCopyButton && (
            <button
              type="button"
              className={`mlt-coord-copy-btn ${isPicking ? 'mlt-coord-picking' : ''} ${copied ? 'mlt-coord-copied' : ''}`}
              onClick={handleTogglePick}
              title={
                isPicking
                  ? t('mapTools.coordinates.pickActive')
                  : copied
                    ? t('mapTools.coordinates.copiedTitle')
                    : t('mapTools.coordinates.pickTitle')
              }
              aria-label={t('mapTools.coordinates.pickAria')}
            >
              {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
            </button>
          )}

          <span className="mlt-coord-value">
            {formatted?.secondary ?? '-'}
          </span>
          <span className="mlt-coord-label">
            {t('mapTools.coordinates.lon')}
          </span>
        </>
      ) : (
        <>
          <span className="mlt-coord-value mlt-coord-value-wide">
            {formatted ? formatted.primary : '-'}
          </span>
          {showCopyButton && (
            <button
              type="button"
              className={`mlt-coord-copy-btn ${isPicking ? 'mlt-coord-picking' : ''} ${copied ? 'mlt-coord-copied' : ''}`}
              onClick={handleTogglePick}
              title={
                isPicking
                  ? t('mapTools.coordinates.pickActive')
                  : copied
                    ? t('mapTools.coordinates.copiedTitle')
                    : t('mapTools.coordinates.pickTitle')
              }
              aria-label={t('mapTools.coordinates.pickAria')}
            >
              {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
            </button>
          )}
        </>
      )}

      {zoom !== null && (
        <>
          <span className="mlt-coord-sep" />
          <span className="mlt-coord-label">
            {t('mapTools.coordinates.zoomShort')}
          </span>
          <span className="mlt-coord-zoom">{zoom}</span>
        </>
      )}
    </div>
  )
}
