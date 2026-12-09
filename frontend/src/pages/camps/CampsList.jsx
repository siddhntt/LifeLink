import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, QrCode } from 'lucide-react';
import PageShell from '../../layouts/PageShell';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import { campAPI } from '../../services/endpoints';
import { registerPath } from '../../config/navigation';
import { formatDate } from '../../utils/constants';
import { Alert, Field } from '../../components/ui';
import LoadingSpinner, { EmptyState, LoadError } from '../../components/LoadingSpinner';

export default function CampsList() {
  const { user } = useAuth();
  const { data: camps, error, loading, reload } = useApi(() => campAPI.list(), []);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');

  const cities = useMemo(() => [...new Set((camps || []).map((c) => c.city).filter(Boolean))].sort(), [camps]);
  const shown = (camps || []).filter(
    (c) => (!city || c.city === city) && (!query || c.name.toLowerCase().includes(query.trim().toLowerCase())),
  );

  const organiserActions = user
    ? ['BLOOD_BANK', 'CAMP_ORGANIZER'].includes(user.role) && <Link to="/camps/manage" className="btn btn-primary btn-sm">Manage your camps</Link>
    : <Link to={registerPath('CAMP_ORGANIZER')} className="btn btn-outline btn-sm">List a camp</Link>;

  return (
    <PageShell
      title="Donation camps"
      subtitle="Find an upcoming blood donation camp and register as a donor."
      crumbs={[{ label: 'Donate' }]}
      actions={organiserActions}
    >
      {user?.role === 'DONOR' && (
        <Alert tone="info" className="mb-5">
          <span className="flex flex-wrap items-center justify-between gap-2">
            Already registered for a camp? Check in when you arrive.
            <Link to="/donor/camp-check-in" className="inline-link"><QrCode className="h-4 w-4" /> Camp check-in</Link>
          </span>
        </Alert>
      )}

      <div className="card">
        <div className="form-row">
          <Field label="Search by name"><input className="input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. Rotary" /></Field>
          <Field label="City">
            <select className="input" value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">All cities</option>
              {cities.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>
      </div>

      <p className="my-4 text-sm text-dim" aria-live="polite">{!loading && !error && `${shown.length} ${shown.length === 1 ? 'camp' : 'camps'} found`}</p>

      {loading && <LoadingSpinner message="Loading camps…" />}
      {error && <LoadError error={error} onRetry={reload} />}
      {!loading && !error && (shown.length ? (
        <div className="grid-3">
          {shown.map((camp) => (
            <Link key={camp.id} to={`/camps/${camp.id}`} className="card flex flex-col">
              <span className="date-pill self-start">{formatDate(camp.date)}</span>
              <h2 className="mt-3 text-lg">{camp.name}</h2>
              <p className="mt-2 flex items-center gap-1.5 text-sm text-dim"><Calendar className="h-4 w-4" /> {camp.startTime} – {camp.endTime}</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-dim"><MapPin className="h-4 w-4" /> {camp.address ? `${camp.address}, ` : ''}{camp.city}</p>
              <div className="fact-grid mt-4">
                <div className="fact"><small>Organised by</small><strong>{camp.bloodBank?.name || camp.ngo?.name || '—'}</strong></div>
                <div className="fact"><small>Places</small><strong>{camp.registeredCount}/{camp.capacity} taken</strong></div>
              </div>
              <span className="inline-link mt-4">View details →</span>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState title="No camps match" description={camps?.length ? 'Try a different name or city.' : 'Approved camps appear here as soon as organisers add them.'} />
      ))}
    </PageShell>
  );
}
