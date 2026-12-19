import { useEffect, useState } from 'react';
import { appointmentAPI, bloodBankAPI } from '../../services/endpoints';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { EmptyState } from '../../components/LoadingSpinner';
import { formatDate } from '../../utils/constants';

export default function DonorAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [banks, setBanks] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [booking, setBooking] = useState(false);
  const [form, setForm] = useState({ bloodBankId: '', slotId: '' });
  const [feedback, setFeedback] = useState({ text: '', isError: false });

  const load = () => {
    appointmentAPI.list().then(({ data }) => setAppointments(data.data)).finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    bloodBankAPI.list().then(({ data }) => setBanks(data.data));
  }, []);

  const loadSlots = async (bankId) => {
    setForm({ bloodBankId: bankId, slotId: '' });
    setFeedback({ text: '', isError: false });
    if (!bankId) {
      setSlots([]);
      return;
    }
    setSlotsLoading(true);
    try {
      const { data } = await bloodBankAPI.getSlots(bankId);
      setSlots((data.data || []).filter((s) => s.bookedCount < s.capacity));
    } catch (err) {
      setSlots([]);
      setFeedback({
        text: err.response?.data?.message || 'Failed to load available slots for this blood bank',
        isError: true,
      });
    } finally {
      setSlotsLoading(false);
    }
  };

  const book = async (e) => {
    e.preventDefault();
    setBooking(true);
    setFeedback({ text: '', isError: false });
    try {
      await appointmentAPI.book({ slotId: form.slotId });
      setFeedback({ text: 'Appointment booked successfully', isError: false });
      setForm({ bloodBankId: '', slotId: '' });
      setSlots([]);
      load();
    } catch (err) {
      setFeedback({ text: err.response?.data?.message || 'Booking failed', isError: true });
    } finally {
      setBooking(false);
    }
  };

  if (loading) return <DashboardLayout><LoadingSpinner /></DashboardLayout>;

  const slotPlaceholder = !form.bloodBankId
    ? 'Select a blood bank first'
    : slotsLoading
      ? 'Loading available slots...'
      : slots.length
        ? 'Select slot'
        : 'No available slots for this blood bank';

  return (
    <DashboardLayout>
      <h1 className="mb-6 text-2xl font-bold">Appointments</h1>

      <form onSubmit={book} className="mb-8 max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="font-semibold">Book New Appointment</h2>
        {feedback.text && (
          <p className={`text-sm ${feedback.isError ? 'text-red-600' : 'text-green-600'}`}>
            {feedback.text}
          </p>
        )}
        <div>
          <label className="block text-sm font-medium">Blood Bank</label>
          <select value={form.bloodBankId} onChange={(e) => loadSlots(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" required>
            <option value="">Select blood bank</option>
            {banks.map((b) => <option key={b.id} value={b.id}>{b.name} — {b.city}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium">Available Slot</label>
          <select value={form.slotId} onChange={(e) => setForm({ ...form, slotId: e.target.value })}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 disabled:bg-gray-100 disabled:text-gray-500"
            required disabled={!form.bloodBankId || slotsLoading || !slots.length}>
            <option value="">{slotPlaceholder}</option>
            {slots.map((s) => (
              <option key={s.id} value={s.id}>
                {formatDate(s.date)} • {s.startTime}–{s.endTime} ({s.capacity - s.bookedCount} left)
              </option>
            ))}
          </select>
          {form.bloodBankId && !slotsLoading && !slots.length && !feedback.isError && (
            <p className="mt-1 text-xs text-amber-600">
              This blood bank currently has no open upcoming slots. Please choose another blood bank or check back later.
            </p>
          )}
        </div>
        <button type="submit" disabled={booking || !form.slotId}
          className="rounded-lg bg-primary-600 px-4 py-2 text-white hover:bg-primary-700 disabled:opacity-50">
          {booking ? 'Booking...' : 'Book Appointment'}
        </button>
      </form>

      <h2 className="mb-4 text-lg font-semibold">Your Appointments</h2>
      {appointments.length ? (
        <div className="space-y-3">
          {appointments.map((a) => (
            <div key={a.id} className="rounded-xl bg-white p-4 shadow-sm">
              <div className="flex justify-between">
                <span className="font-medium">{a.bloodBank?.name}</span>
                <StatusBadge status={a.status} />
              </div>
              <p className="text-sm text-gray-600">{formatDate(a.slot?.date)} • {a.slot?.startTime}</p>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState title="No appointments" description="Book an appointment at a nearby blood bank." />
      )}
    </DashboardLayout>
  );
}
