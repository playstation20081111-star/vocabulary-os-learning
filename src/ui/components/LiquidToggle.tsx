interface LiquidToggleProps {
  id?: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}

export function LiquidToggle({
  id,
  label,
  hint,
  checked,
  onChange,
  disabled = false,
}: LiquidToggleProps) {
  return (
    <div className="liquid-toggle-row">
      <div className="liquid-toggle-copy">
        <label htmlFor={id} className="liquid-toggle-title">
          {label}
        </label>
        {hint && <span className="liquid-toggle-hint">{hint}</span>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        className="liquid-toggle"
        onClick={() => onChange(!checked)}
      >
        <span className="liquid-toggle-thumb" aria-hidden="true" />
      </button>
    </div>
  );
}
