import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import PageShell from '../layouts/PageShell';
import { useStockSearch } from '../hooks/useStockSearch';
import { cityByKey } from '../config/places';
import { BLOOD_GROUPS, BLOOD_GROUP_LABELS, RED_CELL_COMPATIBILITY, SEARCH_RADIUS_OPTIONS } from '../utils/constants';
import { Alert, ChipChoice, GroupChips } from '../components/ui';
import LocationPicker from '../components/LocationPicker';
import BankResult from '../components/BankResult';
import MapView from '../components/MapView';
import LoadingSpinner, { EmptyState } from '../components/LoadingSpinner';

export default function BloodSearchPage() {
  const location = useLocation();
  const [params] = useSearchParams();
  const startGroup = BLOOD_GROUPS.includes(params.get('group')) ? params.get('group') : 'O_POS';

  const [group, setGroup] = useState(startGroup);
  const [place, setPlace] = useState(location.state?.place || cityByKey(params.get('city')) || cityByKey('raipur'));
  const [radius, setRadius] = useState(50);
  const { status, results, error, query, search } = useStockSearch();

  useEffect(() => {
    if (params.get('group')) search({ group: startGroup, place, radius });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (e) => {
    e.preventDefault();
    search({ group, place, radius });
  };

  const markers = results
    .filter((r) => r.latitude != null && r.longitude != null)
    .map((r) => ({ id: r.id, lat: r.latitude, lng: r.longitude, label: `${r.name}: ${r.availableUnits || 0} units` }));
  const shown = query?.place || place;

  return (
    <PageShell
      title="Find blood bank stock"
      subtitle="Search registered blood banks by blood group and place. Nearest first, with the time each bank last updated its stock."
      crumbs={[{ label: 'Find blood' }]}
    >
      <form className="card" onSubmit={submit}>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] lg:items-end">
          <div>
            <span className="field-label">Blood group</span>
            <GroupChips value={group} onChange={setGroup} />
          </div>
          <div className="stack !gap-3">
            <LocationPicker value={place} onChange={setPlace} />
            <div>
              <span className="field-label">Search within</span>
              <ChipChoice label="Search radius" options={SEARCH_RADIUS_OPTIONS} value={radius} onChange={setRadius} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={status === 'loading'}>
            {status === 'loading' ? 'Searching…' : 'Search banks'}
          </button>
        </div>
        <details className="mt-4 text-sm">
          <summary className="inline-link">Which blood group can a patient receive?</summary>
          <div className="table-wrap mt-3">
            <table className="table">
              <thead><tr><th>Patient</th><th>Can receive red cells from</th></tr></thead>
              <tbody>
                {BLOOD_GROUPS.map((g) => (
                  <tr key={g}>
                    <td><strong>{BLOOD_GROUP_LABELS[g]}</strong></td>
                    <td>{RED_CELL_COMPATIBILITY[g].map((d) => BLOOD_GROUP_LABELS[d]).join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint mt-2">This is for red cells. Whole blood is normally given in the patient&apos;s own group. The treating doctor decides.</p>
        </details>
      </form>

      <div className="mt-6 grid gap-5 lg:grid-cols-[24rem_minmax(0,1fr)]">
        <section className="card" aria-live="polite" aria-label="Search results">
          {status === 'idle' && <EmptyState title="Choose a blood group" description="Then press Search banks to see which banks list it." />}
          {status === 'loading' && <LoadingSpinner message="Searching…" />}
          {status === 'error' && <Alert tone="danger" title="Search failed">{error}</Alert>}
          {status === 'done' && (
            <>
              <h2 className="card-title">
                {results.length
                  ? `${results.length} ${results.length === 1 ? 'bank lists' : 'banks list'} ${BLOOD_GROUP_LABELS[query.group]}`
                  : `No ${BLOOD_GROUP_LABELS[query.group]} stock listed`}
              </h2>
              <p className="hint mb-3">Within {query.radius} km of {query.place.label}. Call to confirm before you travel.</p>
              {results.length ? (
                <div className="flex flex-col gap-2.5">{results.map((bank) => <BankResult key={bank.id} bank={bank} />)}</div>
              ) : (
                <Alert tone="warning">Try a wider radius, or ask a hospital to alert donors.</Alert>
              )}
            </>
          )}
        </section>
        <section className="card !p-3" aria-label="Map of results">
          <MapView
            center={[shown.latitude, shown.longitude]}
            zoom={status === 'done' ? 10 : 9}
            markers={markers}
            radiusKm={status === 'done' ? query.radius : undefined}
            className="h-80 lg:h-[34rem]"
          />
        </section>
      </div>

      <div className="callout mt-6">
        <div>
          <h3 className="text-base">Not finding enough stock?</h3>
          <p className="mt-1 text-sm text-dim">A hospital can alert eligible donors nearby in an emergency.</p>
        </div>
        <Link to={`/emergency?group=${group}&city=${place.key}`} state={{ place }} className="btn btn-primary">Need blood now</Link>
      </div>
    </PageShell>
  );
}
