import { useEffect, useState } from 'react';
import PageShell from '../../layouts/PageShell';
import { hospitalAPI } from '../../services/endpoints';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { LoadError } from '../../components/LoadingSpinner';
import { Alert, Field } from '../../components/ui';

const FIELDS = [
  ['name', 'Hospital name'],
  ['address', 'Address'],
  ['city', 'City'],
  ['state', 'State'],
  ['contactPhone', 'Contact phone'],
  ['contactEmail', 'Contact email'],
  ['representativeName', 'Authorised representative'],
];

export default function HospitalProfile() {
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    hospitalAPI.getProfile()
      .then(({ data }) => setForm(data.data))
      .catch(setLoadError)
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await hospitalAPI.updateProfile(form);
      setMessage({ tone: 'success', text: 'Profile updated.' });
    } catch (err) {
      setMessage({ tone: 'danger', text: err.response?.data?.message || 'Update failed. Please check your details.' });
    } finally {
      setSaving(false);
    }
  };

  const shell = (children) => (
    <PageShell
      title="Hospital profile"
      subtitle="The details donors and administrators see."
      crumbs={[{ label: 'Hospital', to: '/hospital/dashboard' }]}
      narrow
      actions={form.verificationStatus && <StatusBadge status={form.verificationStatus} />}
    >
      {children}
    </PageShell>
  );

  if (loading) return shell(<LoadingSpinner />);
  if (loadError) {
    return shell(
      <LoadError
        error={loadError}
        setup={{ title: 'Register your hospital', text: 'You do not have a hospital profile yet.', to: '/hospital/register', label: 'Register your hospital' }}
      />,
    );
  }

  return shell(
    <form onSubmit={handleSubmit} className="card form">
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      {FIELDS.map(([name, label]) => (
        <Field key={name} label={label}>
          <input className="input" name={name} value={form[name] || ''} onChange={handleChange} />
        </Field>
      ))}
      <div className="form-actions">
        <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : 'Save profile'}</button>
      </div>
    </form>,
  );
}
