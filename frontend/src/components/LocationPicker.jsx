import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { CITIES, cityByKey } from '../config/places';

const MESSAGES = {
  denied: 'Location access is blocked. Pick a city instead, or allow location in your browser.',
  unavailable: 'We could not find your location. Pick a city instead.',
};

// value: { key, label, latitude, longitude } | null
export default function LocationPicker({ value, onChange, label = 'Near' }) {
  const [problem, setProblem] = useState('');
  const [locating, setLocating] = useState(false);

  const choose = (key) => {
    const city = cityByKey(key);
    if (city) onChange(city);
    setProblem('');
  };

  const locate = () => {
    if (!navigator.geolocation) {
      setProblem('unavailable');
      return;
    }
    setLocating(true);
    setProblem('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onChange({ key: 'me', label: 'My location', latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      },
      (err) => {
        setLocating(false);
        setProblem(err.code === 1 ? 'denied' : 'unavailable');
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  };

  return (
    <div className="field">
      <span id="location-label">{label}</span>
      <div className="flex flex-wrap gap-2">
        <select
          aria-labelledby="location-label"
          className="input min-w-0 flex-1 basis-40"
          value={value?.key || ''}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="" disabled>Choose a city</option>
          {CITIES.map((city) => <option key={city.key} value={city.key}>{city.label}</option>)}
          {value?.key === 'me' && <option value="me">My location</option>}
        </select>
        <button type="button" className="chip" onClick={locate} disabled={locating}>
          <MapPin className="h-4 w-4" /> {locating ? 'Locating…' : 'Use my location'}
        </button>
      </div>
      {problem && <small className="hint mt-1 block text-coral-deep">{MESSAGES[problem]}</small>}
    </div>
  );
}
