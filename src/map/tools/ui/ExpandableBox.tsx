import type { CSSProperties, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { isDarkColor } from '../../../shared/utils/color'
import { AccordionContextProvider } from '../context/AccordionContext'
import { useAccordionGroupItem } from '../context/AccordionGroupContext'
import { ArrowUpIcon } from './Icons'

export interface ExpandableBoxProps {
  children?: ReactNode
  accordionText: string
  accordionIcon?: ReactNode
  id?: string
  tooltip?: string
  footer?: ReactNode
  backgroundColor?: string
  style?: CSSProperties
  className?: string
}

export function ExpandableBox({
  children,
  accordionText,
  accordionIcon,
  id,
  tooltip,
  footer,
  backgroundColor,
  style,
  className = '',
}: ExpandableBoxProps) {
  const { t } = useTranslation()
  const effectiveId = id ?? accordionText
  const { expanded, setExpanded } = useAccordionGroupItem(effectiveId)
  const isDark = isDarkColor(backgroundColor)

  const containerStyle: CSSProperties = {
    ...(backgroundColor ? { background: backgroundColor } : {}),
    ...style,
  }

  return (
    <div
      className={`mlt-expandable-box ${expanded ? 'expanded' : ''} ${isDark ? 'mlt-dark' : ''} ${className}`.trim()}
      style={containerStyle}
      title={
        tooltip || t('mapTools.accordions.toolsTooltip', { name: accordionText })
      }
    >
      <button
        type="button"
        className={`mlt-accordion-toggle ${expanded ? 'expanded' : ''}`}
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
      >
        {accordionIcon}
        <span className="mlt-accordion-title">{accordionText}</span>
      </button>

      <div
        className={`mlt-accordion-body ${expanded ? 'expanded' : ''}`}
        aria-hidden={!expanded}
      >
        <div className="mlt-accordion-inner">
          <AccordionContextProvider
            value={{
              isInAccordion: true,
              accordionId: effectiveId,
              backgroundColor,
              isDark,
            }}
          >
            {children}
          </AccordionContextProvider>

          <div className="mlt-divider" />

          <button
            type="button"
            className="mlt-icon-btn mlt-accordion-collapse-btn"
            style={{ width: 28, height: 28 }}
            onClick={() => setExpanded(false)}
            title={t('mapTools.common.collapse')}
            tabIndex={expanded ? 0 : -1}
          >
            <ArrowUpIcon size={14} />
          </button>
        </div>
      </div>

      {footer && (
        <div
          style={{
            width: '100%',
            padding: '4px',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          {footer}
        </div>
      )}
    </div>
  )
}
