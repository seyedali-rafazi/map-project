import { createContext, useContext } from 'react'

export const AccordionContext = createContext<any>({
  isInAccordion: false,
})

export function AccordionContextProvider({ children, value }: any) {
  return (
    <AccordionContext.Provider value={value}>
      {children}
    </AccordionContext.Provider>
  )
}

export function useAccordionContext() {
  return useContext(AccordionContext)
}

export default AccordionContext
