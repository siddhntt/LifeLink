import { useState } from 'react';
import PageShell from '../layouts/PageShell';
import { locationAPI } from '../services/endpoints';
import { errorMessage } from '../hooks/useApi';
import { cityByKey } from '../config/places';
import { formatDate } from '../utils/constants';
import { Alert, ChipChoice } from '../components/ui';
import LocationPicker from '../components/LocationPicker';
import MapView from '../components/MapView';

const RADII = [10, 25, 50, 100].map((km) => ({ value: km, label: `${km} km` }));

export default function NearbyMapPage() {
  const [place, setPlace] = useState(cityByKey('raipur'));
  const [radius, setRadius] = useState(25);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const search = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data: res } = await locationAPI.nearby({ latitude: place.latitude, longitude: place.longitude, radiusKm: radius });
      setData({ ...res.data, place, radius });
    } catch (err) {
      setData(null);
      setError(errorMessage(err, 'We could not load nearby places. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const markers = data
    ? [
        ...data.bloodBanks.map((b) => ({ id: `b${b.id}`, lat: b.latitude, lng: b.longitude, label: `Blood bank: ${b.name}` })),
        ...data.hospitals.map((h) => ({ id: `h${h.id}`, lat: h.latitude, lng: h.longitude, label: `Hospital: ${h.name}` })),
        ...data.camps.map((c) => ({ id: `c${c.id}`, lat: c.latitude, lng: c.longitude, label: `Camp: ${c.name}` })),
      ].filter((m) => m.lat != null && m.lng != null)
    : [];
  const shown = data?.place || place;

  return (
    <PageShell
      title="Nearby on a map"
      subtitle="Blood banks, hospitals and donation camps around a place."
      crumbs={[{ label: 'Find blood' }]}
    >
      <form className="card" onSubmit={search}>
        <div className="grid gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] md:items-end">
          <LocationPicker value={place} onChange={setPlace} />
          <div>
            <span className="field-label">Search within</span>
            <ChipChoice label="Search radius" options={RADII} value={radius} onChange={setRadius} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Loading…' : 'Show nearby'}</button>
        </div>
      </form>

      {error && <Alert tone="danger" className="mt-5">{error}</Alert>}

      <div className="card mt-5 !p-3">
        <MapView center={[shown.latitude, shown.longitude]} zoom={data ? 10 : 9} markers={markers} radiusKm={data?.radius} className="h-80 lg:h-[30rem]" />
      </div>

      {data && (
        <div className="grid-3 mt-5">
          {[['Blood banks', data.bloodBanks], ['Hospitals', data.hospitals], ['Camps', data.camps]].map(([title, items]) => (
            <section key={title} className="card">
              <h2 className="card-title">{title}</h2>
              <ul className="mt-3 flex flex-col gap-2">
                {items.length ? (
                  items.map((item) => (
                    <li key={item.id} className="row-card !p-3">
                      <div className="grow">
                        <strong>{item.name}</strong>
                        <small>{[item.city, item.distanceKm != null && `${item.distanceKm.toFixed(1)} km`].filter(Boolean).join(' · ')}</small>
                        {item.date && <small>{formatDate(item.date)}</small>}
                      </div>
                    </li>
                  ))
                ) : (
                  <li className="text-sm text-faint">None within {data.radius} km</li>
                )}
              </ul>
            </section>
          ))}
        </div>
      )}
    </PageShell>
  );
}
