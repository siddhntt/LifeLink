import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Phone } from 'lucide-react';
import PageShell from '../layouts/PageShell';
import { useAuth } from '../context/AuthContext';
import { useStockSearch } from '../hooks/useStockSearch';
import { registerPath } from '../config/navigation';
import { cityByKey } from '../config/places';
import { BLOOD_GROUPS, BLOOD_GROUP_LABELS, SEARCH_RADIUS_OPTIONS } from '../utils/constants';
import { Alert, ChipChoice, GroupChips, StepHead } from '../components/ui';
import LocationPicker from '../components/LocationPicker';
import BankResult from '../components/BankResult';
import LoadingSpinner from '../components/LoadingSpinner';

export default function EmergencyPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [params] = useSearchParams();
  const startGroup = BLOOD_GROUPS.includes(params.get('group')) ? params.get('group') : '';

  const [group, setGroup] = useState(startGroup);
  const [place, setPlace] = useState(location.state?.place || cityByKey(params.get('city')) || cityByKey('raipur'));
  const [radius, setRadius] = useState(25);
  const [problem, setProblem] = useState('');
  const { status, results, error, query, search } = useStockSearch();
  const resultsRef = useRef(null);

  // Arriving from the home page with a group chosen runs the check straight away.
  useEffect(() => {
    if (startGroup) search({ group: startGroup, place, radius });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (status === 'done' || status === 'error') resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [status]);

  const check = (e) => {
    e.preventDefault();
    if (!group) {
      setProblem('Please pick a blood group.');
      return;
    }
    setProblem('');
    search({ group, place, radius });
  };

  const label = query ? BLOOD_GROUP_LABELS[query.group] : '';

  return (
    <PageShell
      title="Need blood now?"
      subtitle="Pick a blood group and a place. No sign-up is needed to check which blood banks list stock."
      crumbs={[{ label: 'Find blood' }]}
    >
      <div className="split">
        <div className="stack">
          <form className="card" onSubmit={check}>
            <StepHead number="1" title="What do you need?" />
            <div className="form">
              <div>
                <span className="field-label">Blood group <b className="req">*</b></span>
                <GroupChips value={group} onChange={setGroup} />
              </div>
              <LocationPicker value={place} onChange={setPlace} />
              <div>
                <span className="field-label">Search within</span>
                <ChipChoice label="Search radius" options={SEARCH_RADIUS_OPTIONS} value={radius} onChange={setRadius} />
              </div>
              {problem && <Alert tone="danger">{problem}</Alert>}
              <button type="submit" className="btn btn-primary btn-block" disabled={status === 'loading'}>
                {status === 'loading' ? 'Checking…' : 'Check availability'}
              </button>
            </div>
          </form>

          <div ref={resultsRef} className="stack scroll-mt-28">
            {status === 'loading' && <div className="card"><LoadingSpinner message="Checking blood banks…" /></div>}

            {status === 'error' && <Alert tone="danger" title="Search failed">{error}</Alert>}

            {status === 'done' && (
              <section className="card" aria-live="polite">
                <StepHead number="2" title="Stock near you" />
                {results.length ? (
                  <>
                    <Alert tone="success" title={`${label} is listed at ${results.length} blood ${results.length === 1 ? 'bank' : 'banks'}`}>
                      Within {query.radius} km of {query.place.label}. Banks update these numbers themselves, so call to confirm before you travel.
                    </Alert>
                    <div className="mt-4 flex flex-col gap-2.5">
                      {results.map((bank) => <BankResult key={bank.id} bank={bank} />)}
                    </div>
                  </>
                ) : (
                  <Alert tone="warning" title={`No ${label} stock is listed within ${query.radius} km of ${query.place.label}`}>
                    That does not mean there is none, because not every bank is on LifeLink yet. Try a wider search, or call blood banks directly. Donors can still help; see the next step.
                  </Alert>
                )}
                <div className="form-actions mt-4">
                  {query.radius < 100 && results.length === 0 && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => { setRadius(100); search({ group: query.group, place: query.place, radius: 100 }); }}
                    >
                      Search within 100 km
                    </button>
                  )}
                  <Link to={`/blood-search?group=${query.group}&city=${query.place.key}`} state={{ place: query.place }} className="inline-link">
                    See these on a map →
                  </Link>
                </div>
              </section>
            )}

            {status === 'done' && (
              <section className="card">
                <StepHead number="3" title="Still need donors?" />
                {user?.role === 'HOSPITAL' ? (
                  <>
                    <p className="text-sm text-dim">
                      Your hospital can alert eligible donors nearby right away. The search starts at 5 km and widens on its own.
                    </p>
                    <div className="form-actions mt-4">
                      <Link to={`/hospital/requests/new?group=${query.group}`} className="btn btn-primary">Raise an emergency request</Link>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-dim">
                      Only verified hospitals can alert donors on LifeLink. That keeps donors from being contacted for requests nobody has checked.
                    </p>
                    <ul className="checklist">
                      <li>Ask the hospital treating the patient to raise the request on LifeLink.</li>
                      <li>It takes them a minute: blood group, units needed and when.</li>
                      <li>Eligible donors nearby are alerted and the hospital sees who is on the way.</li>
                    </ul>
                    {!user && (
                      <div className="form-actions mt-4">
                        <Link
                          to="/login"
                          state={{ from: { pathname: '/hospital/requests/new', search: `?group=${query.group}` } }}
                          className="btn btn-ink btn-sm"
                        >
                          Hospital staff: sign in
                        </Link>
                        <Link to={registerPath('HOSPITAL')} className="btn btn-outline btn-sm">Register a hospital</Link>
                      </div>
                    )}
                  </>
                )}
              </section>
            )}
          </div>
        </div>

        <aside className="stack">
          <div className="card">
            <h2 className="card-title">How this works</h2>
            <ul className="checklist">
              <li>Choose the blood group and where the patient is.</li>
              <li>See blood banks that list that group, nearest first.</li>
              <li>If stock is short, a hospital can alert eligible donors nearby.</li>
            </ul>
            <Alert tone="success" className="mt-4">
              Donor phone numbers are never public. A hospital sees a donor&apos;s number only after the donor accepts.
            </Alert>
            <a href="tel:112" className="btn btn-outline btn-block mt-4"><Phone className="h-4 w-4" /> Medical emergency: 112</a>
          </div>
          <div className="card">
            <h2 className="card-title">Just browsing?</h2>
            <p className="mt-2 text-sm text-dim">The directory shows every blood bank on a map, with filters.</p>
            <Link to="/blood-search" className="inline-link mt-3">Open the directory →</Link>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
