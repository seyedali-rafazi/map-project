import { useEffect } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { useTranslation } from 'react-i18next'
import { toast } from '../../shared/components/ui/Toast'
import type { ThemeId } from '../core/mapTypes'

const THEME_CYCLE: readonly ThemeId[] = ['osm', 'dark', 'blueprint']

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.isContentEditable) return true
  return false
}

export interface UseMapKeyboardShortcutsOptions {
  map: MapLibreMap | null
  homeCenter: [number, number]
  homeZoom: number
  theme: ThemeId
  onThemeChange: (next: ThemeId) => void
  onToggleProjection: () => void
  onToggleGraticule: () => void
  onCycleCoordFormat: () => void
  onToggleDayNight: () => void
  onOpenPrint: () => void
  onTogglePanel?: (panel: 'layers' | 'filter' | 'settings') => void
  onEscape?: () => void
  onToggleHelp: () => void
}

export function useMapKeyboardShortcuts({
  map,
  homeCenter,
  homeZoom,
  theme,
  onThemeChange,
  onToggleProjection,
  onToggleGraticule,
  onCycleCoordFormat,
  onToggleDayNight,
  onOpenPrint,
  onTogglePanel,
  onEscape,
  onToggleHelp,
}: UseMapKeyboardShortcutsOptions): void {
  const { t } = useTranslation()

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return

      // Intercept Ctrl/Cmd+P for Map Report PDF Export
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyP') {
        e.preventDefault()
        onOpenPrint()
        return
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return

      // Help modal: ? or Shift+/
      if (e.key === '?' || (e.shiftKey && e.code === 'Slash')) {
        e.preventDefault()
        onToggleHelp()
        return
      }

      switch (e.code) {
        case 'Equal':
        case 'NumpadAdd':
          e.preventDefault()
          map?.zoomIn()
          break
        case 'Minus':
        case 'NumpadSubtract':
          e.preventDefault()
          map?.zoomOut()
          break
        case 'KeyH':
        case 'Digit0':
          if (!map) return
          e.preventDefault()
          map.flyTo({
            center: homeCenter,
            zoom: homeZoom,
            pitch: 0,
            bearing: 0,
            essential: true,
          })
          toast.info(t('mapTools.navigator.returnedHome'))
          break
        case 'KeyN':
          if (!map) return
          e.preventDefault()
          map.easeTo({
            bearing: 0,
            pitch: 0,
            duration: 450,
            essential: true,
          })
          break
        case 'KeyF':
          e.preventDefault()
          if (!document.fullscreenElement) {
            void document.documentElement.requestFullscreen().catch(() => {})
          } else {
            void document.exitFullscreen().catch(() => {})
          }
          break
        case 'KeyG':
          e.preventDefault()
          onToggleGraticule()
          break
        case 'KeyC':
          e.preventDefault()
          onCycleCoordFormat()
          break
        case 'KeyB': {
          e.preventDefault()
          const idx = THEME_CYCLE.indexOf(theme)
          const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length]
          onThemeChange(next)
          toast.success(
            t('mapTools.basemap.switchedBasemap', {
              name: t(`basemaps.${next}.name`),
            })
          )
          break
        }
        case 'KeyL':
          e.preventDefault()
          onToggleDayNight()
          break
        case 'KeyP':
          e.preventDefault()
          onOpenPrint()
          break
        case 'Digit1':
          e.preventDefault()
          onTogglePanel?.('layers')
          break
        case 'Digit2':
          e.preventDefault()
          onTogglePanel?.('filter')
          break
        case 'Digit3':
          e.preventDefault()
          onToggleProjection()
          break
        case 'Digit4':
          e.preventDefault()
          onTogglePanel?.('settings')
          break
        case 'Escape':
          onEscape?.()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    map,
    homeCenter,
    homeZoom,
    theme,
    onThemeChange,
    onToggleProjection,
    onToggleGraticule,
    onCycleCoordFormat,
    onToggleDayNight,
    onOpenPrint,
    onTogglePanel,
    onEscape,
    onToggleHelp,
    t,
  ])
}
