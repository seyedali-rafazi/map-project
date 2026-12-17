import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import * as maplibregl from 'maplibre-gl'
import { useMapInstance } from '../../core/MapInstanceContext'

export interface MapMarkerProps {
  longitude: number
  latitude: number
  anchor?: maplibregl.PositionAnchor
  draggable?: boolean
  onDragEnd?: (event: { lngLat: maplibregl.LngLat }) => void
  children?: ReactNode
}

export function MapMarker({
  longitude,
  latitude,
  anchor = 'center',
  draggable = false,
  onDragEnd,
  children,
}: MapMarkerProps) {
  const map = useMapInstance()
  const [markerEl] = useState(() => document.createElement('div'))
  const markerRef = useRef<maplibregl.Marker | null>(null)
  const onDragEndRef = useRef(onDragEnd)
  onDragEndRef.current = onDragEnd

  useEffect(() => {
    if (!map) return

    const marker = new maplibregl.Marker({
      element: markerEl,
      anchor,
      draggable,
    })
      .setLngLat([longitude, latitude])
      .addTo(map)

    markerRef.current = marker

    const handleDragEnd = () => {
      onDragEndRef.current?.({ lngLat: marker.getLngLat() })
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, anchor, draggable, markerEl])

  useEffect(() => {
    markerRef.current?.setLngLat([longitude, latitude])
  }, [longitude, latitude])

  return createPortal(children, markerEl)
}
