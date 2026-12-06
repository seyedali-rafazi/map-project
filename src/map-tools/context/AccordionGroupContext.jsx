import { createContext, useContext, useMemo, useState } from 'react'

const AccordionGroupContext = createContext(null)

export function AccordionGroupProvider({ children }) {
  const [openId, setOpenId] = useState(null)
  const value = useMemo(() => ({ openId, setOpenId }), [openId])

  return (
    <AccordionGroupContext.Provider value={value}>
      {children}
    </AccordionGroupContext.Provider>
  )
}

export function useAccordionGroupItem(id) {
  const group = useContext(AccordionGroupContext)
  const [localExpanded, setLocalExpanded] = useState(false)

  if (!group) {
    return { expanded: localExpanded, setExpanded: setLocalExpanded }
  }

  return {
    expanded: group.openId === id,
    setExpanded: (expanded) => group.setOpenId(expanded ? id : null),
  }
}
