import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Phone } from 'lucide-react';
import PageShell from '../../layouts/PageShell';
import { useAuth } from '../../context/AuthContext';
import { errorMessage, useApi } from '../../hooks/useApi';
import { campAPI } from '../../services/endpoints';
import { formatDate } from '../../utils/constants';
import { Alert, Fact } from '../../components/ui';
import MapView from '../../components/MapView';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function CampDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: camp, error, loading, reload } = useApi(() => campAPI.get(id), [id]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [registered, setRegistered] = useState(false);

  const register = async () => {
    setBusy(true);
    setResult(null);
    try {
      await campAPI.register(id);
      setRegistered(true);
      setResult({ tone: 'success', text: 'You are registered. Bring a photo ID, and check in when you arrive.' });
      reload();
    } catch (err) {
      setResult({ tone: 'danger', text: errorMessage(err, 'Registration failed. Please try again.') });
    } finally {
      setBusy(false);
    }
  };

  const crumbs = [{ label: 'Camps', to: '/camps' }];

  if (loading) return <PageShell title="Camp" crumbs={crumbs}><LoadingSpinner /></PageShell>;
  if (error || !camp) {
    return (
      <PageShell title="Camp not found" crumbs={crumbs}>
        <div className="card text-center">
          <h2>We could not find that camp</h2>
          <p className="mt-2 text-sm text-dim">It may have been removed, or the link is wrong.</p>
          <div className="form-actions mt-4 justify-center"><Link to="/camps" className="btn btn-primary">See all camps</Link></div>
          {error?.response?.status !== 404 && <div className="mt-3"><button type="button" className="inline-link" onClick={reload}>Try again</button></div>}
        </div>
      </PageShell>
    );
  }

  const organiser = camp.bloodBank || camp.ngo;
  const phone = organiser?.contactPhone;
  const places = Math.max(camp.capacity - camp.registeredCount, 0);

  return (
    <PageShell title={camp.name} subtitle={[camp.address, camp.city].filter(Boolean).join(', ')} crumbs={crumbs}>
      <div className="split">
        <div className="stack">
          <section className="card">
            <div className="fact-grid">
              <Fact label="Date">{formatDate(camp.date)}</Fact>
              <Fact label="Timing">{camp.startTime} – {camp.endTime}</Fact>
              <Fact label="Organised by">{organiser?.name || '—'}</Fact>
              <Fact label="Places left">{places} of {camp.capacity}</Fact>
            </div>
            {camp.description && <p className="mt-5 text-sm text-dim">{camp.description}</p>}
            {result && <Alert tone={result.tone} className="mt-5">{result.text}</Alert>}
            <div className="form-actions mt-5">
              {user?.role === 'DONOR' && (
                <button type="button" className="btn btn-primary" onClick={register} disabled={busy || registered || places === 0}>
                  {registered ? 'Registered' : places === 0 ? 'Camp is full' : busy ? 'Registering…' : 'Register for this camp'}
                </button>
              )}
              {!user && (
                <Link to="/login" state={{ from: { pathname: `/camps/${id}` } }} className="btn btn-primary">Log in to register</Link>
              )}
              {user && user.role !== 'DONOR' && <p className="text-sm text-faint">Only donors can register for a camp.</p>}
              {phone && <a href={`tel:${phone}`} className="btn btn-outline"><Phone className="h-4 w-4" /> Call organiser</a>}
            </div>
          </section>
          {camp.latitude != null && camp.longitude != null && (
            <section className="card !p-3" aria-label="Camp location">
              <MapView center={[camp.latitude, camp.longitude]} zoom={14} markers={[{ id: camp.id, lat: camp.latitude, lng: camp.longitude, label: camp.name }]} />
            </section>
          )}
        </div>

        <aside className="stack">
          <div className="card">
            <h2 className="card-title">Before you come</h2>
            <ul className="checklist">
              <li>Eat a light meal and drink plenty of water.</li>
              <li>Carry a photo ID.</li>
              <li>Wear a top with sleeves that roll up easily.</li>
              <li>Avoid alcohol and heavy exercise that day.</li>
            </ul>
          </div>
          <div className="card">
            <h2 className="card-title">Not sure you can donate?</h2>
            <p className="mt-2 text-sm text-dim">Run the quick check first. The doctor at the camp makes the final decision.</p>
            <Link to="/donate#eligibility" className="inline-link mt-3">Check eligibility →</Link>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
