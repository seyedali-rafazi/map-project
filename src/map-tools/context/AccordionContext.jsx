import { createContext, useContext } from 'react'

export const AccordionContext = createContext({
  isInAccordion: false,
})

export function AccordionContextProvider({ children, value }) {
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
