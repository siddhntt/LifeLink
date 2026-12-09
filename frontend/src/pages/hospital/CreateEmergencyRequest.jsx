import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import PageShell from '../../layouts/PageShell';
import { emergencyAPI, hospitalAPI } from '../../services/endpoints';
import { useApi } from '../../hooks/useApi';
import { Alert, Field, GroupChips } from '../../components/ui';
import LoadingSpinner, { LoadError } from '../../components/LoadingSpinner';
import { BLOOD_GROUPS } from '../../utils/constants';

const CRUMBS = [{ label: 'Hospital', to: '/hospital/dashboard' }, { label: 'Emergencies', to: '/hospital/requests' }];

export default function CreateEmergencyRequest() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { data: hospital, error: profileError, loading: profileLoading, reload } = useApi(() => hospitalAPI.getProfile(), []);

  const [form, setForm] = useState({
    bloodGroup: BLOOD_GROUPS.includes(params.get('group')) ? params.get('group') : 'O_POS',
    requiredUnits: 1,
    urgency: 'EMERGENCY',
    requiredBy: '',
    patientRef: '',
    instructions: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      // HTML inputs return strings, so fix the types the server expects.
      const payload = {
        bloodGroup: form.bloodGroup,
        requiredUnits: parseInt(form.requiredUnits, 10),
        urgency: form.urgency,
        // datetime-local gives "2026-09-08T18:00"; the server needs a full ISO time with timezone.
        requiredBy: form.requiredBy ? new Date(form.requiredBy).toISOString() : undefined,
      };
      if (form.patientRef.trim()) payload.patientRef = form.patientRef.trim();
      if (form.instructions.trim()) payload.instructions = form.instructions.trim();

      const { data } = await emergencyAPI.create(payload);
      navigate(`/hospital/requests/${data.data.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create the request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const minDate = new Date(Date.now() + 3600000).toISOString().slice(0, 16);
  const shell = (children) => (
    <PageShell
      title="New emergency request"
      subtitle="LifeLink searches for eligible, available donors nearby and alerts them straight away."
      crumbs={CRUMBS}
      narrow
    >
      {children}
    </PageShell>
  );

  if (profileLoading) return shell(<LoadingSpinner />);
  if (profileError) {
    return shell(
      <LoadError
        error={profileError}
        onRetry={reload}
        setup={{ title: 'Register your hospital first', text: 'Only verified hospitals can raise emergency requests.', to: '/hospital/register', label: 'Register your hospital' }}
      />,
    );
  }
  if (hospital.verificationStatus !== 'VERIFIED') {
    return shell(
      <Alert tone="warning" title="Your hospital is not verified yet">
        Only verified hospitals can raise emergency requests, so donors are not alerted by unchecked requests. An administrator will verify your hospital after reviewing your details.
        <div className="mt-2"><Link to="/hospital/profile" className="inline-link">Review your details →</Link></div>
      </Alert>,
    );
  }

  return shell(
    <form onSubmit={handleSubmit} className="card form">
      {error && <Alert tone="danger">{error}</Alert>}
      <div>
        <span className="field-label">Blood group needed</span>
        <GroupChips value={form.bloodGroup} onChange={(g) => setForm({ ...form, bloodGroup: g })} />
      </div>
      <div className="form-row">
        <Field label="Units needed" required>
          <input className="input" type="number" name="requiredUnits" min="1" max="20" value={form.requiredUnits} onChange={handleChange} required />
        </Field>
        <Field label="Needed by" required hint="At least an hour from now.">
          <input className="input" type="datetime-local" name="requiredBy" value={form.requiredBy} onChange={handleChange} min={minDate} required />
        </Field>
      </div>
      <Field label="Patient reference (internal)" hint="For your own records. Donors never see it.">
        <input className="input" name="patientRef" value={form.patientRef} onChange={handleChange} placeholder="Optional" />
      </Field>
      <Field label="Instructions for donors">
        <textarea className="input" name="instructions" value={form.instructions} onChange={handleChange} rows={3} placeholder="Where to go, who to ask for" />
      </Field>
      <div className="form-actions">
        <button type="submit" disabled={loading} className="btn btn-primary">{loading ? 'Starting the search…' : 'Launch emergency search'}</button>
        <Link to="/hospital/requests" className="btn btn-outline">Cancel</Link>
      </div>
    </form>,
  );
}
