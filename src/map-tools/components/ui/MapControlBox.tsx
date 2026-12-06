import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useMapInstance } from '../../context/MapInstanceContext'

class ControlBoxHandler {
  _position: any
  _margin: any
  _container: any
  _map: any

  constructor(position: any, margin: any) {
    this._position = position
    this._margin = margin
    this._container = null
    this._map = null
  }

  onAdd(map) {
    this._map = map
    this._container = document.createElement('div')
    this._container.className = 'maplibregl-ctrl mlt-ctrl-box'

    const { top = 10, bottom = 10, left = 10, right = 10 } = this._margin || {}
    const marginStyles = {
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

  onRemove() {
    if (this._container && this._container.parentNode) {
      this._container.parentNode.removeChild(this._container)
    }
    this._container = null
    this._map = null
  }

  getDefaultPosition() {
    return this._position
  }

  getContainer() {
    return this._container
  }
}

export function MapControlBox({
  position = 'top-right',
  margin = { top: 10, bottom: 10, left: 10, right: 10 },
  children,
}) {
  const map = useMapInstance()
  const [container, setContainer] = useState(null)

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
        // map might already be removed
      }
      setContainer(null)
    }
  }, [map, position, marginTop, marginBottom, marginLeft, marginRight])

  if (!container) return null

  return createPortal(children, container)
}

export default MapControlBox
