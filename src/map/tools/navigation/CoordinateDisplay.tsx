import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from 'react'
import type { MapMouseEvent } from 'maplibre-gl'
import { toast } from '../../../shared/components/ui/Toast'
import { isDarkColor } from '../../../shared/utils/color'
import { copyToClipboard } from '../../../shared/utils/export'
import { useMapInstance } from '../../core/MapInstanceContext'
import { CheckIcon, CopyIcon } from '../ui/Icons'

interface CursorCoords {
  lng: string
  lat: string
  rawLng: number
  rawLat: number
}

export interface CoordinateDisplayProps {
  precision?: number
  showCopyButton?: boolean
  backgroundColor?: string
  style?: CSSProperties
  className?: string
  onCopy?: (info: CursorCoords & { text: string }) => void
}

export function CoordinateDisplay({
  precision = 5,
  showCopyButton = true,
  backgroundColor,
  style,
  className = '',
  onCopy,
}: CoordinateDisplayProps) {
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
      setCoords({
        lng: lng.toFixed(precision),
        lat: lat.toFixed(precision),
        rawLng: lng,
        rawLat: lat,
      })
    }

    const handleMouseOut = (e: MapMouseEvent) => {
      const related = e?.originalEvent?.relatedTarget as Node | null
      if (containerRef.current && related && containerRef.current.contains(related)) {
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
  }, [map, precision])

  const handleMapClick = useCallback(
    (e: MapMouseEvent) => {
      const { lng, lat } = e.lngLat
      const text = `${lat.toFixed(precision)}, ${lng.toFixed(precision)}`

      toast.dismiss('coord-pick-toast')

      void copyToClipboard(text).then(() => {
        setCopied(true)
        toast.success(`Copied coordinates: ${text}`)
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
    [precision, onCopy]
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
      toast.info('Click anywhere on the map to copy coordinates', {
        id: 'coord-pick-toast',
      })
      setIsPicking(true)
    } else {
      toast.dismiss('coord-pick-toast')
      setIsPicking(false)
    }
  }

  const displayLat = coords ? coords.lat : '-'
  const displayLng = coords ? coords.lng : '-'
  const isDark = isDarkColor(backgroundColor ?? '#313334')

  return (
    <div
      ref={containerRef}
      className={`mlt-coordinate-display ${isDark ? 'mlt-dark' : 'mlt-light'} ${className}`.trim()}
      style={{
        ...(backgroundColor ? { background: backgroundColor } : {}),
        ...style,
      }}
      onMouseLeave={() => setCoords(null)}
      title="Cursor Coordinates: Lat, Lon & Zoom"
    >
      <span className="mlt-coord-label">Lat</span>
      <span className="mlt-coord-value">{displayLat}</span>

      {showCopyButton && (
        <button
          type="button"
          className={`mlt-coord-copy-btn ${isPicking ? 'mlt-coord-picking' : ''} ${copied ? 'mlt-coord-copied' : ''}`}
          onClick={handleTogglePick}
          title={
            isPicking
              ? 'Click on map to copy coordinates (or click to cancel)'
              : copied
                ? 'Copied to clipboard!'
                : 'Click to pick and copy coordinates from map'
          }
          aria-label="Copy coordinates from map"
        >
          {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
        </button>
      )}

      <span className="mlt-coord-value">{displayLng}</span>
      <span className="mlt-coord-label">Lon</span>

      {zoom !== null && (
        <>
          <span className="mlt-coord-sep" />
          <span className="mlt-coord-label">Z</span>
          <span className="mlt-coord-zoom">{zoom}</span>
        </>
      )}
    </div>
  )
}
