import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { emergencyAPI } from '../../services/endpoints';
import { useSocket } from '../../context/SocketContext';
import DashboardLayout from '../../layouts/DashboardLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import { BLOOD_GROUP_LABELS, formatDateTime } from '../../utils/constants';
import { MapPin, Navigation, WifiOff, AlertTriangle, CheckCircle, XCircle, ExternalLink } from 'lucide-react';
import { fetchDrivingRoute, straightLine } from '../../utils/routing';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const HOSPITAL_ICON = new L.Icon({
  iconUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 50" width="40" height="50">
      <circle cx="20" cy="20" r="18" fill="#ef4444" stroke="white" stroke-width="3"/>
      <text x="20" y="26" text-anchor="middle" font-size="18" fill="white">🏥</text>
      <polygon points="20,48 10,34 30,34" fill="#ef4444"/>
    </svg>
  `),
  iconSize: [40, 50], iconAnchor: [20, 50], popupAnchor: [0, -50],
});

const DONOR_ICON = new L.Icon({
  iconUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 50" width="40" height="50">
      <circle cx="20" cy="20" r="18" fill="#2563eb" stroke="white" stroke-width="3"/>
      <text x="20" y="26" text-anchor="middle" font-size="18" fill="white">📍</text>
      <polygon points="20,48 10,34 30,34" fill="#2563eb"/>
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
  [STATUS.IDLE]: { color: 'bg-gray-100 text-gray-700', icon: MapPin, text: 'Location sharing not started' },
  [STATUS.REQUESTING]: { color: 'bg-blue-100 text-blue-700', icon: Navigation, text: 'Requesting location permission...' },
  [STATUS.ACTIVE]: { color: 'bg-green-100 text-green-700', icon: Navigation, text: 'Location sharing active' },
  [STATUS.DENIED]: { color: 'bg-red-100 text-red-700', icon: AlertTriangle, text: 'Location permission denied' },
  [STATUS.UNAVAILABLE]: { color: 'bg-orange-100 text-orange-700', icon: AlertTriangle, text: 'Location unavailable' },
  [STATUS.STOPPED]: { color: 'bg-gray-100 text-gray-700', icon: XCircle, text: 'Location sharing stopped' },
  [STATUS.DISCONNECTED]: { color: 'bg-yellow-100 text-yellow-700', icon: WifiOff, text: 'Connection lost — reconnecting...' },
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
    <div className="h-64 lg:h-96 overflow-hidden rounded-xl ring-1 ring-gray-200">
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
            pathOptions={{ color: '#2563eb', weight: 4, opacity: 0.8 }}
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

  const watchIdRef = useRef(null);
  const lastPositionRef = useRef(null);
  const lastSentTimeRef = useRef(0);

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
        alert(reason || 'Tracking stopped');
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

        if (connected) {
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
  }, [id]);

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
      alert(err.response?.data?.message || 'Failed to respond');
    } finally {
      setResponding(false);
    }
  };

  if (loading) return <DashboardLayout><LoadingSpinner /></DashboardLayout>;
  if (!request) return <DashboardLayout><p>Emergency request not found</p></DashboardLayout>;

  const isActive = !['FULFILLED', 'CANCELLED', 'EXPIRED'].includes(request.status);
  const trackingUi = STATUS_UI[trackingStatus];
  const TrackingIcon = trackingUi.icon;
  const showNavigationMap = hasAccepted && request.hospital?.latitude && request.hospital?.longitude;
  const hasRightColumn = (!hasAccepted && isActive) || showNavigationMap;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Emergency Banner */}
        <div className="flex flex-col items-center justify-between gap-2 rounded-xl bg-red-50 p-5 text-center ring-1 ring-red-200 sm:flex-row sm:px-6 sm:text-left">
          <h1 className="text-xl font-bold text-red-800 sm:text-2xl">Emergency Blood Required</h1>
          <p className="text-4xl font-bold text-red-600">{BLOOD_GROUP_LABELS[request.bloodGroup]}</p>
        </div>

        {/* Accepted success */}
        {hasAccepted && (
          <div className="flex items-center gap-3 rounded-xl bg-green-50 p-4 ring-1 ring-green-200">
            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
            <div>
              <p className="font-medium text-green-800">You have accepted this request</p>
              <p className="text-sm text-green-700">Please proceed to {request.hospital?.name} as soon as possible.</p>
            </div>
          </div>
        )}

        <div className={hasRightColumn ? 'grid gap-6 lg:grid-cols-12 items-start' : 'space-y-4'}>
          {/* Left / Main Info Column */}
          <div className={`space-y-4 ${hasRightColumn ? (showNavigationMap ? 'lg:col-span-5' : 'lg:col-span-7') : ''}`}>
            {/* Details */}
            <div className="rounded-xl bg-white p-5 shadow-sm space-y-3">
              <div className="flex justify-between gap-4"><span className="text-gray-600">Hospital</span><span className="font-medium text-right">{request.hospital?.name}</span></div>
              <div className="flex justify-between gap-4"><span className="text-gray-600">Units Required</span><span className="font-medium">{request.requiredUnits}</span></div>
              <div className="flex justify-between gap-4"><span className="text-gray-600">Required By</span><span className="font-medium text-right">{formatDateTime(request.requiredBy)}</span></div>
              {request.instructions && (
                <div><span className="text-gray-600">Instructions:</span><p className="mt-1 text-sm">{request.instructions}</p></div>
              )}
              <p className="text-xs text-gray-400 pt-1">Patient identity is not shared. Only respond if you are available and eligible.</p>
            </div>

            {/* Live Location Tracking (shown after accepting) */}
            {hasAccepted && isActive && (
              <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                    <Navigation className="h-5 w-5 text-blue-600" />
                    Live Location Sharing
                  </h2>
                  {lastUpdateTime && trackingStatus === STATUS.ACTIVE && (
                    <span className="text-xs text-gray-400">
                      Updated {Math.round((Date.now() - lastUpdateTime) / 1000)}s ago
                    </span>
                  )}
                </div>

                {/* Status indicator */}
                <div className={`mb-4 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${trackingUi.color}`}>
                  <TrackingIcon className="h-4 w-4 flex-shrink-0" />
                  <span>{trackingUi.text}</span>
                  {trackingStatus === STATUS.ACTIVE && (
                    <span className="ml-auto h-2 w-2 animate-pulse rounded-full bg-green-500" />
                  )}
                </div>

                {/* Privacy notice */}
                <p className="mb-4 text-xs text-gray-500">
                  📍 Your location is shared <strong>only</strong> with the hospital during this emergency.
                  It stops automatically when you click Stop or when the emergency ends.
                </p>

                {/* Browser limitation notice */}
                {!('geolocation' in navigator) && (
                  <div className="mb-3 rounded-lg bg-orange-50 p-3 text-xs text-orange-700 ring-1 ring-orange-200">
                    ⚠ Your browser does not support location sharing. Please use a modern browser.
                  </div>
                )}

                {/* Buttons */}
                <div className="flex gap-3">
                  {(trackingStatus === STATUS.IDLE || trackingStatus === STATUS.STOPPED || trackingStatus === STATUS.DENIED || trackingStatus === STATUS.UNAVAILABLE) && (
                    <button
                      onClick={startTracking}
                      disabled={!('geolocation' in navigator)}
                      className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                      <Navigation className="h-4 w-4" />
                      Start Live Location Sharing
                    </button>
                  )}

                  {(trackingStatus === STATUS.ACTIVE || trackingStatus === STATUS.REQUESTING || trackingStatus === STATUS.DISCONNECTED) && (
                    <button
                      onClick={stopTracking}
                      className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-red-300 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <XCircle className="h-4 w-4" />
                      Stop Live Location Sharing
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right / Action or Map Column */}
          {hasRightColumn && (
            <div className={showNavigationMap ? 'lg:col-span-7' : 'lg:col-span-5'}>
              {/* Accept / Decline (shown if not yet accepted) */}
              {!hasAccepted && isActive && (
                <div className="rounded-xl bg-white p-5 shadow-sm">
                  <div className="flex gap-3">
                    <button onClick={() => respond('ACCEPTED')} disabled={responding}
                      className="flex-1 rounded-xl bg-green-600 py-3 font-semibold text-white hover:bg-green-700 disabled:opacity-50 transition-colors">
                      {responding ? 'Processing...' : 'Accept'}
                    </button>
                    <button onClick={() => respond('REJECTED')} disabled={responding}
                      className="flex-1 rounded-xl border border-gray-300 py-3 font-semibold hover:bg-gray-50 disabled:opacity-50 transition-colors">
                      Decline
                    </button>
                  </div>
                </div>
              )}

              {/* Navigation Map (shown after accepting) */}
              {showNavigationMap && (
                <div className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
                  <h2 className="mb-3 font-semibold text-gray-900 flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-red-500" />
                    Navigate to Hospital
                  </h2>
                  <DonorRouteMap
                    hospital={request.hospital}
                    donorPos={donorPos}
                    routeCoords={routeCoords}
                    setRouteCoords={setRouteCoords}
                  />
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${request.hospital.latitude},${request.hospital.longitude}`}
                    target="_blank" rel="noopener noreferrer"
                    className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open in Google Maps
                  </a>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Request ended */}
        {!isActive && (
          <div className="rounded-xl bg-gray-50 p-4 text-center text-gray-600 ring-1 ring-gray-200">
            <p className="font-medium">This emergency request is no longer active ({request.status})</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
