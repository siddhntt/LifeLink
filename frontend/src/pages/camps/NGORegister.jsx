import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageShell from '../../layouts/PageShell';
import { campAPI } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';
import { Alert, Field } from '../../components/ui';
import OrgRegisterAside from '../../components/OrgRegisterAside';
import { NGO_PAGE } from '../../content/organisations';

const FIELDS = [
  { name: 'name', label: 'Organisation name', required: true },
  { name: 'registrationNumber', label: 'Registration number' },
  { name: 'representativeName', label: 'Representative', required: true },
  { name: 'contactPhone', label: 'Contact phone', required: true, type: 'tel', autoComplete: 'tel' },
  { name: 'contactEmail', label: 'Contact email', type: 'email' },
  { name: 'address', label: 'Address', required: true, autoComplete: 'street-address' },
  { name: 'city', label: 'City', required: true },
  { name: 'state', label: 'State', required: true },
];

export default function NGORegister() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: '', registrationNumber: '', address: '', city: '', state: '',
    contactPhone: '', contactEmail: '', representativeName: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      // Leave out optional fields that were not filled in
      const payload = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ''));
      await campAPI.registerNGO(payload);
      await refreshUser();
      navigate('/camps/manage');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell
      title="Register your organisation"
      subtitle="NGOs and camp organisers are verified by an administrator before their camps are approved."
      crumbs={[{ label: 'Camps', to: '/camps' }]}
    >
      <div className="split">
        <form onSubmit={handleSubmit} className="card form">
          {error && <Alert tone="danger">{error}</Alert>}
          {FIELDS.map(({ name, label, required, type = 'text', autoComplete }) => (
            <Field key={name} label={label} required={required}>
              <input className="input" type={type} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} required={required} autoComplete={autoComplete} />
            </Field>
          ))}
          <div className="form-actions">
            <button type="submit" disabled={loading} className="btn btn-primary">{loading ? 'Registering…' : 'Register organisation'}</button>
          </div>
        </form>
        <OrgRegisterAside content={NGO_PAGE} infoTo="/ngos" />
      </div>
    </PageShell>
  );
}
