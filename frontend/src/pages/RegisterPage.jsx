import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import PageShell from '../layouts/PageShell';
import { authAPI } from '../services/endpoints';
import { useAuth } from '../context/AuthContext';
import { REGISTER_ROLES, ROLE_HOME } from '../config/navigation';
import { Alert, ChipChoice, Field } from '../components/ui';
import PasswordField from '../components/PasswordField';

// Where each kind of account finishes setting itself up.
const PROFILE_ROUTES = {
  DONOR: '/donor/profile',
  HOSPITAL: '/hospital/register',
  BLOOD_BANK: '/blood-bank/register',
  CAMP_ORGANIZER: '/camps/ngo-register',
};

const NEXT_STEPS = {
  DONOR: ['Complete your donor profile', 'LifeLink checks your eligibility for you', 'You are alerted when a hospital near you needs a compatible group'],
  HOSPITAL: ['Add your hospital details and location', 'An administrator verifies your hospital', 'Then you can raise emergency requests and watch donors respond'],
  BLOOD_BANK: ['Add your blood bank details and location', 'An administrator verifies it', 'Then you can publish stock and manage appointments'],
  CAMP_ORGANIZER: ['Add your organisation details', 'An administrator verifies it', 'Then you can list camps; each camp is approved before it is public'],
};

// What to have to hand, so nobody is stopped halfway through the next form.
const READY = {
  DONOR: ['Your blood group, date of birth and weight', 'The date of your last donation, if any', 'Your location (your browser will ask)'],
  HOSPITAL: ['Hospital name, address and phone number', 'The name of your authorised representative', 'Registration or licence number, if you have one', 'Your location (your browser will ask)'],
  BLOOD_BANK: ['Blood bank name, address and phone number', 'Registration or licence number, if you have one', 'Your location: register while you are at the blood bank', 'Your stock by blood group, with expiry dates'],
  CAMP_ORGANIZER: ['Organisation name and your representative’s name', 'Phone number and address', 'Registration number, if you have one', 'Details of your first camp: date, hours, venue, expected donors'],
};

export default function RegisterPage() {
  const [params] = useSearchParams();
  const asked = params.get('role');
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: REGISTER_ROLES.some((r) => r.value === asked) ? asked : 'DONOR',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const role = REGISTER_ROLES.find((r) => r.value === form.role);

  const validate = () => {
    if (form.fullName.trim().length < 2) return 'Full name must be at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Please enter a valid email address.';
    if (form.password.length < 8) return 'Password must be at least 8 characters.';
    if (form.password !== form.confirmPassword) return 'Passwords do not match.';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { data } = await authAPI.register({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        role: form.role,
      });
      login(data.data.token, data.data.user);
      navigate(data.data.isNewUser ? PROFILE_ROUTES[form.role] : data.data.user.redirectTo || ROLE_HOME[form.role], { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell title="Join LifeLink" subtitle="Create your account. It is free." crumbs={[{ label: 'Account' }]}>
      <div className="split">
        <form className="card form" onSubmit={handleSubmit} noValidate>
          <div>
            <span className="field-label">I am a</span>
            <ChipChoice label="Account type" options={REGISTER_ROLES} value={form.role} onChange={(value) => setForm((f) => ({ ...f, role: value }))} />
            <p className="hint mt-2">{role.blurb}</p>
          </div>
          {error && <Alert tone="danger">{error}</Alert>}
          <Field label={form.role === 'DONOR' ? 'Full name' : 'Your name'} required>
            <input className="input" value={form.fullName} onChange={set('fullName')} placeholder="Your full name" autoComplete="name" />
          </Field>
          <Field label="Email address" required>
            <input className="input" type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" />
          </Field>
          <div className="form-row">
            <PasswordField
              id="reg-password"
              label="Password"
              value={form.password}
              onChange={set('password')}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              error={form.password.length > 0 && form.password.length < 8 ? 'Use at least 8 characters.' : ''}
            />
            <PasswordField
              id="reg-confirm"
              label="Confirm password"
              value={form.confirmPassword}
              onChange={set('confirmPassword')}
              autoComplete="new-password"
              placeholder="Repeat your password"
              error={form.confirmPassword.length > 0 && form.password !== form.confirmPassword ? 'Passwords do not match.' : ''}
            />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
          </div>
        </form>

        <aside className="stack">
          <div className="card">
            <h2 className="card-title">Have these ready</h2>
            <ul className="checklist">
              {READY[form.role].map((item) => <li key={item}>{item}</li>)}
            </ul>
            {role.info && <Link to={role.info} className="inline-link mt-3">Read what this involves →</Link>}
          </div>
          <div className="card">
            <h2 className="card-title">What happens next</h2>
            <ul className="checklist">
              {NEXT_STEPS[form.role].map((step) => <li key={step}>{step}</li>)}
            </ul>
            <p className="mt-4 text-sm text-dim">
              Already registered? <Link to="/login" className="inline-link">Sign in</Link>
            </p>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
