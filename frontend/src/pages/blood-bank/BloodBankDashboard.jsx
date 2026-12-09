import { Link } from 'react-router-dom';
import { AlertTriangle, Calendar, Package } from 'lucide-react';
import PageShell from '../../layouts/PageShell';
import { useApi } from '../../hooks/useApi';
import { bloodBankAPI } from '../../services/endpoints';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { EmptyState, LoadError } from '../../components/LoadingSpinner';
import { Alert } from '../../components/ui';
import { BLOOD_GROUP_LABELS, formatDate } from '../../utils/constants';

const SETUP = {
  title: 'Register your blood bank',
  text: 'Add your blood bank’s details and location. An administrator then verifies it and you can publish stock.',
  to: '/blood-bank/register',
  label: 'Register your blood bank',
};

export default function BloodBankDashboard() {
  const { data, error, loading, reload } = useApi(() => bloodBankAPI.getDashboard(), []);

  const shell = (children, subtitle, actions) => (
    <PageShell title="Blood bank dashboard" subtitle={subtitle || 'Stock, appointments and donations.'} actions={actions}>
      {children}
    </PageShell>
  );

  if (loading) return shell(<LoadingSpinner />);
  if (error) return shell(<LoadError error={error} onRetry={reload} setup={SETUP} />);

  const { bloodBank, inventory, expiringUnits, appointments } = data;
  const verified = bloodBank?.verificationStatus === 'VERIFIED';

  return shell(
    <div className="stack">
      {!verified && (
        <Alert
          tone={bloodBank?.verificationStatus === 'REJECTED' ? 'danger' : 'warning'}
          title={bloodBank?.verificationStatus === 'REJECTED' ? 'Your blood bank was not verified' : 'Waiting for verification'}
        >
          Your stock appears in public search only after an administrator verifies your blood bank.
        </Alert>
      )}

      <div className="split">
        <section className="card">
          <div className="card-head">
            <h2 className="flex items-center gap-2"><Package className="h-5 w-5 text-coral-deep" /> Stock</h2>
            <Link to="/blood-bank/inventory" className="inline-link">Manage inventory →</Link>
          </div>
          {inventory?.length ? (
            <div className="metric-grid mt-4">
              {inventory.map((item) => (
                <div key={item.id} className="metric text-center">
                  <span className="text-sm font-bold">{BLOOD_GROUP_LABELS[item.bloodGroup]}</span>
                  <strong className={item.availableUnits <= 2 ? 'text-coral-deep' : ''}>{item.availableUnits}</strong>
                  <span>{item.availableUnits <= 2 ? 'low stock' : 'units available'}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4"><EmptyState title="No stock listed" description="Add your inventory so people can find it." action={<Link to="/blood-bank/inventory" className="btn btn-primary btn-sm">Add inventory</Link>} /></div>
          )}
        </section>

        <section className="card">
          <h2 className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-[var(--amber-deep)]" /> Expiring within 7 days</h2>
          {expiringUnits?.length ? (
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {expiringUnits.map((u) => (
                <li key={u.id}><strong>{BLOOD_GROUP_LABELS[u.bloodGroup]}</strong> · {u.availableUnits} units by {formatDate(u.expiryDate)}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-faint">No units are expiring this week.</p>
          )}
        </section>
      </div>

      <section className="card">
        <div className="card-head">
          <h2 className="flex items-center gap-2"><Calendar className="h-5 w-5 text-coral-deep" /> Upcoming appointments</h2>
          <Link to="/blood-bank/appointments" className="inline-link">Manage →</Link>
        </div>
        {appointments?.length ? (
          <ul className="mt-4 flex flex-col gap-2.5">
            {appointments.slice(0, 5).map((a) => (
              <li key={a.id} className="row-card">
                <div className="grow">
                  <strong>{a.donorProfile?.user?.fullName || 'Donor'}</strong>
                  <small>{formatDate(a.slot?.date)} · {a.slot?.startTime}</small>
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-faint">No pending appointments.</p>
        )}
      </section>
    </div>,
    bloodBank?.name,
    <StatusBadge status={bloodBank?.verificationStatus} />,
  );
}
