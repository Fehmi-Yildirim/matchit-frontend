import { useId } from 'react'
import './Toggle.css'

interface ToggleProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
  id?: string
}

function Toggle({
  label,
  checked,
  onChange,
  disabled = false,
  id,
}: ToggleProps) {
  const generatedId = useId()
  const inputId = id ?? `toggle-${generatedId}`

  return (
    <label
      className={`global-toggle${disabled ? ' global-toggle--disabled' : ''}`}
      htmlFor={inputId}
    >
      <span className="global-toggle__label">{label}</span>

      <input
        id={inputId}
        className="global-toggle__input"
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />

      <span className="global-toggle__track" aria-hidden="true">
        <span className="global-toggle__thumb" />
      </span>
    </label>
  )
}

export default Toggle
