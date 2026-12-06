import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as maplibregl from 'maplibre-gl'
import { useMapInstance } from '../../context/MapInstanceContext'

/**
 * Native MapLibre Marker React wrapper supporting portal children and drag events.
 */
export function MapMarker({
  longitude,
  latitude,
  anchor = 'center',
  draggable = false,
  onDragEnd,
  children,
}) {
  const map = useMapInstance()
  const [markerEl] = useState(() => document.createElement('div'))
  const markerRef = useRef(null)
  const onDragEndRef = useRef(onDragEnd)
  onDragEndRef.current = onDragEnd

  useEffect(() => {
    if (!map) return

    const marker = new maplibregl.Marker({
      element: markerEl,
      anchor: anchor as any,
      draggable,
    })
      .setLngLat([longitude, latitude])
      .addTo(map)

    markerRef.current = marker

    const handleDragEnd = () => {
      const lngLat = marker.getLngLat()
      onDragEndRef.current?.({ lngLat })
    }

    if (draggable) {
      marker.on('dragend', handleDragEnd)
    }

    return () => {
      if (draggable) {
        marker.off('dragend', handleDragEnd)
      }
      marker.remove()
      markerRef.current = null
    }
  }, [map, anchor, draggable, markerEl])

  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.setLngLat([longitude, latitude])
    }
  }, [longitude, latitude])

  return createPortal(children, markerEl)
}

export default MapMarker
