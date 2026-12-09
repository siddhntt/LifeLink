import { useState } from 'react';
import PageShell from '../../layouts/PageShell';
import { bloodBankAPI } from '../../services/endpoints';
import { errorMessage, useApi } from '../../hooks/useApi';
import { Alert, Field, GroupChips } from '../../components/ui';
import LoadingSpinner, { LoadError } from '../../components/LoadingSpinner';
import { BLOOD_GROUP_LABELS, formatDate } from '../../utils/constants';

const BLANK = { donorProfileId: '', bloodGroup: 'O_POS', certificateRef: '', notes: '' };

export default function BloodBankDonations() {
  const { data, error, loading, reload } = useApi(() => bloodBankAPI.getDashboard(), []);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  // Donors who have an open appointment here, so staff never have to copy an ID.
  const donors = [];
  for (const a of data?.appointments || []) {
    if (a.donorProfileId && !donors.some((d) => d.id === a.donorProfileId)) {
      donors.push({
        id: a.donorProfileId,
        name: a.donorProfile?.user?.fullName || 'Donor',
        bloodGroup: a.donorProfile?.bloodGroup,
        when: `${formatDate(a.slot?.date)} ${a.slot?.startTime || ''}`.trim(),
      });
    }
  }

  const pickDonor = (id) => {
    const donor = donors.find((d) => d.id === id);
    setForm({ ...form, donorProfileId: id, bloodGroup: donor?.bloodGroup || form.bloodGroup });
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const payload = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ''));
      await bloodBankAPI.recordDonation(payload);
      setMessage({ tone: 'success', text: 'Donation recorded. The donor’s history and next eligible date are updated.' });
      setForm(BLANK);
      reload();
    } catch (err) {
      setMessage({ tone: 'danger', text: errorMessage(err, 'We could not record that donation. Please check the details.') });
    } finally {
      setSaving(false);
    }
  };

  const recent = data?.recentDonations || [];

  return (
    <PageShell
      title="Record a donation"
      subtitle="Record a donation once it has happened. It updates the donor’s history and the date they can donate again."
      crumbs={[{ label: 'Blood bank', to: '/blood-bank/dashboard' }]}
    >
      {loading && <LoadingSpinner />}
      {error && (
        <LoadError
          error={error}
          onRetry={reload}
          setup={{ title: 'Register your blood bank', text: 'You need a blood bank profile first.', to: '/blood-bank/register', label: 'Register your blood bank' }}
        />
      )}
      {!loading && !error && (
        <div className="split">
          <form onSubmit={submit} className="card form">
            {message && <Alert tone={message.tone}>{message.text}</Alert>}

            <Field label="Donor with an appointment here">
              <select className="input" value={donors.some((d) => d.id === form.donorProfileId) ? form.donorProfileId : ''} onChange={(e) => pickDonor(e.target.value)}>
                <option value="">Choose a donor</option>
                {donors.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}{d.bloodGroup ? ` · ${BLOOD_GROUP_LABELS[d.bloodGroup]}` : ''} · {d.when}</option>
                ))}
              </select>
            </Field>
            <Field label="Or enter a donor profile ID" required hint="For donors from a camp or an emergency. The ID is a UUID.">
              <input className="input" value={form.donorProfileId} onChange={(e) => setForm({ ...form, donorProfileId: e.target.value })} required placeholder="e.g. 3f2b…" autoComplete="off" />
            </Field>

            <div>
              <span className="field-label">Blood group donated</span>
              <GroupChips value={form.bloodGroup} onChange={(g) => setForm({ ...form, bloodGroup: g })} />
            </div>
            <Field label="Certificate reference"><input className="input" value={form.certificateRef} onChange={(e) => setForm({ ...form, certificateRef: e.target.value })} /></Field>
            <Field label="Notes"><textarea className="input" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
            <div className="form-actions">
              <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Recording…' : 'Record donation'}</button>
            </div>
          </form>

          <aside className="card">
            <h2 className="card-title">Recently recorded</h2>
            {recent.length ? (
              <ul className="mt-3 flex flex-col gap-2 text-sm">
                {recent.map((d) => (
                  <li key={d.id}>
                    <strong>{BLOOD_GROUP_LABELS[d.bloodGroup]}</strong>
                    <span className="text-faint"> · {formatDate(d.donationDate)}{d.certificateRef ? ` · ${d.certificateRef}` : ''}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-faint">Nothing recorded yet.</p>
            )}
          </aside>
        </div>
      )}
    </PageShell>
  );
}
