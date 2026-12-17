import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { IControl, Map as MapLibreMap } from 'maplibre-gl'
import { useMapInstance } from '../../core/MapInstanceContext'
import type { ControlMargin, ControlPosition } from '../types/mapTools.types'

class ControlBoxHandler implements IControl {
  private _position: ControlPosition
  private _margin: Required<ControlMargin>
  private _container: HTMLDivElement | null = null

  constructor(position: ControlPosition, margin: Required<ControlMargin>) {
    this._position = position
    this._margin = margin
  }

  onAdd(_map: MapLibreMap): HTMLElement {
    this._container = document.createElement('div')
    this._container.className = 'maplibregl-ctrl mlt-ctrl-box'

    const { top, bottom, left, right } = this._margin
    const marginStyles: Record<ControlPosition, string> = {
      'top-left': `margin: ${top}px 0 0 ${left}px;`,
      'top-right': `margin: ${top}px ${right}px 0 0;`,
      'bottom-left': `margin: 0 0 ${bottom}px ${left}px;`,
      'bottom-right': `margin: 0 ${right}px ${bottom}px 0;`,
    }

    this._container.style.cssText = `
      background: transparent;
      border: none;
      box-shadow: none;
      padding: 0;
      pointer-events: auto;
      ${marginStyles[this._position] ?? 'margin: 10px;'}
    `

    return this._container
  }

  onRemove(): void {
    if (this._container && this._container.parentNode) {
      this._container.parentNode.removeChild(this._container)
    }
    this._container = null
  }

  getDefaultPosition(): ControlPosition {
    return this._position
  }

  getContainer(): HTMLDivElement | null {
    return this._container
  }
}

export interface MapControlBoxProps {
  position?: ControlPosition
  margin?: ControlMargin
  children?: ReactNode
}

export function MapControlBox({
  position = 'top-right',
  margin = { top: 10, bottom: 10, left: 10, right: 10 },
  children,
}: MapControlBoxProps) {
  const map = useMapInstance()
  const [container, setContainer] = useState<HTMLDivElement | null>(null)

  const marginTop = margin?.top ?? 10
  const marginBottom = margin?.bottom ?? 10
  const marginLeft = margin?.left ?? 10
  const marginRight = margin?.right ?? 10

  useEffect(() => {
    if (!map) return

    const ctrl = new ControlBoxHandler(position, {
      top: marginTop,
      bottom: marginBottom,
      left: marginLeft,
      right: marginRight,
    })

    map.addControl(ctrl, position)
    setContainer(ctrl.getContainer())

    return () => {
      try {
        map.removeControl(ctrl)
      } catch {
        // Map may already be removed
      }
      setContainer(null)
    }
  }, [map, position, marginTop, marginBottom, marginLeft, marginRight])

  if (!container) return null

  return createPortal(children, container)
}
