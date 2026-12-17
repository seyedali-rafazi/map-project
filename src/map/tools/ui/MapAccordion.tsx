import type { CSSProperties, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AccordionGroupProvider } from '../context/AccordionGroupContext'
import { useToolbarContext } from '../context/ToolbarContext'
import type { ControlMargin, ControlPosition } from '../types/mapTools.types'
import { ExpandableBox } from './ExpandableBox'
import { MapControlBox } from './MapControlBox'

export interface MapAccordionProps {
  title?: string
  label?: string
  accordionText?: string
  icon?: ReactNode
  accordionIcon?: ReactNode
  id?: string
  tooltip?: string
  footer?: ReactNode
  position?: ControlPosition | 'toolbar'
  margin?: ControlMargin
  backgroundColor?: string
  accordionBackground?: string
  style?: CSSProperties
  className?: string
  independent?: boolean
  children?: ReactNode
}

export function MapAccordion({
  title,
  label,
  accordionText,
  icon,
  accordionIcon,
  id,
  tooltip,
  footer,
  position,
  margin,
  backgroundColor,
  accordionBackground,
  style,
  className = '',
  independent = false,
  children,
}: MapAccordionProps) {
  const { toolbarElement } = useToolbarContext()

  const effectiveTitle = title ?? label ?? accordionText ?? 'TOOLS'
  const effectiveIcon = icon ?? accordionIcon
  const effectiveId = id ?? effectiveTitle
  const effectiveBg = accordionBackground ?? backgroundColor

  const boxContent = (
    <ExpandableBox
      id={effectiveId}
      accordionText={effectiveTitle}
      accordionIcon={effectiveIcon}
      tooltip={tooltip}
      footer={footer}
      backgroundColor={effectiveBg}
      style={style}
      className={className}
    >
      {children}
    </ExpandableBox>
  )

  const wrappedContent = independent ? (
    <AccordionGroupProvider>{boxContent}</AccordionGroupProvider>
  ) : (
    boxContent
  )

  if (position && position !== 'toolbar') {
    return (
      <MapControlBox position={position} margin={margin}>
        {wrappedContent}
      </MapControlBox>
    )
  }

  if (toolbarElement) {
    return createPortal(wrappedContent, toolbarElement)
  }

  return (
    <MapControlBox position="top-right" margin={margin}>
      {wrappedContent}
    </MapControlBox>
  )
}
