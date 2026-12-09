import { useEffect, useState } from 'react';
import PageShell from '../../layouts/PageShell';
import { bloodBankAPI } from '../../services/endpoints';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { LoadError } from '../../components/LoadingSpinner';
import { Alert, Field } from '../../components/ui';

const FIELDS = [
  ['name', 'Blood bank name'],
  ['address', 'Address'],
  ['city', 'City'],
  ['state', 'State'],
  ['contactPhone', 'Contact phone'],
  ['contactEmail', 'Contact email'],
];

export default function BloodBankProfile() {
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    bloodBankAPI.getProfile()
      .then(({ data }) => setForm(data.data))
      .catch(setLoadError)
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await bloodBankAPI.updateProfile(form);
      setMessage({ tone: 'success', text: 'Profile updated.' });
    } catch (err) {
      setMessage({ tone: 'danger', text: err.response?.data?.message || 'Update failed. Please check your details.' });
    } finally {
      setSaving(false);
    }
  };

  const shell = (children) => (
    <PageShell
      title="Blood bank profile"
      subtitle="The details people see when they find your blood bank."
      crumbs={[{ label: 'Blood bank', to: '/blood-bank/dashboard' }]}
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
        setup={{ title: 'Register your blood bank', text: 'You do not have a blood bank profile yet.', to: '/blood-bank/register', label: 'Register your blood bank' }}
      />,
    );
  }

  return shell(
    <form onSubmit={handleSubmit} className="card form">
      {message && <Alert tone={message.tone}>{message.text}</Alert>}
      {FIELDS.map(([name, label]) => (
        <Field key={name} label={label}>
          <input className="input" value={form[name] || ''} onChange={(e) => setForm({ ...form, [name]: e.target.value })} />
        </Field>
      ))}
      <div className="form-actions">
        <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Saving…' : 'Save profile'}</button>
      </div>
    </form>,
  );
}
