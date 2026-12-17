import type { ReactNode } from 'react'
import { Plane, Building2, Ship, RadioTower } from 'lucide-react'
import type { LayerCategory } from '../../../shared/types/entities'

export interface LayerAccordionConfig {
  category: LayerCategory
  titleKey: string
  toggleLabelKey: string
  minSize: number
  maxSize: number
  icon: ReactNode
}

export const LAYER_ACCORDIONS: readonly LayerAccordionConfig[] = [
  {
    category: 'aircrafts',
    titleKey: 'settings.layers.aircrafts.title',
    toggleLabelKey: 'settings.layers.aircrafts.toggleLabel',
    minSize: 16,
    maxSize: 56,
    icon: <Plane size={17} />,
  },
  {
    category: 'airports',
    titleKey: 'settings.layers.airports.title',
    toggleLabelKey: 'settings.layers.airports.toggleLabel',
    minSize: 16,
    maxSize: 48,
    icon: <Building2 size={17} />,
  },
  {
    category: 'ships',
    titleKey: 'settings.layers.ships.title',
    toggleLabelKey: 'settings.layers.ships.toggleLabel',
    minSize: 14,
    maxSize: 48,
    icon: <Ship size={17} />,
  },
  {
    category: 'maritimeTowers',
    titleKey: 'settings.layers.maritimeTowers.title',
    toggleLabelKey: 'settings.layers.maritimeTowers.toggleLabel',
    minSize: 14,
    maxSize: 48,
    icon: <RadioTower size={17} />,
  },
] as const
