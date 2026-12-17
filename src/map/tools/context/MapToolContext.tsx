import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import type {
  DrawEventPayload,
  ExtraAction,
  ToolsConfigMap,
} from '../types/mapTools.types'

type SetActiveToolAction =
  | string
  | null
  | ((prev: string | null) => string | null)

export interface MapToolContextValue {
  activeTool: string | null
  setActiveTool: (action: SetActiveToolAction) => void
  toolsConfig?: ToolsConfigMap
  afterDrawMode: 'modal' | 'auto-save'
  extraActions?: ExtraAction[]
  onDrawEnd?: (event: DrawEventPayload) => void
  onDrawStart?: (tool: string) => void
  onDrawChange?: (event: DrawEventPayload) => void
  onDrawDelete?: (event: { id: string; tool: string }) => void
  themeColor?: string
  modalBackground?: string
  modalStyle?: CSSProperties
  popoverBackground?: string
  popoverStyle?: CSSProperties
}

const MapToolContext = createContext<MapToolContextValue>({
  activeTool: null,
  setActiveTool: () => {},
  afterDrawMode: 'modal',
})

export interface MapToolProviderProps {
  children: ReactNode
  activeTool?: string | null
  onActiveToolChange?: (tool: string | null) => void
  toolsConfig?: ToolsConfigMap
  afterDrawMode?: 'modal' | 'auto-save'
  extraActions?: ExtraAction[]
  onDrawEnd?: (event: DrawEventPayload) => void
  onDrawStart?: (tool: string) => void
  onDrawChange?: (event: DrawEventPayload) => void
  onDrawDelete?: (event: { id: string; tool: string }) => void
  themeColor?: string
  modalBackground?: string
  modalStyle?: CSSProperties
  popoverBackground?: string
  popoverStyle?: CSSProperties
}

export function MapToolProvider({
  children,
  activeTool: controlledActiveTool,
  onActiveToolChange,
  toolsConfig,
  afterDrawMode = 'modal',
  extraActions,
  onDrawEnd,
  onDrawStart,
  onDrawChange,
  onDrawDelete,
  themeColor,
  modalBackground,
  modalStyle,
  popoverBackground,
  popoverStyle,
}: MapToolProviderProps) {
  const [internalActiveTool, setInternalActiveTool] = useState<string | null>(
    null
  )
  const activeTool =
    controlledActiveTool !== undefined
      ? controlledActiveTool
      : internalActiveTool

  useEffect(() => {
    if (controlledActiveTool !== undefined) {
      setInternalActiveTool(controlledActiveTool)
    }
  }, [controlledActiveTool])

  const handleSetActiveTool = useCallback(
    (action: SetActiveToolAction) => {
      setInternalActiveTool((prev) => {
        const current =
          controlledActiveTool !== undefined ? controlledActiveTool : prev
        const next = typeof action === 'function' ? action(current) : action
        if (next && next !== current && onDrawStart) {
          onDrawStart(next)
        }
        onActiveToolChange?.(next)
        return next
      })
    },
    [controlledActiveTool, onActiveToolChange, onDrawStart]
  )

  const value = useMemo<MapToolContextValue>(
    () => ({
      activeTool,
      setActiveTool: handleSetActiveTool,
      toolsConfig,
      afterDrawMode,
      extraActions,
      onDrawEnd,
      onDrawStart,
      onDrawChange,
      onDrawDelete,
      themeColor,
      modalBackground,
      modalStyle,
      popoverBackground,
      popoverStyle,
    }),
    [
      activeTool,
      handleSetActiveTool,
      toolsConfig,
      afterDrawMode,
      extraActions,
      onDrawEnd,
      onDrawStart,
      onDrawChange,
      onDrawDelete,
      themeColor,
      modalBackground,
      modalStyle,
      popoverBackground,
      popoverStyle,
    ]
  )

  return (
    <MapToolContext.Provider value={value}>{children}</MapToolContext.Provider>
  )
}

export function useMapTool(): MapToolContextValue {
  return useContext(MapToolContext)
}

export function useExclusiveTool(
  id: string
): [boolean, (action: boolean | ((prev: boolean) => boolean)) => void] {
  const { activeTool, setActiveTool } = useContext(MapToolContext)
  const isActive = activeTool === id

  const setIsActive = useCallback(
    (action: boolean | ((prev: boolean) => boolean)) => {
      setActiveTool((prev) => {
        const currentlyActive = prev === id
        const next =
          typeof action === 'function' ? action(currentlyActive) : action
        if (next) return id
        return currentlyActive ? null : prev
      })
    },
    [id, setActiveTool]
  )

  return [isActive, setIsActive]
}
