import { useEffect, useState, useRef, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { emergencyAPI } from '../../services/endpoints';
import { useSocket } from '../../context/SocketContext';
import PageShell from '../../layouts/PageShell';
import { Alert, Fact } from '../../components/ui';
import LoadingSpinner from '../../components/LoadingSpinner';
import { BLOOD_GROUP_LABELS, formatDateTime } from '../../utils/constants';
import { MapPin, Navigation, WifiOff, AlertTriangle, XCircle, ExternalLink } from 'lucide-react';
import { fetchDrivingRoute, straightLine } from '../../utils/routing';

const HOSPITAL_ICON = new L.Icon({
  iconUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 50" width="40" height="50">
      <circle cx="20" cy="20" r="18" fill="#ce2f4b" stroke="white" stroke-width="3"/>
      <text x="20" y="26" text-anchor="middle" font-size="18" fill="white">🏥</text>
      <polygon points="20,48 10,34 30,34" fill="#ce2f4b"/>
    </svg>
  `),
  iconSize: [40, 50], iconAnchor: [20, 50], popupAnchor: [0, -50],
});

const DONOR_ICON = new L.Icon({
  iconUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 50" width="40" height="50">
      <circle cx="20" cy="20" r="18" fill="#1e2a3a" stroke="white" stroke-width="3"/>
      <text x="20" y="26" text-anchor="middle" font-size="18" fill="white">📍</text>
      <polygon points="20,48 10,34 30,34" fill="#1e2a3a"/>
    </svg>
  `),
  iconSize: [40, 50], iconAnchor: [20, 50], popupAnchor: [0, -50],
});

function FitBounds({ hospital, donor }) {
  const map = useMap();
  useEffect(() => {
    const pts = [];
    if (hospital) pts.push([hospital.lat, hospital.lng]);
    if (donor) pts.push([donor.lat, donor.lng]);
    if (pts.length === 2) map.fitBounds(pts, { padding: [40, 40] });
    else if (pts.length === 1) map.setView(pts[0], 14);
  }, [hospital, donor, map]);
  return null;
}

const THROTTLE_MS = 7000;       // send location every ~7s
const MIN_DISTANCE_M = 30;      // or when moved at least 30 metres

function haversineMetres(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const STATUS = {
  IDLE: 'idle',
  REQUESTING: 'requesting',
  ACTIVE: 'active',
  DENIED: 'denied',
  UNAVAILABLE: 'unavailable',
  STOPPED: 'stopped',
  DISCONNECTED: 'disconnected',
};

const STATUS_UI = {
  [STATUS.IDLE]: { color: 'bg-surface text-dim', icon: MapPin, text: 'Location sharing not started' },
  [STATUS.REQUESTING]: { color: 'bg-[var(--sky-wash)] text-[var(--sky-deep)]', icon: Navigation, text: 'Requesting location permission...' },
  [STATUS.ACTIVE]: { color: 'bg-[var(--mint-wash)] text-mint-deep', icon: Navigation, text: 'Location sharing active' },
  [STATUS.DENIED]: { color: 'bg-[var(--coral-wash)] text-coral-deep', icon: AlertTriangle, text: 'Location permission denied' },
  [STATUS.UNAVAILABLE]: { color: 'bg-[var(--amber-wash)] text-[var(--amber-deep)]', icon: AlertTriangle, text: 'Location unavailable' },
  [STATUS.STOPPED]: { color: 'bg-surface text-dim', icon: XCircle, text: 'Location sharing stopped' },
  [STATUS.DISCONNECTED]: { color: 'bg-[var(--amber-wash)] text-[var(--amber-deep)]', icon: WifiOff, text: 'Connection lost — reconnecting...' },
};

// Sub-component: map with actual driving route
function DonorRouteMap({ hospital, donorPos, routeCoords, setRouteCoords }) {
  // Fetch driving route when donor position changes
  useEffect(() => {
    if (!donorPos || !hospital?.latitude || !hospital?.longitude) return;

    let cancelled = false;
    const from = { latitude: donorPos.latitude, longitude: donorPos.longitude };
    const to = { latitude: hospital.latitude, longitude: hospital.longitude };

    fetchDrivingRoute(from, to).then((route) => {
      if (cancelled) return;
      if (route && route.length > 0) {
        setRouteCoords(route);
      } else {
        // Fallback to straight line
        setRouteCoords(straightLine(from, to));
      }
    });

    return () => { cancelled = true; };
  }, [donorPos?.latitude, donorPos?.longitude, hospital?.latitude, hospital?.longitude, setRouteCoords]);

  const hospPos = [hospital.latitude, hospital.longitude];

  return (
    <div className="h-64 overflow-hidden rounded-xl ring-1 ring-line">
      <MapContainer
        center={hospPos}
        zoom={13}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds
          hospital={{ lat: hospital.latitude, lng: hospital.longitude }}
          donor={donorPos ? { lat: donorPos.latitude, lng: donorPos.longitude } : null}
        />
        <Marker position={hospPos} icon={HOSPITAL_ICON}>
          <Popup><strong>🏥 {hospital.name}</strong><br />{hospital.city}</Popup>
        </Marker>
        {donorPos && (
          <Marker position={[donorPos.latitude, donorPos.longitude]} icon={DONOR_ICON}>
            <Popup><strong>📍 Your Location</strong></Popup>
          </Marker>
        )}
        {routeCoords.length > 0 && (
          <Polyline
            positions={routeCoords}
            pathOptions={{ color: '#1e2a3a', weight: 4, opacity: 0.8 }}
          />
        )}
      </MapContainer>
    </div>
  );
}

export default function EmergencyResponsePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { on, emit, connected } = useSocket();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [responding, setResponding] = useState(false);
  const [hasAccepted, setHasAccepted] = useState(false);
  const [trackingStatus, setTrackingStatus] = useState(STATUS.IDLE);
  const [lastUpdateTime, setLastUpdateTime] = useState(null);
  const [donorPos, setDonorPos] = useState(null);
  const [routeCoords, setRouteCoords] = useState([]);
  const [notice, setNotice] = useState(null);

  const watchIdRef = useRef(null);
  const lastPositionRef = useRef(null);
  const lastSentTimeRef = useRef(0);

  // The GPS callback outlives renders, so it reads the connection state from a ref
  const connectedRef = useRef(connected);
  useEffect(() => { connectedRef.current = connected; }, [connected]);

  useEffect(() => {
    emergencyAPI.get(id).then(({ data }) => {
      const req = data.data;
      setRequest(req);
      // Check if this donor has already accepted
      const responses = req.donorResponses || [];
      const myResponse = responses.find(
        (r) => r.status === 'ACCEPTED' || r.status === 'ARRIVED'
      );
      if (myResponse) setHasAccepted(true);
    }).finally(() => setLoading(false));
  }, [id]);

  // Listen for socket tracking events
  useEffect(() => {
    const unsubs = [
      on('donor:tracking-joined', () => {
        console.log('[Tracking] Joined emergency room');
      }),
      on('donor:tracking-stopped', ({ reason }) => {
        stopTracking();
        setNotice({ tone: 'info', text: reason || 'Location sharing stopped.' });
      }),
      on('error', (err) => {
        console.error('[Socket] Error:', err.message);
      }),
    ];

    return () => unsubs.forEach((u) => u());
  }, [on]);

  // Track connection status changes
  useEffect(() => {
    if (!connected && trackingStatus === STATUS.ACTIVE) {
      setTrackingStatus(STATUS.DISCONNECTED);
    } else if (connected && trackingStatus === STATUS.DISCONNECTED) {
      setTrackingStatus(STATUS.ACTIVE);
    }
  }, [connected, trackingStatus]);

  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    emit('donor:location-stop', { requestId: id });
    lastPositionRef.current = null;
    lastSentTimeRef.current = 0;
    setTrackingStatus(STATUS.STOPPED);
  }, [id, emit]);

  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setTrackingStatus(STATUS.UNAVAILABLE);
      return;
    }

    setTrackingStatus(STATUS.REQUESTING);

    // Join the socket room first
    emit('donor:join-tracking', id);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const now = Date.now();

        // Throttle: only send if enough time passed OR enough distance moved
        const timeSinceLast = now - lastSentTimeRef.current;
        const last = lastPositionRef.current;
        const distMoved = last
          ? haversineMetres(last.latitude, last.longitude, latitude, longitude)
          : Infinity;

        if (timeSinceLast < THROTTLE_MS && distMoved < MIN_DISTANCE_M) return;

        lastSentTimeRef.current = now;
        lastPositionRef.current = { latitude, longitude };
        setDonorPos({ latitude, longitude });

        if (connectedRef.current) {
          emit('donor:location-update', {
            requestId: id,
            latitude,
            longitude,
            accuracy,
          });
          setLastUpdateTime(new Date());
          setTrackingStatus(STATUS.ACTIVE);
        } else {
          setTrackingStatus(STATUS.DISCONNECTED);
        }
      },
      (err) => {
        if (err.code === 1) { // PERMISSION_DENIED
          setTrackingStatus(STATUS.DENIED);
        } else {
          setTrackingStatus(STATUS.UNAVAILABLE);
        }
        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000,
      }
    );
  }, [id, emit]);

  // Cleanup watch on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const respond = async (response) => {
    setResponding(true);
    try {
      await emergencyAPI.respond(id, response);
      if (response === 'ACCEPTED') {
        setHasAccepted(true);
      } else {
        navigate('/donor/dashboard');
      }
    } catch (err) {
      setNotice({ tone: 'danger', text: err.response?.data?.message || 'Failed to respond. Please try again.' });
    } finally {
      setResponding(false);
    }
  };

  const crumbs = [{ label: 'Donor', to: '/donor/dashboard' }];

  if (loading) return <PageShell title="Emergency request" crumbs={crumbs}><LoadingSpinner /></PageShell>;
  if (!request) {
    return (
      <PageShell title="Request not found" crumbs={crumbs}>
        <div className="card mx-auto max-w-xl text-center">
          <h2>We could not find that request</h2>
          <p className="mt-2 text-sm text-dim">It may have been cancelled, or the link is wrong.</p>
          <div className="form-actions mt-4 justify-center"><Link to="/donor/dashboard" className="btn btn-primary">Back to dashboard</Link></div>
        </div>
      </PageShell>
    );
  }

  const isActive = !['FULFILLED', 'CANCELLED', 'EXPIRED'].includes(request.status);
  const myStatus = request.donorResponses?.[0]?.status;
  const canRespond = isActive && !hasAccepted && ['NOTIFIED', 'VIEWED'].includes(myStatus);
  const trackingUi = STATUS_UI[trackingStatus];
  const TrackingIcon = trackingUi.icon;

  return (
    <PageShell
      title={`${BLOOD_GROUP_LABELS[request.bloodGroup]} blood needed`}
      subtitle={request.hospital?.name}
      crumbs={crumbs}
      narrow
    >
      <div className="stack">
        {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

        <section className="card text-center">
          <p className="eyebrow">Emergency blood required</p>
          <p className="mt-1 font-display text-6xl font-extrabold text-coral-deep">{BLOOD_GROUP_LABELS[request.bloodGroup]}</p>
          <div className="fact-grid mt-5 text-left">
            <Fact label="Hospital">{request.hospital?.name}</Fact>
            <Fact label="Units needed">{request.requiredUnits}</Fact>
            <Fact label="Needed by">{formatDateTime(request.requiredBy)}</Fact>
          </div>
          {request.instructions && (
            <p className="mt-4 text-left text-sm text-dim"><strong className="text-ink">Instructions:</strong> {request.instructions}</p>
          )}
          <p className="mt-4 text-xs text-faint">The patient&apos;s identity is not shared. Only respond if you are available and eligible.</p>
        </section>

        {canRespond && (
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => respond('ACCEPTED')} disabled={responding} className="btn btn-success">
              {responding ? 'Processing…' : 'Accept'}
            </button>
            <button type="button" onClick={() => respond('REJECTED')} disabled={responding} className="btn btn-outline">Decline</button>
          </div>
        )}

        {hasAccepted && (
          <Alert tone="success" title="You have accepted this request">
            Please go to {request.hospital?.name} as soon as you can.
          </Alert>
        )}

        {hasAccepted && isActive && (
          <section className="card">
            <div className="card-head">
              <h2 className="flex items-center gap-2"><Navigation className="h-5 w-5 text-coral-deep" /> Share live location</h2>
              {lastUpdateTime && trackingStatus === STATUS.ACTIVE && (
                <span className="text-xs text-faint">Updated {Math.round((Date.now() - lastUpdateTime) / 1000)} s ago</span>
              )}
            </div>

            <div className={`mt-4 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${trackingUi.color}`} role="status">
              <TrackingIcon className="h-4 w-4 flex-shrink-0" />
              <span>{trackingUi.text}</span>
              {trackingStatus === STATUS.ACTIVE && <span className="ml-auto h-2 w-2 animate-pulse rounded-full bg-mint-deep" />}
            </div>

            <p className="mt-3 text-xs text-faint">
              Your location is shared <strong>only</strong> with the hospital during this emergency. It stops when you press Stop or when the emergency ends.
            </p>

            {!('geolocation' in navigator) && (
              <Alert tone="warning" className="mt-3">Your browser does not support location sharing. Please use a modern browser.</Alert>
            )}

            <div className="form-actions mt-4">
              {[STATUS.IDLE, STATUS.STOPPED, STATUS.DENIED, STATUS.UNAVAILABLE].includes(trackingStatus) && (
                <button type="button" onClick={startTracking} disabled={!('geolocation' in navigator)} className="btn btn-primary btn-block">
                  <Navigation className="h-4 w-4" /> Start sharing my location
                </button>
              )}
              {[STATUS.ACTIVE, STATUS.REQUESTING, STATUS.DISCONNECTED].includes(trackingStatus) && (
                <button type="button" onClick={stopTracking} className="btn btn-danger btn-block">
                  <XCircle className="h-4 w-4" /> Stop sharing
                </button>
              )}
            </div>
          </section>
        )}

        {hasAccepted && request.hospital?.latitude && request.hospital?.longitude && (
          <section className="card">
            <h2 className="flex items-center gap-2"><MapPin className="h-5 w-5 text-coral-deep" /> Way to the hospital</h2>
            <div className="mt-3">
              <DonorRouteMap hospital={request.hospital} donorPos={donorPos} routeCoords={routeCoords} setRouteCoords={setRouteCoords} />
            </div>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${request.hospital.latitude},${request.hospital.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ink btn-block mt-3"
            >
              <ExternalLink className="h-4 w-4" /> Open in Google Maps
            </a>
          </section>
        )}

        {myStatus === 'DONATION_COMPLETED' && <Alert tone="success" title="Thank you">Your donation has been recorded.</Alert>}

        {!isActive && (
          <Alert tone="info" title="This request is no longer active">Status: {request.status.replace(/_/g, ' ').toLowerCase()}.</Alert>
        )}
      </div>
    </PageShell>
  );
}
