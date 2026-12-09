import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import PageShell from '../layouts/PageShell';
import { authAPI } from '../services/endpoints';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { REGISTER_ROLES, ROLE_HOME, registerPath, roleOption } from '../config/navigation';
import { ROLE_LABELS } from '../utils/constants';
import { Alert, ChipChoice, Field } from '../components/ui';
import PasswordField from '../components/PasswordField';

// Which kind of account a page belongs to, so a link such as "sign in to raise a request" opens
// the right option.
function roleFromPath(pathname = '') {
  if (pathname.startsWith('/donor')) return 'DONOR';
  if (pathname.startsWith('/hospital')) return 'HOSPITAL';
  if (pathname.startsWith('/blood-bank')) return 'BLOOD_BANK';
  if (pathname.startsWith('/camps/manage') || pathname.startsWith('/camps/ngo-register')) return 'CAMP_ORGANIZER';
  return null;
}

export default function LoginPage() {
  const location = useLocation();
  const [params] = useSearchParams();
  const from = location.state?.from;
  const asked = params.get('role');

  const [role, setRole] = useState(
    REGISTER_ROLES.some((r) => r.value === asked) ? asked : roleFromPath(from?.pathname) || 'DONOR',
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const option = roleOption(role);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await authAPI.emailLogin({ email: email.trim().toLowerCase(), password });
      const { token, user } = data.data;
      login(token, user);

      // The password decides which account this is. If it differs from the option chosen, say so.
      if (user.role !== role && user.role !== 'ADMIN') {
        addToast({
          title: `Signed in as ${ROLE_LABELS[user.role] || user.role}`,
          body: `That account is a ${(ROLE_LABELS[user.role] || user.role).toLowerCase()} account, not the ${option.noun} option you chose.`,
          type: 'info',
        });
      }
      // Return to the page the person was trying to reach, otherwise to their own dashboard.
      const back = from?.pathname ? `${from.pathname}${from.search || ''}` : null;
      navigate(back || user.redirectTo || ROLE_HOME[user.role] || '/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell title="Welcome back" subtitle={`Sign in to LifeLink. ${option.signIn}`} crumbs={[{ label: 'Account' }]}>
      <div className="split">
        <form className="card form" onSubmit={handleSubmit}>
          <div>
            <span className="field-label">I am a</span>
            <ChipChoice label="Account type" options={REGISTER_ROLES} value={role} onChange={setRole} />
          </div>
          {from?.pathname && <Alert tone="info">Please sign in to continue.</Alert>}
          {error && <Alert tone="danger">{error}</Alert>}
          <Field label="Email address" required>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
          </Field>
          <PasswordField id="password" label="Password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Your password" />
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Signing in…' : `Sign in as ${option.noun}`}</button>
          </div>
        </form>

        <aside className="stack">
          <div className="card">
            <h2 className="card-title">After you sign in</h2>
            <ul className="checklist">{option.after.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>
          <div className="card">
            <h2 className="card-title">New {option.noun}?</h2>
            <p className="mt-2 text-sm text-dim">{option.blurb}</p>
            <Link to={registerPath(role)} className="btn btn-primary btn-block mt-4">Register as {option.noun}</Link>
            {option.info && <Link to={option.info} className="inline-link mt-3">What this involves →</Link>}
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
