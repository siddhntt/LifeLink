import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { BLOOD_GROUPS, BLOOD_GROUP_LABELS } from '../utils/constants';

const ALERT_ICONS = { info: Info, success: CheckCircle2, warning: AlertTriangle, danger: XCircle };

export function Alert({ tone = 'info', title, children, className = '' }) {
  const Icon = ALERT_ICONS[tone];
  return (
    <div className={`alert alert-${tone} ${className}`} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon aria-hidden="true" />
      <div className="min-w-0">
        {title && <strong>{title}</strong>}
        {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
      </div>
    </div>
  );
}

// A label that wraps its control, so clicking the text focuses the field.
export function Field({ label, required, hint, children, className = '' }) {
  return (
    <label className={`field ${className}`}>
      <span>
        {label}
        {required && <b className="req"> *</b>}
      </span>
      {children}
      {hint && <small className="hint mt-1 block">{hint}</small>}
    </label>
  );
}

export function GroupChips({ value, onChange, label = 'Blood group' }) {
  return (
    <div role="radiogroup" aria-label={label} className="chip-grid">
      {BLOOD_GROUPS.map((group) => (
        <button
          key={group}
          type="button"
          role="radio"
          aria-checked={value === group}
          className={`chip ${value === group ? 'active' : ''}`}
          onClick={() => onChange(group)}
        >
          {BLOOD_GROUP_LABELS[group]}
        </button>
      ))}
    </div>
  );
}

export function ChipChoice({ options, value, onChange, label }) {
  return (
    <div className="chip-row" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          className={`chip ${value === option.value ? 'active' : ''}`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Metric({ value, label }) {
  return (
    <div className="metric">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

export function Fact({ label, children }) {
  return (
    <div className="fact">
      <small>{label}</small>
      <strong>{children}</strong>
    </div>
  );
}

export function StepHead({ number, title }) {
  return (
    <div className="step-head">
      <span>{number}</span>
      <h2>{title}</h2>
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} className="switch-row" onClick={() => onChange(!checked)}>
      <span>
        <strong>{label}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <span className="switch" />
    </button>
  );
}
