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
import { useAppDispatch, useAppSelector } from '@/app/store/hooks'
import {
  cycleCoordinateFormat,
  selectCoordinateFormat,
} from '@/features/settings'
import { Separator } from '@/shared/components/ui'
import { toast } from '@/shared/components/ui/Toast'
import { cn } from '@/shared/lib/utils'
import { isDarkColor } from '@/shared/utils/color'
import { copyToClipboard } from '@/shared/utils/export'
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

  const copyBtn = showCopyButton && (
    <button
      type="button"
      onClick={handleTogglePick}
      title={
        isPicking
          ? t('mapTools.coordinates.pickActive')
          : copied
            ? t('mapTools.coordinates.copiedTitle')
            : t('mapTools.coordinates.pickTitle')
      }
      aria-label={t('mapTools.coordinates.pickAria')}
      className={cn(
        'inline-flex size-5 shrink-0 items-center justify-center rounded border-0 bg-transparent p-0.5 transition-all outline-none hover:scale-115 active:scale-90',
        isDark
          ? 'text-[#9da1a6] hover:text-white'
          : 'text-slate-500 hover:text-slate-900',
        isPicking &&
          'scale-115 animate-pulse text-blue-400 drop-shadow-[0_0_5px_rgba(96,165,250,0.7)]',
        copied &&
          'scale-115 text-emerald-400 drop-shadow-[0_0_5px_rgba(74,222,128,0.7)]'
      )}
    >
      {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
    </button>
  )

  return (
    <div
      ref={containerRef}
      dir="ltr"
      className={cn(
        'z-10 inline-flex h-7 items-center justify-between gap-2 rounded-full border px-3 backdrop-blur-md transition-all select-none',
        isDark
          ? 'border-white/14 bg-[#313334] text-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.32)]'
          : 'border-black/12 bg-white/92 text-slate-900 shadow-[0_2px_8px_rgba(0,0,0,0.1)]',
        className
      )}
      style={{
        ...(backgroundColor ? { background: backgroundColor } : {}),
        ...style,
      }}
      onMouseLeave={() => setCoords(null)}
      title={t('mapTools.coordinates.tooltip')}
    >
      <button
        type="button"
        onClick={handleCycleFormat}
        title={t('mapTools.coordinates.formatTooltip', { format })}
        className={cn(
          'rounded-full border px-1.5 py-0.5 text-[9.5px] leading-tight font-bold tracking-[0.4px] transition-all hover:scale-105',
          isDark
            ? 'border-sky-400/35 bg-sky-400/14 text-sky-400 hover:bg-sky-400/28'
            : 'border-sky-600/35 bg-sky-600/12 text-sky-600 hover:bg-sky-600/20'
        )}
      >
        {format}
      </button>

      <Separator
        orientation="vertical"
        className={cn('h-3', isDark ? 'bg-white/16' : 'bg-black/12')}
      />

      {isTwoPart ? (
        <>
          <span
            className={cn(
              'shrink-0 text-[10px] leading-none font-bold tracking-[0.3px] uppercase',
              isDark ? 'text-slate-400' : 'text-slate-500'
            )}
          >
            {t('mapTools.coordinates.lat')}
          </span>
          <span className="inline-flex min-w-[62px] shrink-0 items-center justify-center text-center text-[11px] leading-none font-medium tracking-[0.2px] tabular-nums select-all">
            {formatted ? formatted.primary : '-'}
          </span>

          {copyBtn}

          <span className="inline-flex min-w-[62px] shrink-0 items-center justify-center text-center text-[11px] leading-none font-medium tracking-[0.2px] tabular-nums select-all">
            {formatted?.secondary ?? '-'}
          </span>
          <span
            className={cn(
              'shrink-0 text-[10px] leading-none font-bold tracking-[0.3px] uppercase',
              isDark ? 'text-slate-400' : 'text-slate-500'
            )}
          >
            {t('mapTools.coordinates.lon')}
          </span>
        </>
      ) : (
        <>
          <span className="inline-flex min-w-[176px] shrink-0 items-center justify-center text-center font-mono text-[11px] leading-none font-medium tracking-[0.2px] tabular-nums select-all">
            {formatted ? formatted.primary : '-'}
          </span>
          {copyBtn}
        </>
      )}

      {zoom !== null && (
        <>
          <Separator
            orientation="vertical"
            className={cn('h-3', isDark ? 'bg-white/16' : 'bg-black/12')}
          />
          <span
            className={cn(
              'shrink-0 text-[10px] leading-none font-bold tracking-[0.3px] uppercase',
              isDark ? 'text-slate-400' : 'text-slate-500'
            )}
          >
            {t('mapTools.coordinates.zoomShort')}
          </span>
          <span
            className={cn(
              'min-w-7 text-center text-[11px] font-semibold tabular-nums',
              isDark ? 'text-sky-400' : 'text-sky-600'
            )}
          >
            {zoom}
          </span>
        </>
      )}
    </div>
  )
}
