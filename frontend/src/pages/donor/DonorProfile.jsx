import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageShell from '../../layouts/PageShell';
import { donorAPI } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import { Alert, ChipChoice, Field, GroupChips } from '../../components/ui';
import GeoStatus from '../../components/GeoStatus';
import { GEO } from '../../utils/geo';
import LoadingSpinner from '../../components/LoadingSpinner';

const GENDERS = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
];

export default function DonorProfile() {
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [geoStatus, setGeoStatus] = useState(GEO.IDLE);
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const geoRequested = useRef(false);

  // Load the existing profile
  useEffect(() => {
    donorAPI.getProfile().then(({ data }) => {
      const p = data.data;
      setForm({
        fullName: p.user?.fullName || user?.fullName || '',
        dateOfBirth: p.dateOfBirth ? p.dateOfBirth.split('T')[0] : '',
        gender: p.gender || '',
        bloodGroup: p.bloodGroup || '',
        address: p.address || '',
        city: p.city || '',
        state: p.state || '',
        weight: p.weight || '',
        lastDonationDate: p.lastDonationDate ? p.lastDonationDate.split('T')[0] : '',
        latitude: p.latitude || null,
        longitude: p.longitude || null,
      });
      if (p.latitude && p.longitude) setGeoStatus(GEO.CAPTURED);
    }).catch(() => {
      // A brand-new account may have no profile row yet: start with an empty form.
    }).finally(() => setLoading(false));
  }, []);

  const askForLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus(GEO.UNAVAILABLE);
      return;
    }
    setGeoStatus(GEO.REQUESTING);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({ ...prev, latitude: pos.coords.latitude, longitude: pos.coords.longitude }));
        setGeoStatus(GEO.CAPTURED);
      },
      (err) => setGeoStatus(err.code === 1 ? GEO.DENIED : GEO.UNAVAILABLE),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  // Ask for a location as soon as the profile has loaded
  useEffect(() => {
    if (loading || geoRequested.current) return;
    geoRequested.current = true;
    askForLocation();
  }, [loading]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      // Strip empty strings — Zod rejects empty string for numeric/date fields
      const payload = Object.fromEntries(
        Object.entries(form).filter(([, v]) => v !== '' && v !== null && v !== undefined),
      );
      if (payload.weight) payload.weight = parseFloat(payload.weight);
      await donorAPI.updateProfile(payload);
      await refreshUser();
      navigate('/donor/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed. Please check your details.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <PageShell title="Your donor profile" crumbs={[{ label: 'Donor', to: '/donor/dashboard' }]}><LoadingSpinner /></PageShell>;
  }

  return (
    <PageShell
      title="Your donor profile"
      subtitle="Complete your profile so we can match you to emergencies. Eligibility is worked out for you."
      crumbs={[{ label: 'Donor', to: '/donor/dashboard' }]}
    >
      <div className="split">
        <form className="card form" onSubmit={handleSubmit}>
          {error && <Alert tone="danger">{error}</Alert>}

          <Field label="Full name">
            <input className="input" name="fullName" value={form.fullName || ''} onChange={handleChange} autoComplete="name" />
          </Field>

          <div>
            <span className="field-label">Blood group</span>
            <GroupChips value={form.bloodGroup} onChange={(g) => setForm({ ...form, bloodGroup: g })} />
          </div>

          <div className="form-row">
            <Field label="Date of birth"><input className="input" type="date" name="dateOfBirth" value={form.dateOfBirth || ''} onChange={handleChange} /></Field>
            <Field label="Weight (kg)"><input className="input" type="number" name="weight" min="30" max="300" step="0.1" value={form.weight || ''} onChange={handleChange} /></Field>
          </div>

          <div>
            <span className="field-label">Gender</span>
            <ChipChoice label="Gender" options={GENDERS} value={form.gender} onChange={(g) => setForm({ ...form, gender: g })} />
            <p className="hint mt-1.5">Used for the gap between donations: 90 days for men, 120 days for others.</p>
          </div>

          <Field label="Last donation date (if any)">
            <input className="input" type="date" name="lastDonationDate" value={form.lastDonationDate || ''} onChange={handleChange} max={new Date().toISOString().slice(0, 10)} />
          </Field>

          <Field label="Address"><input className="input" name="address" value={form.address || ''} onChange={handleChange} autoComplete="street-address" /></Field>
          <div className="form-row">
            <Field label="City"><input className="input" name="city" value={form.city || ''} onChange={handleChange} autoComplete="address-level2" /></Field>
            <Field label="State"><input className="input" name="state" value={form.state || ''} onChange={handleChange} autoComplete="address-level1" /></Field>
          </div>

          <div>
            <span className="field-label">Your location <span className="font-normal text-faint">(used to find emergencies near you)</span></span>
            <GeoStatus
              status={geoStatus}
              latitude={form.latitude}
              longitude={form.longitude}
              onRetry={askForLocation}
              deniedText="Location permission was denied, so emergency matching may be less accurate."
              unavailableText="Location is not available on this device."
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
          </div>
        </form>

        <aside className="stack">
          <div className="card">
            <h2 className="card-title">Why we ask</h2>
            <ul className="checklist">
              <li>Blood group, so you are only alerted when it can help.</li>
              <li>Date of birth, weight and last donation, to check you are eligible.</li>
              <li>Your location, to find emergencies close to you.</li>
            </ul>
            <p className="mt-4 text-sm text-dim">A hospital sees your phone number only after you accept its request.</p>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
