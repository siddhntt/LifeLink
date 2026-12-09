import { useState } from 'react';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import PageShell from '../../layouts/PageShell';
import { adminAPI } from '../../services/endpoints';
import { errorMessage, useApi } from '../../hooks/useApi';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { EmptyState, LoadError } from '../../components/LoadingSpinner';
import { Alert } from '../../components/ui';
import { BLOOD_GROUP_LABELS, formatDateTime } from '../../utils/constants';

export default function AdminFlaggedEmergencies() {
  const { data: requests, error, loading, reload } = useApi(() => adminAPI.getFlaggedEmergencies(), []);
  const [clearing, setClearing] = useState(null);
  const [message, setMessage] = useState(null);

  const clearFlag = async (id) => {
    if (!confirm('Clear this flag? The request will no longer appear in the flagged list.')) return;
    setClearing(id);
    setMessage(null);
    try {
      await adminAPI.clearEmergencyFlag(id);
      reload();
    } catch (err) {
      setMessage({ tone: 'danger', text: errorMessage(err, 'Failed to clear the flag.') });
    } finally {
      setClearing(null);
    }
  };

  return (
    <PageShell
      title="Flagged emergency requests"
      subtitle="Requests flagged because the same hospital raised a similar one within the past hour. Clear the flag if the request is genuine."
      crumbs={[{ label: 'Admin', to: '/admin/dashboard' }]}
      actions={requests?.length > 0 && <span className="badge badge-warning">{requests.length} flagged</span>}
    >
      {message && <Alert tone={message.tone} className="mb-4">{message.text}</Alert>}
      {loading && <LoadingSpinner />}
      {error && <LoadError error={error} onRetry={reload} />}
      {requests && (requests.length ? (
        <ul className="flex flex-col gap-3">
          {requests.map((r) => {
            const responses = r.donorResponses || [];
            const accepted = responses.filter((d) => d.status === 'ACCEPTED').length;
            return (
              <li key={r.id} className="card !border-[var(--amber-deep)]/30">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-[var(--amber-deep)]" aria-hidden="true" />
                      <h2 className="text-lg">{BLOOD_GROUP_LABELS[r.bloodGroup]} × {r.requiredUnits} {r.requiredUnits === 1 ? 'unit' : 'units'}</h2>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 text-sm text-dim">{r.hospital?.name} — {r.hospital?.city}</p>
                    <p className="mt-2 text-xs text-faint">
                      Created {formatDateTime(r.createdAt)} · Notified {r.notifiedCount} · Accepted {accepted}/{responses.length} · Radius {r.currentRadiusKm} km
                      {r.patientRef ? ` · Ref ${r.patientRef}` : ''}
                    </p>
                  </div>
                  <button type="button" onClick={() => clearFlag(r.id)} disabled={clearing === r.id} className="btn btn-success btn-sm">
                    <CheckCircle className="h-4 w-4" /> {clearing === r.id ? 'Clearing…' : 'Clear flag'}
                  </button>
                </div>
                <Alert tone="warning" className="mt-3" title="Flag reason">{r.flagReason}</Alert>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState title="No flagged requests" description="Suspicious or duplicate emergency requests will appear here for review." />
      ))}
    </PageShell>
  );
}
