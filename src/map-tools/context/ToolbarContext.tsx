import { createContext, useContext, useState } from 'react'

export const ToolbarContext = createContext<any>({
  toolbarElement: null,
  setToolbarElement: () => {},
})

export function ToolbarProvider({ children }) {
  const [toolbarElement, setToolbarElement] = useState(null)

  return (
    <ToolbarContext.Provider value={{ toolbarElement, setToolbarElement }}>
      {children}
    </ToolbarContext.Provider>
  )
}

export function useToolbarContext() {
  return useContext(ToolbarContext)
}

export default ToolbarContext
