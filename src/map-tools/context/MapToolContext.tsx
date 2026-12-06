import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

const MapToolContext = createContext<any>({
  activeTool: null,
  setActiveTool: () => {},
})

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
}: any) {
  const [internalActiveTool, setInternalActiveTool] = useState<string | null>(null)
  const activeTool =
    controlledActiveTool !== undefined ? controlledActiveTool : internalActiveTool

  useEffect(() => {
    if (controlledActiveTool !== undefined) {
      setInternalActiveTool(controlledActiveTool)
    }
  }, [controlledActiveTool])

  const handleSetActiveTool = useCallback(
    (action) => {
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

  const value = useMemo(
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

export function useMapTool() {
  return useContext(MapToolContext)
}

/**
 * Exclusive tool activation hook.
 * Activating one tool automatically deactivates any other active tool.
 */
export function useExclusiveTool(id: string): [boolean, (action: any) => void] {
  const { activeTool, setActiveTool } = useContext(MapToolContext)
  const isActive = activeTool === id

  const setIsActive = useCallback(
    (action) => {
      setActiveTool((prev) => {
        const currentlyActive = prev === id
        const next = typeof action === 'function' ? action(currentlyActive) : action
        if (next) return id
        return currentlyActive ? null : prev
      })
    },
    [id, setActiveTool]
  )

  return [isActive, setIsActive]
}
