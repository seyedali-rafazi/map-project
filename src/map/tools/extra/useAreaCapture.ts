import { useEffect, useState } from 'react'
import type { MapMouseEvent, Point } from 'maplibre-gl'
import i18n from '../../../i18n'
import { toast } from '../../../shared/components/ui/Toast'
import { useMapInstance } from '../../core/MapInstanceContext'
import { useExclusiveTool, useMapTool } from '../context/MapToolContext'

interface CaptureRect {
  x: number
  y: number
  width: number
  height: number
}

export function useAreaCapture() {
  const [isActive, setIsActive] = useExclusiveTool('capture')
  const { onDrawEnd } = useMapTool()
  const map = useMapInstance()

  const [modalOpen, setModalOpen] = useState(false)
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [fileName, setFileName] = useState('map-screenshot')

  useEffect(() => {
    if (!map || !isActive) return

    map.dragPan?.disable()
    map.touchZoomRotate?.disable()
    map.getCanvas().style.cursor = 'crosshair'

    let isDragging = false
    let startPoint: Point | null = null
    let boxElement: HTMLDivElement | null = null

    const onDragStart = (e: MapMouseEvent) => {
      if (e.type === 'mousedown' && e.originalEvent.button !== 0) return
      e.preventDefault()
      e.originalEvent.stopPropagation()

      isDragging = true
      startPoint = e.point

      boxElement = document.createElement('div')
      Object.assign(boxElement.style, {
        position: 'absolute',
        border: '2px dashed #ff2d55',
        backgroundColor: 'rgba(255, 45, 85, 0.18)',
        zIndex: '9999',
        pointerEvents: 'none',
      })
      map.getCanvasContainer().appendChild(boxElement)
    }

    const onDragMove = (e: MapMouseEvent) => {
      if (!isDragging || !boxElement || !startPoint) return
      e.preventDefault()
      e.originalEvent.stopPropagation()

      const currentPoint = e.point
      const minX = Math.min(startPoint.x, currentPoint.x)
      const maxX = Math.max(startPoint.x, currentPoint.x)
      const minY = Math.min(startPoint.y, currentPoint.y)
      const maxY = Math.max(startPoint.y, currentPoint.y)

      boxElement.style.left = `${minX}px`
      boxElement.style.top = `${minY}px`
      boxElement.style.width = `${maxX - minX}px`
      boxElement.style.height = `${maxY - minY}px`
    }

    const captureCanvas = (rect: CaptureRect) => {
      const canvas = map.getCanvas()
      const pixelRatio = window.devicePixelRatio || 1
      const scaled = {
        x: rect.x * pixelRatio,
        y: rect.y * pixelRatio,
        width: rect.width * pixelRatio,
        height: rect.height * pixelRatio,
      }

      const cropCanvas = document.createElement('canvas')
      cropCanvas.width = scaled.width
      cropCanvas.height = scaled.height
      const ctx = cropCanvas.getContext('2d')

      if (ctx) {
        ctx.drawImage(
          canvas,
          scaled.x,
          scaled.y,
          scaled.width,
          scaled.height,
          0,
          0,
          scaled.width,
          scaled.height
        )
        const dataUrl = cropCanvas.toDataURL('image/png')
        setCapturedImage(dataUrl)
        setModalOpen(true)

        onDrawEnd?.({
          id: `capture-${Date.now()}`,
          tool: 'capture',
          feature: {
            type: 'Feature',
            geometry: { type: 'Polygon', coordinates: [] },
            properties: { ...rect },
          },
          coordinates: rect,
          properties: { ...rect },
        })

        toast.success(i18n.t('mapTools.capture.capturedToast'))
      }
    }

    const onDragEnd = (e: MapMouseEvent) => {
      if (!isDragging || !startPoint) return
      isDragging = false

      let rectData: CaptureRect | null = null
      if (boxElement && boxElement.parentNode) {
        const currentPoint = e.point || startPoint
        const minX = Math.min(startPoint.x, currentPoint.x)
        const maxX = Math.max(startPoint.x, currentPoint.x)
        const minY = Math.min(startPoint.y, currentPoint.y)
        const maxY = Math.max(startPoint.y, currentPoint.y)
        const width = maxX - minX
        const height = maxY - minY

        boxElement.parentNode.removeChild(boxElement)
        boxElement = null

        if (width > 20 && height > 20) {
          rectData = { x: minX, y: minY, width, height }
        }
      }

      map.dragPan?.enable()
      map.touchZoomRotate?.enable()
      map.getCanvas().style.cursor = ''
      setIsActive(false)

      if (rectData) {
        const finalRect = rectData
        map.once('render', () => captureCanvas(finalRect))
        map.triggerRepaint()
      }
    }

    map.on('mousedown', onDragStart)
    map.on('mousemove', onDragMove)
    map.on('mouseup', onDragEnd)

    return () => {
      map.off('mousedown', onDragStart)
      map.off('mousemove', onDragMove)
      map.off('mouseup', onDragEnd)
      if (boxElement && boxElement.parentNode) {
        boxElement.parentNode.removeChild(boxElement)
      }
      map.dragPan?.enable()
      map.touchZoomRotate?.enable()
      try {
        map.getCanvas().style.cursor = ''
      } catch {
        // Ignore
      }
    }
  }, [map, isActive, setIsActive, onDrawEnd])

  const handleDownload = () => {
    if (!capturedImage) return
    const a = document.createElement('a')
    a.href = capturedImage
    a.download = fileName.endsWith('.png') ? fileName : `${fileName}.png`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setModalOpen(false)
    toast.success(i18n.t('mapTools.capture.downloadedToast'))
  }

  return {
    map,
    isActive,
    setIsActive,
    modalOpen,
    setModalOpen,
    capturedImage,
    fileName,
    setFileName,
    handleDownload,
  }
}
