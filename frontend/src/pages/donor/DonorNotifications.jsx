import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../layouts/PageShell';
import { notificationAPI } from '../../services/endpoints';
import { useSocketReload } from '../../context/SocketContext';
import { errorMessage } from '../../hooks/useApi';
import LoadingSpinner, { EmptyState } from '../../components/LoadingSpinner';
import { Alert, Toggle } from '../../components/ui';
import { formatDateTime } from '../../utils/constants';

const PREFERENCES = [
  ['emergencyAlerts', 'Emergency alerts', 'Requests from hospitals near you'],
  ['appointmentReminders', 'Appointment reminders', 'Before a booked slot'],
  ['campReminders', 'Camp reminders', 'Before a camp you registered for'],
  ['requestUpdates', 'Request updates', 'When a request you responded to changes'],
  ['accountUpdates', 'Account updates', 'Verification and account changes'],
];

export default function DonorNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [prefs, setPrefs] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    Promise.all([notificationAPI.list(), notificationAPI.getPreferences()])
      .then(([n, p]) => {
        setNotifications(n.data.data.notifications || n.data.data);
        setPrefs(p.data.data);
        setError('');
      })
      .catch((err) => setError(errorMessage(err, 'We could not load your alerts.')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  // A new alert arrives over the socket: refresh quietly.
  useSocketReload(['notification:new'], load);

  const markRead = async (id) => {
    await notificationAPI.markRead(id).catch(() => {});
    load();
  };

  const updatePref = async (key, value) => {
    const previous = prefs;
    setPrefs({ ...prefs, [key]: value });
    try {
      await notificationAPI.updatePreferences({ [key]: value });
    } catch {
      setPrefs(previous);
      setError('We could not save that change.');
    }
  };

  return (
    <PageShell
      title="Alerts"
      subtitle="Emergency requests and reminders, and which ones you want to receive."
      crumbs={[{ label: 'Donor', to: '/donor/dashboard' }]}
    >
      {error && <Alert tone="danger" className="mb-5">{error}</Alert>}
      {loading ? <LoadingSpinner /> : (
        <div className="split">
          <section className="stack">
            <h2 className="text-lg">Your alerts</h2>
            {notifications.length ? (
              <ul className="flex flex-col gap-2.5">
                {notifications.map((n) => (
                  <li key={n.id} className={`row-card ${n.isRead ? 'opacity-75' : 'border-l-4 !border-l-coral-deep'}`}>
                    <div className="grow">
                      <strong>{n.title}</strong>
                      <small className="!text-dim">{n.body}</small>
                      <small>{formatDateTime(n.createdAt)}</small>
                    </div>
                    {n.data?.emergencyRequestId && (
                      <Link to={`/donor/emergency/${n.data.emergencyRequestId}`} className="btn btn-primary btn-sm">Open</Link>
                    )}
                    {!n.isRead && <button type="button" onClick={() => markRead(n.id)} className="btn btn-outline btn-sm">Mark read</button>}
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="No alerts yet" description="You will see emergency requests and reminders here." />
            )}
          </section>

          {prefs && (
            <aside className="card">
              <h2 className="card-title">What to receive</h2>
              <div className="mt-4 flex flex-col gap-2.5">
                {PREFERENCES.map(([key, label, hint]) => (
                  <Toggle key={key} checked={Boolean(prefs[key])} onChange={(value) => updatePref(key, value)} label={label} hint={hint} />
                ))}
              </div>
            </aside>
          )}
        </div>
      )}
    </PageShell>
  );
}
