import { useState } from 'react';
import { Plus } from 'lucide-react';
import PageShell from '../../layouts/PageShell';
import { bloodRequestAPI } from '../../services/endpoints';
import { errorMessage, useApi } from '../../hooks/useApi';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { EmptyState, LoadError } from '../../components/LoadingSpinner';
import { Alert, Field, GroupChips } from '../../components/ui';
import { BLOOD_GROUP_LABELS, formatDateTime } from '../../utils/constants';

const BLANK = { bloodGroup: 'O_POS', requiredUnits: 1, requiredBy: '', instructions: '' };

export default function HospitalBloodRequests() {
  const { data: requests, error, loading, reload } = useApi(() => bloodRequestAPI.list(), []);
  const [form, setForm] = useState(BLANK);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState('');

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    setProblem('');
    try {
      // The server needs a full ISO time; datetime-local gives "2026-09-08T18:00".
      const payload = {
        bloodGroup: form.bloodGroup,
        requiredUnits: parseInt(form.requiredUnits, 10),
        urgency: 'NORMAL',
        requiredBy: new Date(form.requiredBy).toISOString(),
      };
      if (form.instructions.trim()) payload.instructions = form.instructions.trim();
      await bloodRequestAPI.create(payload);
      setForm(BLANK);
      setShowForm(false);
      reload();
    } catch (err) {
      setProblem(errorMessage(err, 'We could not save that request. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell
      title="Routine blood requests"
      subtitle="Planned, non-emergency needs, such as a scheduled surgery. For urgent needs raise an emergency request."
      crumbs={[{ label: 'Hospital', to: '/hospital/dashboard' }]}
      actions={<button type="button" className="btn btn-primary btn-sm" onClick={() => setShowForm(!showForm)}><Plus className="h-4 w-4" /> New request</button>}
    >
      {showForm && (
        <form onSubmit={create} className="card form mb-6">
          <h2 className="card-title">New routine request</h2>
          {problem && <Alert tone="danger">{problem}</Alert>}
          <div>
            <span className="field-label">Blood group</span>
            <GroupChips value={form.bloodGroup} onChange={(g) => setForm({ ...form, bloodGroup: g })} />
          </div>
          <div className="form-row">
            <Field label="Units" required><input className="input" type="number" min="1" max="20" value={form.requiredUnits} onChange={(e) => setForm({ ...form, requiredUnits: e.target.value })} required /></Field>
            <Field label="Needed by" required><input className="input" type="datetime-local" value={form.requiredBy} onChange={(e) => setForm({ ...form, requiredBy: e.target.value })} required /></Field>
          </div>
          <Field label="Instructions"><textarea className="input" rows={2} value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} /></Field>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Submit request'}</button>
            <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      {loading && <LoadingSpinner />}
      {error && <LoadError error={error} onRetry={reload} />}
      {!loading && !error && (requests.length ? (
        <ul className="flex flex-col gap-2.5">
          {requests.map((r) => (
            <li key={r.id} className="row-card">
              <span className="avatar" aria-hidden="true">{BLOOD_GROUP_LABELS[r.bloodGroup]}</span>
              <div className="grow">
                <strong>{r.requiredUnits} {r.requiredUnits === 1 ? 'unit' : 'units'}</strong>
                <small>Raised {formatDateTime(r.createdAt)}</small>
              </div>
              <StatusBadge status={r.status} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No routine requests" description="Create one for a planned, non-emergency need." />
      ))}
    </PageShell>
  );
}
