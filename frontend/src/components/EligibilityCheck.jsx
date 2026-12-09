import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME, registerPath } from '../config/navigation';
import { formatDate } from '../utils/constants';
import { Alert, Field } from './ui';

// The same limits the server uses when it ranks donors (backend eligibilityService).
const RULES = { minAge: 18, maxAge: 65, minWeight: 45, gapMen: 90, gapOthers: 120, minHb: 12.5 };

const HEALTH_FLAGS = [
  'A doctor told me not to donate blood',
  'I take regular medicine for a long-term condition',
  'I had surgery, a transfusion, a tattoo or a piercing in the last 12 months',
];

function checkEligibility({ age, weight, gender, lastDonation, hb, flags }) {
  const reasons = [];
  const gap = gender === 'MALE' ? RULES.gapMen : RULES.gapOthers;
  let nextDate = null;

  if (age < RULES.minAge || age > RULES.maxAge) reasons.push(`Donors must be ${RULES.minAge}–${RULES.maxAge} years old.`);
  if (weight < RULES.minWeight) reasons.push(`Donors must weigh at least ${RULES.minWeight} kg.`);
  if (hb && hb < RULES.minHb) reasons.push(`Haemoglobin is usually at least ${RULES.minHb} g/dL.`);
  if (lastDonation) {
    const last = new Date(lastDonation);
    const days = Math.floor((Date.now() - last.getTime()) / 86400000);
    if (days < gap) {
      nextDate = new Date(last.getTime() + gap * 86400000);
      reasons.push(`Wait ${gap} days between donations. You can donate again from ${formatDate(nextDate)}.`);
    }
  }
  if (flags.some(Boolean)) reasons.push('Something you ticked needs the blood bank doctor to decide.');

  return { ok: reasons.length === 0, reasons, gap };
}

export default function EligibilityCheck() {
  const { user } = useAuth();
  const [form, setForm] = useState({ age: '', weight: '', gender: 'MALE', lastDonation: '', hb: '' });
  const [flags, setFlags] = useState(HEALTH_FLAGS.map(() => false));
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const age = Number(form.age);
    const weight = Number(form.weight);
    if (!age || age < 1 || age > 120) return setError('Please enter a valid age.');
    if (!weight || weight < 1) return setError('Please enter your weight in kg.');
    setError('');
    setResult(checkEligibility({ age, weight, gender: form.gender, lastDonation: form.lastDonation, hb: Number(form.hb) || 0, flags }));
  };

  return (
    <div>
      <form className="form" onSubmit={submit} noValidate>
        <div className="form-row">
          <Field label="Age" required><input className="input" type="number" min="1" max="120" inputMode="numeric" value={form.age} onChange={set('age')} placeholder="e.g. 28" /></Field>
          <Field label="Weight (kg)" required><input className="input" type="number" min="1" inputMode="decimal" value={form.weight} onChange={set('weight')} placeholder="e.g. 62" /></Field>
        </div>
        <div className="form-row">
          <Field label="Gender" hint="The gap between donations is 90 days for men and 120 days for others.">
            <select className="input" value={form.gender} onChange={set('gender')}>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other / prefer not to say</option>
            </select>
          </Field>
          <Field label="Last donation (if any)">
            <input className="input" type="date" max={new Date().toISOString().slice(0, 10)} value={form.lastDonation} onChange={set('lastDonation')} />
          </Field>
        </div>
        <Field label="Haemoglobin, g/dL (optional)">
          <input className="input" type="number" step="0.1" min="1" inputMode="decimal" value={form.hb} onChange={set('hb')} placeholder="e.g. 13.5" />
        </Field>
        <fieldset>
          <legend className="field-label">Has any of this applied to you?</legend>
          <div className="flex flex-col gap-2">
            {HEALTH_FLAGS.map((text, i) => (
              <label key={text} className="flex items-start gap-3 rounded-xl border border-line-strong bg-bg p-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-coral-deep"
                  checked={flags[i]}
                  onChange={(e) => setFlags(flags.map((f, j) => (j === i ? e.target.checked : f)))}
                />
                <span>{text}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {error && <Alert tone="danger">{error}</Alert>}
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">See my result</button>
        </div>
      </form>

      {result && (
        <div className="mt-5 space-y-3" aria-live="polite">
          <Alert tone={result.ok ? 'success' : 'warning'} title={result.ok ? 'You may be able to donate' : 'You may not be able to donate right now'}>
            {result.ok
              ? 'Your answers look fine. A doctor at the blood bank checks you on the day and makes the final decision.'
              : 'Please check with a doctor or your nearest blood bank.'}
          </Alert>
          {result.reasons.length > 0 && (
            <ul className="checklist">{result.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          )}
          <div className="form-actions">
            {!user && <Link className="btn btn-primary btn-sm" to={registerPath('DONOR')}>{result.ok ? 'Register as a donor' : 'Register to be alerted later'}</Link>}
            {user?.role === 'DONOR' && <Link className="btn btn-primary btn-sm" to={ROLE_HOME.DONOR}>Go to your dashboard</Link>}
            <Link className="btn btn-outline btn-sm" to="/camps">Find a camp</Link>
          </div>
        </div>
      )}
    </div>
  );
}
