import { useEffect, useState } from 'react';
import PageShell from '../../layouts/PageShell';
import { appointmentAPI, bloodBankAPI } from '../../services/endpoints';
import { errorMessage } from '../../hooks/useApi';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { EmptyState } from '../../components/LoadingSpinner';
import { Alert, Field } from '../../components/ui';
import { formatDate } from '../../utils/constants';

export default function DonorAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [banks, setBanks] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [form, setForm] = useState({ bloodBankId: '', slotId: '' });
  const [message, setMessage] = useState(null);

  const load = () => {
    appointmentAPI.list()
      .then(({ data }) => setAppointments(data.data))
      .catch((err) => setMessage({ tone: 'danger', text: errorMessage(err, 'We could not load your appointments.') }))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    bloodBankAPI.list().then(({ data }) => setBanks(data.data)).catch(() => {});
  }, []);

  const loadSlots = async (bankId) => {
    setForm({ bloodBankId: bankId, slotId: '' });
    if (!bankId) {
      setSlots([]);
      return;
    }
    try {
      const { data } = await bloodBankAPI.getSlots(bankId);
      setSlots(data.data.filter((s) => s.bookedCount < s.capacity));
    } catch {
      setSlots([]);
      setMessage({ tone: 'danger', text: 'We could not load that blood bank’s slots.' });
    }
  };

  const book = async (e) => {
    e.preventDefault();
    setBooking(true);
    setMessage(null);
    try {
      await appointmentAPI.book({ slotId: form.slotId });
      setMessage({ tone: 'success', text: 'Appointment booked. The blood bank will confirm it.' });
      setForm({ bloodBankId: '', slotId: '' });
      setSlots([]);
      load();
    } catch (err) {
      setMessage({ tone: 'danger', text: errorMessage(err, 'Booking failed. Please try again.') });
    } finally {
      setBooking(false);
    }
  };

  return (
    <PageShell
      title="Appointments"
      subtitle="Book a slot at a blood bank and see your upcoming visits."
      crumbs={[{ label: 'Donor', to: '/donor/dashboard' }]}
    >
      <div className="split">
        <section className="stack">
          <h2 className="text-lg">Your appointments</h2>
          {loading ? <LoadingSpinner /> : appointments.length ? (
            <ul className="flex flex-col gap-2.5">
              {appointments.map((a) => (
                <li key={a.id} className="row-card">
                  <div className="grow">
                    <strong>{a.bloodBank?.name}</strong>
                    <small>{formatDate(a.slot?.date)} · {a.slot?.startTime}</small>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No appointments yet" description="Book a slot at a nearby blood bank." />
          )}
        </section>

        <form onSubmit={book} className="card form">
          <h2 className="card-title">Book an appointment</h2>
          {message && <Alert tone={message.tone}>{message.text}</Alert>}
          <Field label="Blood bank" required>
            <select className="input" value={form.bloodBankId} onChange={(e) => loadSlots(e.target.value)} required>
              <option value="">Select a blood bank</option>
              {banks.map((b) => <option key={b.id} value={b.id}>{b.name} — {b.city}</option>)}
            </select>
          </Field>
          <Field label="Available slot" required hint={form.bloodBankId && !slots.length ? 'This blood bank has no open slots right now.' : undefined}>
            <select className="input" value={form.slotId} onChange={(e) => setForm({ ...form, slotId: e.target.value })} required disabled={!slots.length}>
              <option value="">Select a slot</option>
              {slots.map((s) => (
                <option key={s.id} value={s.id}>{formatDate(s.date)} · {s.startTime}–{s.endTime} ({s.capacity - s.bookedCount} left)</option>
              ))}
            </select>
          </Field>
          <button type="submit" disabled={booking || !form.slotId} className="btn btn-primary">{booking ? 'Booking…' : 'Book appointment'}</button>
        </form>
      </div>
    </PageShell>
  );
}
