import { createPortal } from 'react-dom'
import { ExpandableBox } from '../ui/ExpandableBox'
import { MapControlBox } from '../ui/MapControlBox'
import { useToolbarContext } from '../../context/ToolbarContext'
import { AccordionGroupProvider } from '../../context/AccordionGroupContext'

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
}) {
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

export default MapAccordion
