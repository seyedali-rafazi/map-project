import { useLayoutEffect, useRef } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { useAppDispatch, useAppSelector } from '@/app/store/hooks'
import { Card } from '@/shared/components/ui'
import type {
  AircraftEntity,
  AirportEntity,
  MaritimeTowerEntity,
  ShipEntity,
} from '@/shared/types/entities'
import { useEntityDetailQuery } from '../api/entities.queries'
import { useEntityLookup } from '../hooks/useEntityLookup'
import { selectSelectedEntity } from '../store/entitiesUiSelectors'
import { clearSelectedEntity } from '../store/entitiesUiSlice'
import { AircraftPopupContent } from './popup/AircraftPopupContent'
import { AirportPopupContent } from './popup/AirportPopupContent'
import { ShipPopupContent } from './popup/ShipPopupContent'
import { TowerPopupContent } from './popup/TowerPopupContent'

const POPUP_WIDTH = 300
const POPUP_OFFSET = 20
const EDGE_PADDING = 12

function clamp(value: number, min: number, max: number): number {
  if (max <= min) return min
  return Math.min(max, Math.max(min, value))
}

function computePopupPosition(
  anchorX: number,
  anchorY: number,
  popupW: number,
  popupH: number,
  containerW: number,
  containerH: number
): { left: number; top: number } {
  const spaceTop = anchorY - POPUP_OFFSET - EDGE_PADDING
  const spaceBottom = containerH - anchorY - POPUP_OFFSET - EDGE_PADDING
  const spaceRight = containerW - anchorX - POPUP_OFFSET - EDGE_PADDING
  const spaceLeft = anchorX - POPUP_OFFSET - EDGE_PADDING

  const maxLeft = containerW - popupW - EDGE_PADDING
  const maxTop = containerH - popupH - EDGE_PADDING

  // 1. Prefer above if there is enough room
  if (spaceTop >= popupH) {
    return {
      left: clamp(anchorX - popupW / 2, EDGE_PADDING, maxLeft),
      top: anchorY - POPUP_OFFSET - popupH,
    }
  }

  // 2. Otherwise below if there is enough room
  if (spaceBottom >= popupH) {
    return {
      left: clamp(anchorX - popupW / 2, EDGE_PADDING, maxLeft),
      top: anchorY + POPUP_OFFSET,
    }
  }

  // 3. Otherwise right of the marker if it fits
  if (spaceRight >= popupW) {
    return {
      left: anchorX + POPUP_OFFSET,
      top: clamp(anchorY - popupH / 2, EDGE_PADDING, maxTop),
    }
  }

  // 4. Otherwise left of the marker if it fits
  if (spaceLeft >= popupW) {
    return {
      left: anchorX - POPUP_OFFSET - popupW,
      top: clamp(anchorY - popupH / 2, EDGE_PADDING, maxTop),
    }
  }

  // 5. Fallback for very tight viewports: pick side with most vertical space and clamp strictly inside
  const preferredTop =
    spaceBottom > spaceTop
      ? anchorY + POPUP_OFFSET
      : anchorY - POPUP_OFFSET - popupH

  return {
    left: clamp(anchorX - popupW / 2, EDGE_PADDING, maxLeft),
    top: clamp(preferredTop, EDGE_PADDING, maxTop),
  }
}

export interface MapItemPopupProps {
  map: MapLibreMap | null
}

export function MapItemPopup({ map }: MapItemPopupProps) {
  const dispatch = useAppDispatch()
  const selectedEntity = useAppSelector(selectSelectedEntity)
  const { getEntityData } = useEntityLookup()
  const popupRef = useRef<HTMLDivElement>(null)

  const detailQuery = useEntityDetailQuery(
    selectedEntity?.category ?? null,
    selectedEntity?.id ?? null
  )
  const activeData =
    detailQuery.data ??
    (selectedEntity
      ? getEntityData(selectedEntity.category, selectedEntity.id)
      : null)

  useLayoutEffect(() => {
    const el = popupRef.current
    if (!map || !selectedEntity || !activeData || !el) {
      return
    }

    const updatePos = () => {
      try {
        const pt = map.project([activeData.lon, activeData.lat])
        const container = map.getContainer()
        const popupW = el.offsetWidth || POPUP_WIDTH
        const popupH = el.offsetHeight || 300
        const { left, top } = computePopupPosition(
          pt.x,
          pt.y,
          popupW,
          popupH,
          container.clientWidth,
          container.clientHeight
        )
        el.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`
        el.style.visibility = 'visible'
      } catch {
        el.style.visibility = 'hidden'
      }
    }

    updatePos()
    const resizeObserver = new ResizeObserver(updatePos)
    resizeObserver.observe(el)

    map.on('move', updatePos)
    map.on('zoom', updatePos)
    map.on('resize', updatePos)

    return () => {
      resizeObserver.disconnect()
      map.off('move', updatePos)
      map.off('zoom', updatePos)
      map.off('resize', updatePos)
    }
  }, [map, selectedEntity, activeData])

  if (!selectedEntity || !activeData) return null

  const handleClose = () => dispatch(clearSelectedEntity())

  return (
    <div
      ref={popupRef}
      className="pointer-events-auto absolute top-0 left-0 z-[15]"
      style={{ width: POPUP_WIDTH }}
      onClick={(e) => e.stopPropagation()}
    >
      <Card className="max-h-[calc(100vh-24px)] overflow-y-auto border-white/10 bg-[#1d1f20] text-white/92 shadow-[0_8px_32px_rgba(0,0,0,0.45)] animate-in fade-in-0 zoom-in-95 duration-150">
        {selectedEntity.category === 'aircrafts' && (
          <AircraftPopupContent
            aircraft={activeData as AircraftEntity}
            onClose={handleClose}
          />
        )}
        {selectedEntity.category === 'airports' && (
          <AirportPopupContent
            airport={activeData as AirportEntity}
            onClose={handleClose}
          />
        )}
        {selectedEntity.category === 'ships' && (
          <ShipPopupContent
            ship={activeData as ShipEntity}
            onClose={handleClose}
          />
        )}
        {selectedEntity.category === 'maritimeTowers' && (
          <TowerPopupContent
            tower={activeData as MaritimeTowerEntity}
            onClose={handleClose}
          />
        )}
      </Card>
    </div>
  )
}

export default MapItemPopup
