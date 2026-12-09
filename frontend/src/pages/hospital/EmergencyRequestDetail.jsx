import { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { emergencyAPI } from '../../services/endpoints';
import { useSocket } from '../../context/SocketContext';
import PageShell from '../../layouts/PageShell';
import { Alert } from '../../components/ui';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { BLOOD_GROUP_LABELS, formatDateTime } from '../../utils/constants';
import { Radio, MapPin, Clock, Users, Target, CheckCircle2, Phone, UserCheck, Droplets, Navigation } from 'lucide-react';
import { fetchDrivingRoute, straightLine } from '../../utils/routing';

const HOSPITAL_ICON = new L.Icon({
  iconUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 50" width="40" height="50">
      <circle cx="20" cy="20" r="18" fill="#ce2f4b" stroke="white" stroke-width="3"/>
      <text x="20" y="26" text-anchor="middle" font-size="18" fill="white">🏥</text>
      <polygon points="20,48 10,34 30,34" fill="#ce2f4b"/>
    </svg>
  `),
  iconSize: [40, 50],
  iconAnchor: [20, 50],
  popupAnchor: [0, -50],
});

const DONOR_ICON = new L.Icon({
  iconUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 50" width="40" height="50">
      <circle cx="20" cy="20" r="18" fill="#1e2a3a" stroke="white" stroke-width="3"/>
      <text x="20" y="26" text-anchor="middle" font-size="18" fill="white">📍</text>
      <polygon points="20,48 10,34 30,34" fill="#1e2a3a"/>
    </svg>
  `),
  iconSize: [40, 50],
  iconAnchor: [20, 50],
  popupAnchor: [0, -50],
});

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Component to auto-fit map bounds when markers change
function FitBounds({ hospital, donor }) {
  const map = useMap();
  useEffect(() => {
    const points = [];
    if (hospital) points.push([hospital.latitude, hospital.longitude]);
    if (donor) points.push([donor.latitude, donor.longitude]);
    if (points.length === 2) {
      map.fitBounds(points, { padding: [40, 40] });
    } else if (points.length === 1) {
      map.setView(points[0], 14);
    }
  }, [hospital, donor, map]);
  return null;
}

export default function EmergencyRequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { on, emit, connected } = useSocket();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingResponse, setUpdatingResponse] = useState(null);
  const [stock, setStock] = useState(null); // null = not loaded, [] = none found
  const [notice, setNotice] = useState(null);

  // Live tracking state
  const [donorLocation, setDonorLocation] = useState(null);
  const [trackingStatus, setTrackingStatus] = useState('waiting');
  const [lastUpdateTime, setLastUpdateTime] = useState(null);
  const [routeCoords, setRouteCoords] = useState([]);

  const load = useCallback(() => {
    emergencyAPI.get(id)
      .then(({ data }) => setRequest(data.data))
      .catch(() => {}) // keep what is on screen if a refresh fails
      .finally(() => setLoading(false));
  }, [id]);

  // Fetch snapshot of last known location on page load
  useEffect(() => {
    emergencyAPI.getDonorLocation(id)
      .then(({ data }) => {
        const locs = data.data?.locations || [];
        if (locs.length > 0) {
          const loc = locs[0];
          setDonorLocation({ latitude: loc.latitude, longitude: loc.longitude, donorProfileId: loc.donorProfileId, timestamp: loc.updatedAt });
          setTrackingStatus('active');
          setLastUpdateTime(new Date(loc.updatedAt));
        }
      })
      .catch(() => {}); // not critical
  }, [id]);

  // Blood banks that already hold this blood group
  useEffect(() => {
    emergencyAPI.getNearbyStock(id).then(({ data }) => setStock(data.data)).catch(() => {});
  }, [id]);

  // Join the emergency-specific room, again after every reconnect
  useEffect(() => {
    if (!connected) return undefined;
    emit('join-emergency', id);
    return () => emit('leave-emergency', id);
  }, [id, connected, emit]);

  // Initial load + socket event subscriptions
  useEffect(() => {
    load();

    // Subscribe to emergency events via global socket
    const unsubs = [
      on('emergency:donor-response', (data) => { if (data.requestId === id) load(); }),
      on('emergency:notification-sent', (data) => { if (data.requestId === id) load(); }),
      on('emergency:radius-expanded', (data) => { if (data.requestId === id) load(); }),
      on('emergency:fulfilled', (data) => { if (data.requestId === id) load(); }),
      on('emergency:cancelled', (data) => { if (data.requestId === id) load(); }),
      on('emergency:status-changed', (data) => { if (data.requestId === id) load(); }),
      // Live location events
      on('donor:location-update', (data) => {
        if (data.requestId === id) {
          setDonorLocation({
            latitude: data.latitude,
            longitude: data.longitude,
            donorProfileId: data.donorProfileId,
            timestamp: data.timestamp,
          });
          setTrackingStatus('active');
          setLastUpdateTime(new Date(data.timestamp));
        }
      }),
      on('donor:location-stopped', (data) => {
        if (data.requestId === id) {
          setTrackingStatus('stopped');
        }
      }),
    ];

    return () => unsubs.forEach((u) => u());
  }, [id, load, on]);

  // Fetch actual driving route when donor location updates
  useEffect(() => {
    if (!donorLocation || !request?.hospital) return;
    const hosp = request.hospital;
    if (!hosp.latitude || !hosp.longitude) return;

    let cancelled = false;
    const from = { latitude: donorLocation.latitude, longitude: donorLocation.longitude };
    const to = { latitude: hosp.latitude, longitude: hosp.longitude };

    fetchDrivingRoute(from, to).then((route) => {
      if (cancelled) return;
      if (route && route.length > 0) {
        setRouteCoords(route);
      } else {
        setRouteCoords(straightLine(from, to));
      }
    });

    return () => { cancelled = true; };
  }, [donorLocation?.latitude, donorLocation?.longitude, request?.hospital?.latitude, request?.hospital?.longitude]);

  const cancel = async () => {
    if (!confirm('Cancel this emergency request?')) return;
    await emergencyAPI.cancel(id);
    navigate('/hospital/requests');
  };

  const updateDonorStatus = async (responseId, status) => {
    setUpdatingResponse(responseId);
    try {
      await emergencyAPI.updateDonorStatus(id, responseId, status);
      load();
    } catch (err) {
      setNotice({ tone: 'danger', text: err.response?.data?.message || 'Failed to update status. Please try again.' });
    } finally {
      setUpdatingResponse(null);
    }
  };

  const crumbs = [{ label: 'Hospital', to: '/hospital/dashboard' }, { label: 'Emergencies', to: '/hospital/requests' }];

  if (loading) return <PageShell title="Emergency request" crumbs={crumbs}><LoadingSpinner /></PageShell>;
  if (!request) {
    return (
      <PageShell title="Request not found" crumbs={crumbs}>
        <div className="card mx-auto max-w-xl text-center">
          <h2>We could not find that request</h2>
          <div className="form-actions mt-4 justify-center"><Link to="/hospital/requests" className="btn btn-primary">Back to emergencies</Link></div>
        </div>
      </PageShell>
    );
  }

  const responses = request.donorResponses || [];
  const notified = responses.filter((r) => r.status === 'NOTIFIED').length;
  const viewed = responses.filter((r) => r.status === 'VIEWED').length;
  const accepted = responses.filter((r) => ['ACCEPTED', 'ARRIVED', 'DONATION_COMPLETED'].includes(r.status));
  const rejected = responses.filter((r) => r.status === 'REJECTED').length;
  const arrived = responses.filter((r) => ['ARRIVED', 'DONATION_COMPLETED'].includes(r.status)).length;
  const completed = responses.filter((r) => r.status === 'DONATION_COMPLETED').length;
  const onTheWay = responses.filter((r) => ['ACCEPTED', 'ARRIVED'].includes(r.status));
  const isActive = !['FULFILLED', 'CANCELLED', 'EXPIRED'].includes(request.status);

  const hospital = request.hospital;
  const hospitalPos = hospital?.latitude && hospital?.longitude
    ? { latitude: hospital.latitude, longitude: hospital.longitude }
    : null;

  const distanceKm =
    hospitalPos && donorLocation
      ? haversineKm(hospitalPos.latitude, hospitalPos.longitude, donorLocation.latitude, donorLocation.longitude)
      : null;

  const secondsSinceUpdate = lastUpdateTime
    ? Math.round((Date.now() - lastUpdateTime) / 1000)
    : null;

  const tiles = [
    { icon: Users, label: 'Notified', value: request.notifiedCount },
    { icon: Clock, label: 'Responded', value: request.respondedCount },
    { icon: CheckCircle2, label: 'Accepted', value: `${request.acceptedUnits}/${request.requiredUnits}` },
    { icon: Target, label: 'Radius', value: `${request.currentRadiusKm} km` },
    { icon: UserCheck, label: 'Arrived', value: arrived },
    { icon: Droplets, label: 'Donated', value: completed },
  ];

  return (
    <PageShell
      title={`${BLOOD_GROUP_LABELS[request.bloodGroup]} emergency`}
      subtitle={[
        `${request.requiredUnits} ${request.requiredUnits === 1 ? 'unit' : 'units'} needed by ${formatDateTime(request.requiredBy)}`,
        hospital && `${hospital.name}, ${hospital.city}`,
      ].filter(Boolean).join(' · ')}
      crumbs={crumbs}
      actions={
        <>
          {isActive && <Radio className="h-5 w-5 animate-pulse text-coral-deep" aria-label="Searching for donors" />}
          <StatusBadge status={request.status} />
          {isActive && <button type="button" onClick={cancel} className="btn btn-danger btn-sm">Cancel request</button>}
        </>
      }
    >
      <div className="stack">
        {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

        <div className="metric-grid">
          {tiles.map(({ icon: Icon, label, value }) => (
            <div key={label} className="metric text-center">
              <Icon className="mx-auto h-5 w-5 text-coral-deep" aria-hidden="true" />
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>

        {request.instructions && (
          <Alert tone="info" title="Instructions for donors">{request.instructions}</Alert>
        )}

        {request.flaggedForReview && (
          <Alert tone="warning" title="Flagged for admin review">{request.flagReason}</Alert>
        )}

        {isActive && request.acceptedUnits >= request.requiredUnits && (
          <Alert tone="info" title="Enough donors have accepted, so the search is paused.">
            It restarts if you mark a donor as a no-show or unable to donate.
          </Alert>
        )}

        {/* Tested blood already in a blood bank is faster than any donor */}
        {isActive && stock && (
          <section className="card">
            <h2 className="flex items-center gap-2"><Droplets className="h-5 w-5 text-coral-deep" /> {BLOOD_GROUP_LABELS[request.bloodGroup]} whole blood in nearby blood banks</h2>
            {stock.length ? (
              <>
                <p className="mt-1 text-sm text-dim">Call to confirm the units are still available before sending anyone.</p>
                <div className="mt-3 flex flex-col gap-2.5">
                  {stock.map((bank) => (
                    <div key={bank.id} className="row-card">
                      <div className="grow">
                        <strong>{bank.name}</strong>
                        <small>{bank.distanceKm.toFixed(1)} km · {bank.lastUpdated ? `Stock updated ${formatDateTime(bank.lastUpdated)}` : 'Stock update time unknown'}</small>
                      </div>
                      <span className="badge badge-success">{bank.availableUnits} {bank.availableUnits === 1 ? 'unit' : 'units'}</span>
                      <a href={`tel:${bank.contactPhone}`} className="btn btn-primary btn-sm"><Phone className="h-3.5 w-3.5" /> Call</a>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-1 text-sm text-dim">No registered blood bank nearby lists this group. Donors are being contacted.</p>
            )}
          </section>
        )}

        {/* Live donor tracking */}
        {isActive && onTheWay.length > 0 && (
          <section className="card">
            <div className="card-head">
              <h2 className="flex items-center gap-2"><Navigation className="h-5 w-5 text-coral-deep" /> Live donor tracking</h2>
              <div className="flex items-center gap-2 text-sm" role="status">
                {trackingStatus === 'active' && (<><span className="h-2 w-2 animate-pulse rounded-full bg-mint-deep" /><span className="font-semibold text-mint-deep">En route</span></>)}
                {trackingStatus === 'stopped' && (<><span className="h-2 w-2 rounded-full bg-faint" /><span className="text-faint">Tracking stopped</span></>)}
                {trackingStatus === 'waiting' && (<><span className="h-2 w-2 rounded-full bg-[var(--amber-deep)]" /><span className="text-[var(--amber-deep)]">Waiting for the donor…</span></>)}
              </div>
            </div>

            {donorLocation && hospitalPos && (
              <div className="alert alert-info mt-4">
                <MapPin aria-hidden="true" />
                <div className="flex flex-wrap gap-x-5 gap-y-1">
                  <span className="font-semibold">Distance: {distanceKm != null ? `${distanceKm.toFixed(2)} km` : '—'}</span>
                  {secondsSinceUpdate != null && (
                    <span>Last updated {secondsSinceUpdate < 60 ? `${secondsSinceUpdate} s` : `${Math.round(secondsSinceUpdate / 60)} min`} ago</span>
                  )}
                </div>
              </div>
            )}

            {hospitalPos ? (
              <div className="mt-4 h-72 overflow-hidden rounded-xl ring-1 ring-line">
                <MapContainer center={[hospitalPos.latitude, hospitalPos.longitude]} zoom={13} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <FitBounds hospital={hospitalPos} donor={donorLocation} />
                  <Marker position={[hospitalPos.latitude, hospitalPos.longitude]} icon={HOSPITAL_ICON}>
                    <Popup><strong>🏥 {hospital.name}</strong><br />{hospital.city}</Popup>
                  </Marker>
                  {donorLocation && (
                    <Marker position={[donorLocation.latitude, donorLocation.longitude]} icon={DONOR_ICON}>
                      <Popup>
                        <strong>📍 Donor en route</strong>
                        {distanceKm != null && <><br />{distanceKm.toFixed(2)} km from hospital</>}
                      </Popup>
                    </Marker>
                  )}
                  {routeCoords.length > 0 && <Polyline positions={routeCoords} pathOptions={{ color: '#1e2a3a', weight: 4, opacity: 0.8 }} />}
                </MapContainer>
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-surface p-4 text-center text-sm text-dim">Hospital location is not set, so the map is unavailable.</p>
            )}

            {trackingStatus === 'waiting' && (
              <p className="mt-3 text-center text-xs text-faint">The donor marker appears once the donor starts sharing their location on their device.</p>
            )}
          </section>
        )}

        {request.radiusExpansions?.length > 0 && (
          <section className="card">
            <h2 className="card-title">Search radius timeline</h2>
            <div className="mt-4">
              {request.radiusExpansions.map((e) => (
                <div key={e.id} className="timeline-step !pb-4">
                  <span className="timeline-num !h-8 !w-8">{e.toRadiusKm}</span>
                  <div>
                    <h3 className="!mt-0.5 !text-sm">{e.fromRadiusKm} → {e.toRadiusKm} km</h3>
                    <p>{e.donorsNotified} more donors notified · {formatDateTime(e.expandedAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="card">
          <div className="card-head">
            <h2>Donor responses ({responses.length})</h2>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <span className="badge badge-info">{notified} notified</span>
              <span className="badge badge-warning">{viewed} viewed</span>
              <span className="badge badge-success">{accepted.length} accepted</span>
              <span className="badge badge-danger">{rejected} declined</span>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2.5">
            {responses.length ? responses.map((r) => (
              <div key={r.id} className="row-card">
                <div className="grow">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="!inline">{r.donorProfile?.user?.fullName || 'Donor'}</strong>
                    <StatusBadge status={r.status} />
                  </div>
                  <small className="mt-1 flex flex-wrap gap-x-3">
                    {r.distanceKm != null && <span>{r.distanceKm.toFixed(1)} km</span>}
                    {r.priorityScore != null && <span>Score {r.priorityScore.toFixed(1)}</span>}
                    {r.responseTimeMs != null && <span>Replied in {(r.responseTimeMs / 1000).toFixed(0)} s</span>}
                    {r.notifiedAtRadiusKm != null && <span>Alerted at {r.notifiedAtRadiusKm} km</span>}
                  </small>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {r.donorProfile?.user?.phone && (
                    <a href={`tel:${r.donorProfile.user.phone}`} className="btn btn-outline btn-sm"><Phone className="h-3 w-3" /> Call</a>
                  )}
                  {r.status === 'ACCEPTED' && (
                    <button type="button" onClick={() => updateDonorStatus(r.id, 'ARRIVED')} disabled={updatingResponse === r.id} className="btn btn-ink btn-sm">
                      {updatingResponse === r.id ? '…' : 'Mark arrived'}
                    </button>
                  )}
                  {r.status === 'ACCEPTED' && (
                    <button
                      type="button"
                      onClick={() => { if (confirm('Mark this donor as a no-show? The search for donors will restart.')) updateDonorStatus(r.id, 'NO_SHOW'); }}
                      disabled={updatingResponse === r.id}
                      className="btn btn-danger btn-sm"
                    >
                      {updatingResponse === r.id ? '…' : 'No-show'}
                    </button>
                  )}
                  {r.status === 'ARRIVED' && (
                    <button
                      type="button"
                      onClick={() => { if (confirm('This donor could not donate (for example, failed the medical check)? The search for donors will restart.')) updateDonorStatus(r.id, 'DEFERRED'); }}
                      disabled={updatingResponse === r.id}
                      className="btn btn-danger btn-sm"
                    >
                      {updatingResponse === r.id ? '…' : 'Could not donate'}
                    </button>
                  )}
                  {r.status === 'ARRIVED' && (
                    <button type="button" onClick={() => updateDonorStatus(r.id, 'DONATION_COMPLETED')} disabled={updatingResponse === r.id} className="btn btn-success btn-sm">
                      {updatingResponse === r.id ? '…' : 'Mark donated'}
                    </button>
                  )}
                </div>
              </div>
            )) : (
              <div className="py-8 text-center">
                {isActive ? (
                  <>
                    <Radio className="mx-auto h-8 w-8 animate-pulse text-faint" />
                    <p className="mt-2 text-sm text-dim">Searching for eligible donors…</p>
                  </>
                ) : (
                  <p className="text-sm text-dim">No donor responses recorded.</p>
                )}
              </div>
            )}
          </div>
        </section>

        {request.status === 'FULFILLED' && (
          <Alert tone="success" title="Emergency request fulfilled">All required units have been donated. Further notifications have been stopped.</Alert>
        )}
        {request.status === 'CANCELLED' && (
          <Alert tone="info" title="This emergency request was cancelled">{request.cancelledAt && `Cancelled at ${formatDateTime(request.cancelledAt)}`}</Alert>
        )}
        {request.status === 'EXPIRED' && <Alert tone="warning" title="This emergency request has expired" />}
      </div>
    </PageShell>
  );
}
