import { useState } from 'react';
import PageShell from '../../layouts/PageShell';
import { appointmentAPI, bloodBankAPI } from '../../services/endpoints';
import { errorMessage, useApi } from '../../hooks/useApi';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { EmptyState, LoadError } from '../../components/LoadingSpinner';
import { Alert, Field } from '../../components/ui';
import { formatDate } from '../../utils/constants';

const BLANK = { date: '', startTime: '09:00', endTime: '10:00', capacity: 5 };

export default function BloodBankAppointments() {
  const { data, error, loading, reload } = useApi(() => bloodBankAPI.getDashboard(), []);
  const [slotForm, setSlotForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const updateStatus = async (id, status) => {
    setMessage(null);
    try {
      await appointmentAPI.update(id, { status });
      reload();
    } catch (err) {
      setMessage({ tone: 'danger', text: errorMessage(err, 'We could not update that appointment.') });
    }
  };

  const createSlot = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await bloodBankAPI.createSlot({ ...slotForm, capacity: Number(slotForm.capacity) });
      setSlotForm(BLANK);
      setMessage({ tone: 'success', text: 'Slot created. Donors can now book it.' });
      reload();
    } catch (err) {
      setMessage({ tone: 'danger', text: errorMessage(err, 'We could not create that slot. Please check the details.') });
    } finally {
      setSaving(false);
    }
  };

  const appointments = data?.appointments || [];
  const set = (key) => (e) => setSlotForm({ ...slotForm, [key]: e.target.value });

  return (
    <PageShell
      title="Appointments"
      subtitle="Open slots for donors and confirm the bookings you receive."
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
          <section className="stack">
            <h2 className="text-lg">Bookings</h2>
            {message && <Alert tone={message.tone}>{message.text}</Alert>}
            {appointments.length ? (
              <ul className="flex flex-col gap-2.5">
                {appointments.map((a) => (
                  <li key={a.id} className="row-card">
                    <div className="grow">
                      <strong>{a.donorProfile?.user?.fullName || 'Donor'}</strong>
                      <small>{formatDate(a.slot?.date)} · {a.slot?.startTime}</small>
                      {a.donorProfile?.user?.phone && <small>{a.donorProfile.user.phone}</small>}
                    </div>
                    <StatusBadge status={a.status} />
                    <div className="flex flex-wrap gap-2">
                      {a.status === 'PENDING' && (
                        <>
                          <button type="button" onClick={() => updateStatus(a.id, 'CONFIRMED')} className="btn btn-success btn-sm">Confirm</button>
                          <button type="button" onClick={() => updateStatus(a.id, 'REJECTED')} className="btn btn-outline btn-sm">Reject</button>
                        </>
                      )}
                      {a.status === 'CONFIRMED' && (
                        <button type="button" onClick={() => updateStatus(a.id, 'COMPLETED')} className="btn btn-primary btn-sm">Mark completed</button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No bookings yet" description="Create a slot so donors can book." />
            )}
          </section>

          <form onSubmit={createSlot} className="card form">
            <h2 className="card-title">Create a slot</h2>
            <Field label="Date" required><input className="input" type="date" value={slotForm.date} onChange={set('date')} required /></Field>
            <div className="form-row">
              <Field label="From"><input className="input" type="time" value={slotForm.startTime} onChange={set('startTime')} /></Field>
              <Field label="To"><input className="input" type="time" value={slotForm.endTime} onChange={set('endTime')} /></Field>
            </div>
            <Field label="Donors per slot"><input className="input" type="number" min="1" max="100" value={slotForm.capacity} onChange={set('capacity')} /></Field>
            <div className="form-actions">
              <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Creating…' : 'Create slot'}</button>
            </div>
          </form>
        </div>
      )}
    </PageShell>
  );
}
