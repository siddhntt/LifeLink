import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageShell from '../../layouts/PageShell';
import { hospitalAPI } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import { Alert, Field } from '../../components/ui';
import GeoStatus from '../../components/GeoStatus';
import { GEO } from '../../utils/geo';

const FIELDS = [
  { name: 'name', label: 'Hospital name', required: true },
  { name: 'registrationNumber', label: 'Registration number' },
  { name: 'licenseNumber', label: 'Licence number' },
  { name: 'address', label: 'Address', required: true, autoComplete: 'street-address' },
  { name: 'city', label: 'City', required: true },
  { name: 'state', label: 'State', required: true },
  { name: 'contactPhone', label: 'Contact phone', required: true, type: 'tel', autoComplete: 'tel' },
  { name: 'contactEmail', label: 'Contact email', type: 'email' },
  { name: 'representativeName', label: 'Authorised representative', required: true },
];

export default function HospitalRegister() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: '', registrationNumber: '', licenseNumber: '', address: '', city: '', state: '',
    contactPhone: '', contactEmail: '', representativeName: '', latitude: null, longitude: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [geoStatus, setGeoStatus] = useState(GEO.IDLE);
  const geoRequested = useRef(false);

  const askForLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus(GEO.UNAVAILABLE);
      return;
    }
    setGeoStatus(GEO.REQUESTING);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({ ...f, latitude: pos.coords.latitude, longitude: pos.coords.longitude }));
        setGeoStatus(GEO.CAPTURED);
      },
      (err) => setGeoStatus(err.code === 1 ? GEO.DENIED : GEO.UNAVAILABLE),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  // Ask for the hospital's location as soon as the page opens
  useEffect(() => {
    if (geoRequested.current) return;
    geoRequested.current = true;
    askForLocation();
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.latitude || !form.longitude) {
      setError('Your hospital’s location is needed for emergency matching. Please allow location access.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      // Strip empty optional fields — Zod rejects empty strings for optional fields
      const payload = Object.fromEntries(
        Object.entries(form).filter(([, v]) => v !== '' && v !== null && v !== undefined),
      );
      await hospitalAPI.register(payload);
      await refreshUser();
      navigate('/hospital/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell
      title="Register your hospital"
      subtitle="An administrator verifies your hospital before it can raise emergency requests."
      crumbs={[{ label: 'Hospital' }]}
      narrow
    >
      <form onSubmit={handleSubmit} className="card form">
        {error && <Alert tone="danger">{error}</Alert>}
        {FIELDS.map(({ name, label, required, type = 'text', autoComplete }) => (
          <Field key={name} label={label} required={required}>
            <input className="input" type={type} name={name} value={form[name]} onChange={handleChange} required={required} autoComplete={autoComplete} />
          </Field>
        ))}
        <div>
          <span className="field-label">Hospital location <b className="req">*</b> <span className="font-normal text-faint">(used to find donors nearby)</span></span>
          <GeoStatus
            status={geoStatus}
            latitude={form.latitude}
            longitude={form.longitude}
            onRetry={askForLocation}
            deniedText="Location permission was denied. It is required for emergency matching."
          />
        </div>
        <div className="form-actions">
          <button type="submit" disabled={loading || !form.latitude} className="btn btn-primary">{loading ? 'Registering…' : 'Register hospital'}</button>
        </div>
      </form>
    </PageShell>
  );
}
