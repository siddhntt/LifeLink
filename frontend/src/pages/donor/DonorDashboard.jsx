import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Calendar, Heart, MapPin, QrCode } from 'lucide-react';
import PageShell from '../../layouts/PageShell';
import { useAuth } from '../../context/AuthContext';
import { useSocketReload } from '../../context/SocketContext';
import { useApi } from '../../hooks/useApi';
import { donorAPI } from '../../services/endpoints';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { EmptyState, LoadError } from '../../components/LoadingSpinner';
import { Alert, Metric, Toggle } from '../../components/ui';
import { BLOOD_GROUP_LABELS, formatDate, formatDateTime } from '../../utils/constants';

function locationAge(isoDate) {
  const mins = Math.floor((Date.now() - new Date(isoDate).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  return hours < 24 ? `${hours} h ago` : `${Math.floor(hours / 24)} d ago`;
}

const SETUP = {
  title: 'Finish your donor profile',
  text: 'We need your blood group, date of birth and weight before we can match you to a request.',
  to: '/donor/profile',
  label: 'Complete your profile',
};

export default function DonorDashboard() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi(() => donorAPI.getDashboard(), []);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState('');

  // A new alert arrives over the socket: refresh quietly.
  useSocketReload(['notification:new'], reload);

  const toggleAvailability = async () => {
    setToggling(true);
    setToggleError('');
    try {
      await donorAPI.updateAvailability(data.profile.availability === 'AVAILABLE' ? 'NOT_AVAILABLE' : 'AVAILABLE');
      reload();
    } catch {
      setToggleError('We could not change your availability. Please try again.');
    } finally {
      setToggling(false);
    }
  };

  const shell = (children) => (
    <PageShell
      title="Donor dashboard"
      subtitle="Your status, emergency alerts and upcoming appointments."
      actions={<Link to="/camps" className="btn btn-outline btn-sm">Find a camp</Link>}
    >
      {children}
    </PageShell>
  );

  if (loading) return shell(<LoadingSpinner />);
  if (error) return shell(<LoadError error={error} onRetry={reload} setup={SETUP} />);

  const { profile, evaluation, donations, appointments, emergencyResponses, nearbyCamps, stats } = data;
  const groupLabel = profile?.bloodGroup ? BLOOD_GROUP_LABELS[profile.bloodGroup] : '?';
  const needsAttention = evaluation && evaluation.status !== 'ELIGIBLE' && evaluation.reasons?.length > 0;

  return shell(
    <div className="split">
      <div className="stack">
        <section className="card">
          <div className="flex flex-wrap items-center gap-4">
            <span className="avatar lg" aria-hidden="true">{groupLabel}</span>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl">{user?.fullName || 'Donor'}</h2>
              <p className="text-sm text-dim">
                {[profile?.city, profile?.state].filter(Boolean).join(', ') || 'Add your city in your profile'}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <StatusBadge status={evaluation?.status} />
                <StatusBadge status={profile?.availability} />
              </div>
            </div>
          </div>

          <div className="metric-grid mt-5">
            <Metric value={stats.totalDonations} label="Donations made" />
            <Metric value={stats.responseCount} label="Alerts received" />
            <Metric value={stats.acceptCount} label="Requests accepted" />
            <Metric value={evaluation?.nextEligibleDate ? formatDate(evaluation.nextEligibleDate) : 'Now'} label="Can donate from" />
          </div>

          <div className="mt-5">
            <Toggle
              checked={profile?.availability === 'AVAILABLE'}
              onChange={toggleAvailability}
              disabled={toggling}
              label="Available to donate"
              hint="Turn off when you are away or unwell. You will not be alerted."
            />
            {toggleError && <p className="mt-2 text-sm text-coral-deep" role="alert">{toggleError}</p>}
          </div>

          {needsAttention && (
            <Alert tone="warning" className="mt-4" title="Why you may not be alerted right now">
              <ul className="list-disc pl-4">{evaluation.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              <Link to="/donor/profile" className="inline-link mt-2">Update your profile →</Link>
            </Alert>
          )}

          <p className="mt-4 flex items-center gap-1.5 text-xs text-faint">
            <MapPin className="h-3.5 w-3.5" />
            {profile?.locationUpdatedAt
              ? `Location updated ${locationAge(profile.locationUpdatedAt)}`
              : profile?.latitude
                ? 'Using your registration location. Open LifeLink now and then to keep it fresh.'
                : 'No location yet. Allow location so we can alert you about nearby emergencies.'}
          </p>
          {evaluation?.disclaimer && <p className="mt-1 text-xs text-faint">{evaluation.disclaimer}</p>}
        </section>

        <section className="card">
          <div className="card-head">
            <h2 className="flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-coral-deep" /> Emergency requests</h2>
            <Link to="/donor/notifications" className="inline-link">All alerts →</Link>
          </div>
          {emergencyResponses?.length ? (
            <ul className="mt-4 flex flex-col gap-2.5">
              {emergencyResponses.map((r) => (
                <li key={r.id} className="row-card">
                  <span className="avatar" aria-hidden="true">{BLOOD_GROUP_LABELS[r.emergencyRequest?.bloodGroup] || '?'}</span>
                  <div className="grow">
                    <strong>{r.emergencyRequest?.hospital?.name || 'Hospital'}</strong>
                    <small>{formatDateTime(r.notifiedAt)}</small>
                  </div>
                  <StatusBadge status={r.status} />
                  {['NOTIFIED', 'VIEWED'].includes(r.status) && (
                    <Link to={`/donor/emergency/${r.emergencyRequestId}`} className="btn btn-primary btn-sm">Respond</Link>
                  )}
                  {['ACCEPTED', 'ARRIVED'].includes(r.status) && (
                    <Link to={`/donor/emergency/${r.emergencyRequestId}`} className="btn btn-outline btn-sm">Open</Link>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4"><EmptyState title="No emergency requests" description="You will be alerted when a hospital near you needs your blood group." /></div>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2 className="flex items-center gap-2"><Heart className="h-5 w-5 text-coral-deep" /> Camps near you</h2>
            <Link to="/camps" className="inline-link">All camps →</Link>
          </div>
          {nearbyCamps?.length ? (
            <div className="grid-2 mt-4">
              {nearbyCamps.map((camp) => (
                <Link key={camp.id} to={`/camps/${camp.id}`} className="row-card">
                  <div className="grow">
                    <strong>{camp.name}</strong>
                    <small>{camp.city} · {formatDate(camp.date)}</small>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-4"><EmptyState title="No upcoming camps nearby" action={<Link to="/camps" className="inline-link">Browse all camps</Link>} /></div>
          )}
        </section>
      </div>

      <aside className="stack">
        <section className="card">
          <div className="card-head">
            <h2 className="flex items-center gap-2"><Calendar className="h-5 w-5 text-coral-deep" /> Appointments</h2>
          </div>
          {appointments?.length ? (
            <ul className="mt-3 flex flex-col gap-2.5">
              {appointments.map((a) => (
                <li key={a.id} className="row-card !p-3">
                  <div className="grow">
                    <strong>{a.bloodBank?.name}</strong>
                    <small>{formatDate(a.slot?.date)} · {a.slot?.startTime}</small>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-faint">No upcoming appointments.</p>
          )}
          <Link to="/donor/appointments" className="inline-link mt-3">Book an appointment →</Link>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Recent donations</h2>
            <Link to="/donor/history" className="inline-link">History →</Link>
          </div>
          {donations?.length ? (
            <ul className="mt-3 flex flex-col gap-2">
              {donations.map((d) => (
                <li key={d.id} className="text-sm">
                  <strong>{formatDate(d.donationDate)}</strong>
                  <span className="text-faint"> · {d.bloodBank?.name || 'Blood bank'}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-faint">Your donations will appear here once a blood bank records them.</p>
          )}
        </section>

        <section className="card">
          <h2 className="card-title">Quick links</h2>
          <ul className="mt-3 flex flex-col gap-2">
            <li><Link to="/donor/camp-check-in" className="inline-link"><QrCode className="h-4 w-4" /> Camp check-in</Link></li>
            <li><Link to="/donor/profile" className="inline-link">Update my profile →</Link></li>
            <li><Link to="/donate#eligibility" className="inline-link">Eligibility check →</Link></li>
          </ul>
        </section>
      </aside>
    </div>,
  );
}
