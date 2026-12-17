import type { ReactNode } from 'react'
import { Plane, Building2, Ship, RadioTower } from 'lucide-react'
import type { LayerCategory } from '../../../shared/types/entities'

export interface EntityCategoryMeta {
  labelKey: string
  shortLabelKey: string
  icon: ReactNode
  color: string
}

export const ENTITY_CATEGORY_CONFIG: Record<LayerCategory, EntityCategoryMeta> = {
  aircrafts: {
    labelKey: 'layers.categories.aircrafts',
    shortLabelKey: 'layers.categories.aircraftsShort',
    icon: <Plane size={15} />,
    color: '#f2fa0a',
  },
  airports: {
    labelKey: 'layers.categories.airports',
    shortLabelKey: 'layers.categories.airportsShort',
    icon: <Building2 size={15} />,
    color: '#60a5fa',
  },
  ships: {
    labelKey: 'layers.categories.ships',
    shortLabelKey: 'layers.categories.shipsShort',
    icon: <Ship size={15} />,
    color: '#34d399',
  },
  maritimeTowers: {
    labelKey: 'layers.categories.maritimeTowers',
    shortLabelKey: 'layers.categories.maritimeTowersShort',
    icon: <RadioTower size={15} />,
    color: '#a78bfa',
  },
}
