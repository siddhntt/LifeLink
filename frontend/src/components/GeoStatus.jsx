import { CheckCircle2, Loader, MapPin, AlertTriangle } from 'lucide-react';

import { GEO } from '../utils/geo';

// One status line for "we are asking your browser for a location", used by every registration form.
export default function GeoStatus({ status, latitude, longitude, onRetry, deniedText, unavailableText = 'Location is not available on this device.' }) {
  if (status === GEO.REQUESTING) {
    return (
      <div className="alert alert-info" role="status">
        <Loader className="animate-spin" aria-hidden="true" /> <div>Asking your browser for your location…</div>
      </div>
    );
  }
  if (status === GEO.CAPTURED) {
    return (
      <div className="alert alert-success" role="status">
        <CheckCircle2 aria-hidden="true" />
        <div>Location saved ({Number(latitude).toFixed(4)}, {Number(longitude).toFixed(4)})</div>
      </div>
    );
  }
  if (status === GEO.DENIED) {
    return (
      <div className="alert alert-warning" role="status">
        <AlertTriangle aria-hidden="true" />
        <div>
          {deniedText || 'Location permission was denied.'}{' '}
          {onRetry && <button type="button" onClick={onRetry} className="inline-link">Try again</button>}
        </div>
      </div>
    );
  }
  return (
    <div className="alert alert-info" role="status">
      <MapPin aria-hidden="true" /> <div>{unavailableText}</div>
    </div>
  );
}
