import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import { useEffect } from 'react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Moves the map when the search centre changes.
function Recenter({ lat, lng, zoom }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], zoom);
  }, [map, lat, lng, zoom]);
  return null;
}

export default function MapView({ center = [20.5937, 78.9629], zoom = 12, markers = [], radiusKm, className = 'h-72 sm:h-96' }) {
  return (
    <MapContainer center={center} zoom={zoom} className={`w-full ${className}`} scrollWheelZoom={false}>
      <Recenter lat={center[0]} lng={center[1]} zoom={zoom} />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {radiusKm && (
        <Circle center={center} radius={radiusKm * 1000} pathOptions={{ color: '#ce2f4b', fillOpacity: 0.08, weight: 2 }} />
      )}
      {markers.map((m) => (
        <Marker key={m.id || `${m.lat}-${m.lng}`} position={[m.lat, m.lng]}>
          {m.label && <Popup>{m.label}</Popup>}
        </Marker>
      ))}
    </MapContainer>
  );
}
