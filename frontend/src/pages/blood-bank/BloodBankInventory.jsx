import { useState } from 'react';
import PageShell from '../../layouts/PageShell';
import { bloodBankAPI } from '../../services/endpoints';
import { errorMessage, useApi } from '../../hooks/useApi';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { EmptyState, LoadError } from '../../components/LoadingSpinner';
import { Alert, Field, GroupChips } from '../../components/ui';
import { BLOOD_GROUP_LABELS, formatDate, formatDateTime } from '../../utils/constants';

const BLANK = { bloodGroup: 'O_POS', availableUnits: 1, expiryDate: '', collectionDate: '' };
const CRUMBS = [{ label: 'Blood bank', to: '/blood-bank/dashboard' }];

export default function BloodBankInventory() {
  const { data, error, loading, reload } = useApi(() => bloodBankAPI.getDashboard(), []);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const add = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      // Leave out dates that were not filled in
      const payload = Object.fromEntries(Object.entries({ ...form, availableUnits: Number(form.availableUnits) }).filter(([, v]) => v !== ''));
      await bloodBankAPI.addInventory(payload);
      setMessage({ tone: 'success', text: 'Stock added. It is now visible in public search.' });
      setForm(BLANK);
      reload();
    } catch (err) {
      setMessage({ tone: 'danger', text: errorMessage(err, 'We could not add that stock. Please check the details.') });
    } finally {
      setSaving(false);
    }
  };

  const updateUnits = async (id, action, units = 1) => {
    setMessage(null);
    try {
      await bloodBankAPI.updateInventory(id, { action, units });
      reload();
    } catch (err) {
      setMessage({ tone: 'danger', text: errorMessage(err, 'We could not update that stock.') });
    }
  };

  const inventory = data?.inventory || [];

  return (
    <PageShell
      title="Blood inventory"
      subtitle="Keep these numbers current. People use them to decide where to go."
      crumbs={CRUMBS}
    >
      {loading && <LoadingSpinner />}
      {error && (
        <LoadError
          error={error}
          onRetry={reload}
          setup={{ title: 'Register your blood bank', text: 'You need a blood bank profile before you can add stock.', to: '/blood-bank/register', label: 'Register your blood bank' }}
        />
      )}
      {!loading && !error && (
        <div className="split">
          <section className="stack">
            <h2 className="text-lg">Current stock</h2>
            {message && <Alert tone={message.tone}>{message.text}</Alert>}
            {inventory.length ? (
              <ul className="flex flex-col gap-2.5">
                {inventory.map((item) => (
                  <li key={item.id} className="row-card">
                    <span className="avatar" aria-hidden="true">{BLOOD_GROUP_LABELS[item.bloodGroup]}</span>
                    <div className="grow">
                      <strong>{item.availableUnits} available · {item.reservedUnits} reserved</strong>
                      <small>
                        {item.expiryDate ? `Expires ${formatDate(item.expiryDate)}` : 'No expiry date'}
                        {item.updatedAt ? ` · Updated ${formatDateTime(item.updatedAt)}` : ''}
                      </small>
                    </div>
                    <StatusBadge status={item.status} />
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => updateUnits(item.id, 'reserve')} className="btn btn-outline btn-sm">Reserve 1</button>
                      <button type="button" onClick={() => updateUnits(item.id, 'release')} className="btn btn-outline btn-sm">Release 1</button>
                      <button
                        type="button"
                        onClick={() => { if (confirm(`Mark this ${BLOOD_GROUP_LABELS[item.bloodGroup]} stock as expired? It will leave public search.`)) updateUnits(item.id, 'mark_expired'); }}
                        className="btn btn-danger btn-sm"
                      >
                        Mark expired
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No stock listed" description="Add your first units using the form." />
            )}
          </section>

          <form onSubmit={add} className="card form">
            <h2 className="card-title">Add stock</h2>
            <div>
              <span className="field-label">Blood group</span>
              <GroupChips value={form.bloodGroup} onChange={(g) => setForm({ ...form, bloodGroup: g })} />
            </div>
            <Field label="Units" required>
              <input className="input" type="number" min="1" value={form.availableUnits} onChange={(e) => setForm({ ...form, availableUnits: e.target.value })} required />
            </Field>
            <div className="form-row">
              <Field label="Collected on"><input className="input" type="date" value={form.collectionDate} onChange={(e) => setForm({ ...form, collectionDate: e.target.value })} /></Field>
              <Field label="Expires on"><input className="input" type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} /></Field>
            </div>
            <div className="form-actions">
              <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Adding…' : 'Add stock'}</button>
            </div>
          </form>
        </div>
      )}
    </PageShell>
  );
}
