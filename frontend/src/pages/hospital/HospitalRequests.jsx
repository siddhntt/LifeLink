import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import PageShell from '../../layouts/PageShell';
import { useSocketReload } from '../../context/SocketContext';
import { useApi } from '../../hooks/useApi';
import { emergencyAPI } from '../../services/endpoints';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { EmptyState, LoadError } from '../../components/LoadingSpinner';
import { BLOOD_GROUP_LABELS, formatDateTime } from '../../utils/constants';

export default function HospitalRequests() {
  const { data: requests, error, loading, reload } = useApi(() => emergencyAPI.list(), []);

  // Donor responses and status changes arrive over the socket: refresh quietly.
  useSocketReload(['emergency:donor-response', 'emergency:fulfilled', 'emergency:notification-sent', 'emergency:radius-expanded'], reload);

  return (
    <PageShell
      title="Emergency requests"
      subtitle="Every emergency your hospital has raised."
      crumbs={[{ label: 'Hospital', to: '/hospital/dashboard' }]}
      actions={<Link to="/hospital/requests/new" className="btn btn-primary btn-sm"><Plus className="h-4 w-4" /> New request</Link>}
    >
      {loading && <LoadingSpinner />}
      {error && <LoadError error={error} onRetry={reload} setup={{ title: 'Register your hospital', text: 'You need a hospital profile first.', to: '/hospital/register', label: 'Register your hospital' }} />}
      {!loading && !error && (requests.length ? (
        <ul className="flex flex-col gap-2.5">
          {requests.map((r) => (
            <li key={r.id}>
              <Link to={`/hospital/requests/${r.id}`} className="row-card">
                <span className="avatar" aria-hidden="true">{BLOOD_GROUP_LABELS[r.bloodGroup]}</span>
                <div className="grow">
                  <strong>{r.requiredUnits} {r.requiredUnits === 1 ? 'unit' : 'units'} needed</strong>
                  <small>Notified {r.notifiedCount} · Accepted {r.acceptedUnits}/{r.requiredUnits} · {formatDateTime(r.createdAt)}</small>
                </div>
                <StatusBadge status={r.status} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No requests yet"
          description="Raise an emergency request when blood is urgently needed."
          action={<Link to="/hospital/requests/new" className="btn btn-primary btn-sm">New emergency request</Link>}
        />
      ))}
    </PageShell>
  );
}
