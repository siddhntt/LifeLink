import { Link } from 'react-router-dom';
import { AlertTriangle, Plus, Radio } from 'lucide-react';
import PageShell from '../../layouts/PageShell';
import { useSocketReload } from '../../context/SocketContext';
import { useApi } from '../../hooks/useApi';
import { hospitalAPI } from '../../services/endpoints';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { EmptyState, LoadError } from '../../components/LoadingSpinner';
import { Alert } from '../../components/ui';
import { BLOOD_GROUP_LABELS, formatDateTime } from '../../utils/constants';

const SETUP = {
  title: 'Register your hospital',
  text: 'Add your hospital’s details and location. An administrator then verifies it, and you can raise emergency requests.',
  to: '/hospital/register',
  label: 'Register your hospital',
};

export default function HospitalDashboard() {
  const { data, error, loading, reload } = useApi(() => hospitalAPI.getDashboard(), []);

  // Donor responses and status changes arrive over the socket: refresh quietly.
  useSocketReload(['emergency:donor-response', 'emergency:notification-sent', 'emergency:radius-expanded', 'emergency:fulfilled'], reload);

  const shell = (children, actions, subtitle) => (
    <PageShell title="Hospital dashboard" subtitle={subtitle || 'Emergency requests and donor responses.'} actions={actions}>
      {children}
    </PageShell>
  );

  if (loading) return shell(<LoadingSpinner />);
  if (error) return shell(<LoadError error={error} onRetry={reload} setup={SETUP} />);

  const { hospital, activeEmergencies, requestHistory } = data;
  const verified = hospital?.verificationStatus === 'VERIFIED';

  return shell(
    <div className="stack">
      {!verified && (
        <Alert
          tone={hospital?.verificationStatus === 'REJECTED' ? 'danger' : 'warning'}
          title={hospital?.verificationStatus === 'REJECTED' ? 'Your hospital was not verified' : 'Waiting for verification'}
        >
          {hospital?.verificationStatus === 'REJECTED'
            ? 'Please check your details in your profile, or contact an administrator.'
            : 'An administrator is reviewing your hospital. You can raise emergency requests as soon as it is verified.'}
        </Alert>
      )}

      <section className="card">
        <div className="card-head">
          <h2 className="flex items-center gap-2"><Radio className="h-5 w-5 text-coral-deep" /> Active emergencies</h2>
          <Link to="/hospital/requests" className="inline-link">All emergencies →</Link>
        </div>
        {activeEmergencies?.length ? (
          <ul className="mt-4 flex flex-col gap-2.5">
            {activeEmergencies.map((req) => (
              <li key={req.id}>
                <Link to={`/hospital/requests/${req.id}`} className="row-card">
                  <span className="avatar" aria-hidden="true"><AlertTriangle className="h-5 w-5" /></span>
                  <div className="grow">
                    <strong>{BLOOD_GROUP_LABELS[req.bloodGroup]} · {req.requiredUnits} {req.requiredUnits === 1 ? 'unit' : 'units'}</strong>
                    <small>Notified {req.notifiedCount} · Accepted {req.acceptedUnits}/{req.requiredUnits} · Radius {req.currentRadiusKm} km</small>
                  </div>
                  <StatusBadge status={req.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4">
            <EmptyState
              title="No active emergencies"
              description="Raise an emergency request when blood is urgently needed."
              action={verified && <Link to="/hospital/requests/new" className="btn btn-primary btn-sm">Raise an emergency request</Link>}
            />
          </div>
        )}
      </section>

      <div className="grid-2">
        <section className="card">
          <h2 className="card-title">Recent requests</h2>
          {requestHistory?.length ? (
            <ul className="mt-3 flex flex-col gap-2">
              {requestHistory.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <Link to={`/hospital/requests/${r.id}`} className="row-card !p-3">
                    <div className="grow">
                      <strong>{BLOOD_GROUP_LABELS[r.bloodGroup]} × {r.requiredUnits}</strong>
                      <small>{formatDateTime(r.createdAt)}</small>
                    </div>
                    <StatusBadge status={r.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-faint">Nothing yet.</p>
          )}
        </section>

        <section className="card">
          <h2 className="card-title">Quick links</h2>
          <ul className="mt-3 flex flex-col gap-2">
            <li><Link to="/blood-search" className="inline-link">Search blood bank stock →</Link></li>
            <li><Link to="/hospital/blood-requests" className="inline-link">Routine blood requests →</Link></li>
            <li><Link to="/hospital/profile" className="inline-link">Hospital profile →</Link></li>
          </ul>
        </section>
      </div>
    </div>,
    verified
      ? <Link to="/hospital/requests/new" className="btn btn-primary btn-sm"><Plus className="h-4 w-4" /> Emergency request</Link>
      : <StatusBadge status="PENDING" label="Pending verification" />,
    hospital?.name,
  );
}
