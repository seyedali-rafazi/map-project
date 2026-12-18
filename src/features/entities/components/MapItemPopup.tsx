import { useEffect, useState } from 'react'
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
const POPUP_OFFSET_Y = 20

export interface MapItemPopupProps {
  map: MapLibreMap | null
}

export function MapItemPopup({ map }: MapItemPopupProps) {
  const dispatch = useAppDispatch()
  const selectedEntity = useAppSelector(selectSelectedEntity)
  const { getEntityData } = useEntityLookup()

  const detailQuery = useEntityDetailQuery(
    selectedEntity?.category ?? null,
    selectedEntity?.id ?? null
  )
  const activeData =
    detailQuery.data ??
    (selectedEntity
      ? getEntityData(selectedEntity.category, selectedEntity.id)
      : null)

  const [screenPos, setScreenPos] = useState<{ left: number; top: number } | null>(
    null
  )

  useEffect(() => {
    if (!map || !selectedEntity || !activeData) {
      setScreenPos(null)
      return
    }

    const updatePos = () => {
      try {
        const pt = map.project([activeData.lon, activeData.lat])
        const container = map.getContainer()
        const maxLeft = Math.max(12, container.clientWidth - POPUP_WIDTH - 12)
        const left = Math.min(maxLeft, Math.max(12, pt.x - POPUP_WIDTH / 2))
        const top = Math.max(12, pt.y - POPUP_OFFSET_Y)
        setScreenPos({ left, top })
      } catch {
        setScreenPos(null)
      }
    }

    updatePos()
    map.on('move', updatePos)
    map.on('zoom', updatePos)
    map.on('resize', updatePos)

    return () => {
      map.off('move', updatePos)
      map.off('zoom', updatePos)
      map.off('resize', updatePos)
    }
  }, [map, selectedEntity, activeData])

  if (!selectedEntity || !activeData || !screenPos) return null

  const handleClose = () => dispatch(clearSelectedEntity())

  return (
    <div
      className="pointer-events-auto absolute z-[15]"
      style={{
        left: screenPos.left,
        top: screenPos.top,
        width: POPUP_WIDTH,
        transform: 'translateY(-100%)',
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <Card className="overflow-hidden border-white/10 bg-[#1d1f20] text-white/92 shadow-[0_8px_32px_rgba(0,0,0,0.45)] animate-in fade-in-0 zoom-in-95 duration-150">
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
