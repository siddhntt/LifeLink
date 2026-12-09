import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function PasswordField({ id, label, value, onChange, autoComplete, placeholder, error }) {
  const [shown, setShown] = useState(false);

  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label} <b className="req">*</b></label>
      <div className="relative">
        <input
          id={id}
          className="input pr-11"
          type={shown ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required
        />
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-faint hover:text-ink"
        >
          {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && <small className="hint mt-1 block text-coral-deep">{error}</small>}
    </div>
  );
}
