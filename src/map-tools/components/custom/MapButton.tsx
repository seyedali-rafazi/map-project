import { useMapInstance } from '../../context/MapInstanceContext'
import { useAccordionContext } from '../../context/AccordionContext'
import MapControlBox from '../ui/MapControlBox'
import { isDarkColor } from '../../utils/colorUtils'

export function MapButton({
  icon,
  children,
  tooltip,
  title,
  label,
  active = false,
  disabled = false,
  onClick,
  position,
  margin,
  backgroundColor,
  color,
  size,
  badge,
  style,
  className = '',
  id,
}) {
  const { isInAccordion } = useAccordionContext()
  const map = useMapInstance()

  const isStandalone = Boolean(position) || !isInAccordion
  const isDark = isDarkColor(backgroundColor)
  const effectiveTooltip = tooltip || title || label

  const handleClick = (e) => {
    if (disabled) return
    onClick?.(e, map)
  }

  const buttonSize = size ?? (isStandalone ? 32 : 36)

  const buttonElement = (
    <button
      id={id}
      type="button"
      className={`mlt-icon-btn ${active ? 'active mlt-icon-btn-active' : ''} ${className}`.trim()}
      style={{
        width: buttonSize,
        height: buttonSize,
        position: 'relative',
        ...(color ? { color } : {}),
        ...(!isStandalone ? style : {}),
      }}
      onClick={handleClick}
      title={effectiveTooltip}
      aria-label={effectiveTooltip}
      disabled={disabled}
    >
      {icon}
      {children}
      {label && !icon && !children && (
        <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>{label}</span>
      )}
      {badge !== undefined && <span className="mlt-button-badge">{badge}</span>}
    </button>
  )

  if (isStandalone) {
    return (
      <MapControlBox position={position ?? 'bottom-right'} margin={margin}>
        <div
          className={`mlt-panel mlt-view-control ${isDark ? 'mlt-dark' : ''}`.trim()}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '4px',
            width: 'fit-content',
            ...(backgroundColor ? { background: backgroundColor } : {}),
            ...style,
          }}
        >
          {buttonElement}
        </div>
      </MapControlBox>
    )
  }

  return buttonElement
}

export default MapButton
