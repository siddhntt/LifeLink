import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageShell from '../../layouts/PageShell';
import { bloodBankAPI } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import { Alert, Field } from '../../components/ui';
import OrgRegisterAside from '../../components/OrgRegisterAside';
import { BLOOD_BANK_PAGE } from '../../content/organisations';
import GeoStatus from '../../components/GeoStatus';
import { GEO } from '../../utils/geo';

const FIELDS = [
  { name: 'name', label: 'Blood bank name', required: true },
  { name: 'registrationNumber', label: 'Registration number' },
  { name: 'address', label: 'Address', required: true, autoComplete: 'street-address' },
  { name: 'city', label: 'City', required: true },
  { name: 'state', label: 'State', required: true },
  { name: 'contactPhone', label: 'Contact phone', required: true, type: 'tel', autoComplete: 'tel' },
  { name: 'contactEmail', label: 'Contact email', type: 'email' },
];

export default function BloodBankRegister() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: '', registrationNumber: '', address: '', city: '', state: '',
    contactPhone: '', contactEmail: '', latitude: null, longitude: null,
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

  useEffect(() => {
    if (geoRequested.current) return;
    geoRequested.current = true;
    askForLocation();
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.latitude || !form.longitude) {
      setError('Your location is needed so people can find you. Please allow location access.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const payload = Object.fromEntries(
        Object.entries(form).filter(([, v]) => v !== '' && v !== null && v !== undefined),
      );
      await bloodBankAPI.register(payload);
      await refreshUser();
      navigate('/blood-bank/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell
      title="Register your blood bank"
      subtitle="An administrator verifies your blood bank before its stock appears in public search."
      crumbs={[{ label: 'Blood bank' }]}
    >
      <div className="split">
        <form onSubmit={handleSubmit} className="card form">
          {error && <Alert tone="danger">{error}</Alert>}
          {FIELDS.map(({ name, label, required, type = 'text', autoComplete }) => (
            <Field key={name} label={label} required={required}>
              <input className="input" type={type} name={name} value={form[name]} onChange={handleChange} required={required} autoComplete={autoComplete} />
            </Field>
          ))}
          <div>
            <span className="field-label">Location <b className="req">*</b> <span className="font-normal text-faint">(used to rank you by distance in search)</span></span>
            <GeoStatus
              status={geoStatus}
              latitude={form.latitude}
              longitude={form.longitude}
              onRetry={askForLocation}
              deniedText="Location permission was denied. It is required so people can find you."
            />
          </div>
          <div className="form-actions">
            <button type="submit" disabled={loading || !form.latitude} className="btn btn-primary">{loading ? 'Registering…' : 'Register blood bank'}</button>
          </div>
        </form>
        <OrgRegisterAside content={BLOOD_BANK_PAGE} infoTo="/blood-banks" />
      </div>
    </PageShell>
  );
}
