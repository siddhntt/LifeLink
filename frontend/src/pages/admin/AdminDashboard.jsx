import { Link } from 'react-router-dom';
import PageShell from '../../layouts/PageShell';
import { useApi } from '../../hooks/useApi';
import { adminAPI } from '../../services/endpoints';
import LoadingSpinner, { LoadError } from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { Metric } from '../../components/ui';
import { ROLE_LABELS } from '../../utils/constants';

export default function AdminDashboard() {
  const { data, error, loading, reload } = useApi(() => adminAPI.getDashboard(), []);

  return (
    <PageShell title="Admin dashboard" subtitle="How the network is doing, and what needs a decision.">
      {loading && <LoadingSpinner />}
      {error && <LoadError error={error} onRetry={reload} />}
      {data && (
        <div className="stack">
          {import.meta.env.DEV && data.demoNote && <p className="text-xs text-faint">{data.demoNote}</p>}

          <div className="metric-grid">
            <Metric value={data.activeEmergencies} label="Active emergencies" />
            <Metric value={data.pendingVerifications} label="Pending verifications" />
            <Metric value={`${data.fulfillmentRate}%`} label="Fulfilment rate" />
            <Metric value={data.donorStats?._count || 0} label="Total donors" />
          </div>

          {data.pendingVerifications > 0 && (
            <div className="callout">
              <p className="text-sm font-semibold">{data.pendingVerifications} {data.pendingVerifications === 1 ? 'item is' : 'items are'} waiting for review.</p>
              <Link to="/admin/verification" className="btn btn-primary btn-sm">Open the queue</Link>
            </div>
          )}

          <div className="grid-2">
            <section className="card">
              <h2 className="card-title">Users by role</h2>
              <ul className="mt-3 flex flex-col gap-2">
                {data.userCounts?.map((u) => (
                  <li key={u.role} className="flex justify-between text-sm">
                    <span>{ROLE_LABELS[u.role] || u.role}</span>
                    <strong>{u._count}</strong>
                  </li>
                ))}
              </ul>
              <Link to="/admin/users" className="inline-link mt-4">Manage users →</Link>
            </section>
            <section className="card">
              <h2 className="card-title">Recent emergencies</h2>
              <ul className="mt-3 flex flex-col gap-2">
                {data.recentEmergencies?.length ? data.recentEmergencies.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">{e.hospital?.name}</span>
                    <StatusBadge status={e.status} />
                  </li>
                )) : <li className="text-sm text-faint">None yet.</li>}
              </ul>
              <Link to="/admin/flagged" className="inline-link mt-4">Flagged requests →</Link>
            </section>
          </div>
        </div>
      )}
    </PageShell>
  );
}
