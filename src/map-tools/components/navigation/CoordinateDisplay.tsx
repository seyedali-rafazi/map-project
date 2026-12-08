import { useState, useEffect, useCallback, useRef } from 'react'
import { useMapInstance } from '../../context/MapInstanceContext'
import { CopyIcon, CheckIcon } from '../ui/Icons'
import { copyToClipboard } from '../../utils/exportUtils'
import { isDarkColor } from '../../utils/colorUtils'
import { toast } from '../../context/ToastContext'

export function CoordinateDisplay({
  precision = 5,
  showCopyButton = true,
  backgroundColor,
  style,
  className = '',
  onCopy,
}: any) {
  const map = useMapInstance()
  const containerRef = useRef(null)

  const [coords, setCoords] = useState(null)
  const [zoom, setZoom] = useState(null)
  const [copied, setCopied] = useState(false)
  const [isPicking, setIsPicking] = useState(false)

  useEffect(() => {
    if (!map) return

    setZoom(map.getZoom()?.toFixed(2) ?? null)

    const handleMouseMove = (e) => {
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

    const handleMouseOut = (e) => {
      const related = e?.originalEvent?.relatedTarget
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
  }, [map, precision])

  const handleMapClick = useCallback(
    (e) => {
      const { lng, lat } = e.lngLat
      const text = `${lat.toFixed(precision)}, ${lng.toFixed(precision)}`

      toast.dismiss('coord-pick-toast')

      copyToClipboard(text).then(() => {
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
      if (e.target?.getCanvas) {
        e.target.getCanvas().style.cursor = ''
      }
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
        // ignore
      }
    }
  }, [isPicking, map, handleMapClick])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isPicking) {
        toast.dismiss('coord-pick-toast')
        setIsPicking(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isPicking])

  const handleTogglePick = (e) => {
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

export default CoordinateDisplay
