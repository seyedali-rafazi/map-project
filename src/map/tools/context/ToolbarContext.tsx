import { createContext, useContext, useState, type ReactNode } from 'react'

export interface ToolbarContextValue {
  toolbarElement: HTMLDivElement | null
  setToolbarElement: (el: HTMLDivElement | null) => void
}

export const ToolbarContext = createContext<ToolbarContextValue>({
  toolbarElement: null,
  setToolbarElement: () => {},
})

export function ToolbarProvider({ children }: { children: ReactNode }) {
  const [toolbarElement, setToolbarElement] = useState<HTMLDivElement | null>(
    null
  )

  return (
    <ToolbarContext.Provider value={{ toolbarElement, setToolbarElement }}>
      {children}
    </ToolbarContext.Provider>
  )
}

export function useToolbarContext(): ToolbarContextValue {
  return useContext(ToolbarContext)
}
