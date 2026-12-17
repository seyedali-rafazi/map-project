export interface PopupInfoRowProps {
  label: string
  value: string | number
  latinDigits?: boolean
}

export function PopupInfoRow({
  label,
  value,
  latinDigits = false,
}: PopupInfoRowProps) {
  return (
    <div className="ase-popup-info-row">
      <span className="ase-popup-info-label">{label}</span>
      <span className={`ase-popup-info-value ${latinDigits ? 'latin-digits' : ''}`}>
        {value}
      </span>
    </div>
  )
}
