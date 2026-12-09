import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy } from 'lucide-react';
import PageShell from '../../layouts/PageShell';
import { useAuth } from '../../context/AuthContext';
import { campAPI } from '../../services/endpoints';
import { errorMessage, useApi } from '../../hooks/useApi';
import { cityByKey } from '../../config/places';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { EmptyState, LoadError } from '../../components/LoadingSpinner';
import LocationPicker from '../../components/LocationPicker';
import { Alert, Field } from '../../components/ui';
import { formatDate } from '../../utils/constants';

const BLANK = { name: '', date: '', startTime: '09:00', endTime: '17:00', address: '', city: '', state: '', capacity: 100, description: '' };

const STATUS_HELP = {
  PENDING_APPROVAL: 'Waiting for an administrator to approve it. It is not public yet.',
  APPROVED: 'Approved. Donors can find it and register.',
  ACTIVE: 'Approved. Donors can find it and register.',
};

function CheckInCode({ code }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the code is still shown to read out */
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="text-faint">Check-in code</span>
      <code className="rounded-lg bg-surface px-2 py-1 font-mono text-[0.72rem]">{code}</code>
      <button type="button" onClick={copy} className="inline-link !text-xs"><Copy className="h-3.5 w-3.5" /> {copied ? 'Copied' : 'Copy'}</button>
    </div>
  );
}

export default function CampManage() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useApi(() => campAPI.mine(), []);
  const [form, setForm] = useState(BLANK);
  const [place, setPlace] = useState(cityByKey('raipur'));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const isBank = user?.role === 'BLOOD_BANK';
  const organisation = data?.organisation;
  const camps = data?.camps || [];
  const registerPath = isBank ? '/blood-bank/register' : '/camps/ngo-register';

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await campAPI.create({
        ...form,
        latitude: place.latitude,
        longitude: place.longitude,
        capacity: parseInt(form.capacity, 10),
        description: form.description.trim() || undefined,
      });
      setMessage({ tone: 'success', text: 'Camp submitted. It appears in the public list once an administrator approves it.' });
      setForm(BLANK);
      reload();
    } catch (err) {
      setMessage({ tone: 'danger', text: errorMessage(err, 'We could not submit that camp. Please check the details.') });
    } finally {
      setSaving(false);
    }
  };

  const shell = (children) => (
    <PageShell
      title="My camps"
      subtitle="Submit donation camps for approval, see their status and get the code donors use to check in."
      crumbs={[{ label: isBank ? 'Blood bank' : 'Organisation', to: isBank ? '/blood-bank/dashboard' : undefined }]}
      actions={organisation && <StatusBadge status={organisation.verificationStatus} label={`${organisation.name}: ${organisation.verificationStatus.toLowerCase()}`} />}
    >
      {children}
    </PageShell>
  );

  if (loading) return shell(<LoadingSpinner />);
  if (error) return shell(<LoadError error={error} onRetry={reload} />);

  // No organisation behind this account yet
  if (!organisation) {
    return shell(
      <div className="card mx-auto max-w-xl text-center">
        <h2>{isBank ? 'Register your blood bank first' : 'Register your organisation first'}</h2>
        <p className="mt-2 text-sm text-dim">Camps belong to an organisation. Add yours, and an administrator will verify it.</p>
        <div className="form-actions mt-5 justify-center">
          <Link to={registerPath} className="btn btn-primary">{isBank ? 'Register your blood bank' : 'Register your organisation'}</Link>
          <Link to={isBank ? '/blood-banks' : '/ngos'} className="btn btn-outline">What this involves</Link>
        </div>
      </div>,
    );
  }

  return shell(
    <div className="split">
      <section className="stack">
        {organisation.verificationStatus !== 'VERIFIED' && (
          <Alert tone={organisation.verificationStatus === 'REJECTED' ? 'danger' : 'warning'} title={organisation.verificationStatus === 'REJECTED' ? 'Your organisation was not verified' : 'Waiting for verification'}>
            You can submit camps already. They go public once your organisation is verified and the camp is approved.
          </Alert>
        )}
        <h2 className="text-lg">Your camps</h2>
        {camps.length ? (
          <ul className="flex flex-col gap-2.5">
            {camps.map((c) => (
              <li key={c.id} className="card !p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link to={`/camps/${c.id}`} className="font-bold hover:underline">{c.name}</Link>
                    <p className="text-sm text-dim">{formatDate(c.date)} · {c.startTime}–{c.endTime} · {c.city}</p>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
                <p className="mt-2 text-xs text-faint">{STATUS_HELP[c.status] || ''}</p>
                <p className="mt-1 text-sm"><strong>{c.registeredCount}</strong> of {c.capacity} places taken</p>
                <div className="mt-2"><CheckInCode code={c.qrCode} /></div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No camps yet" description="Submit your first camp using the form." />
        )}
      </section>

      <form onSubmit={create} className="card form">
        <h2 className="card-title">Submit a camp</h2>
        {message && <Alert tone={message.tone}>{message.text}</Alert>}
        <Field label="Camp name" required><input className="input" value={form.name} onChange={set('name')} required /></Field>
        <Field label="Date" required><input className="input" type="date" value={form.date} onChange={set('date')} required /></Field>
        <div className="form-row">
          <Field label="From"><input className="input" type="time" value={form.startTime} onChange={set('startTime')} /></Field>
          <Field label="To"><input className="input" type="time" value={form.endTime} onChange={set('endTime')} /></Field>
        </div>
        <Field label="Address" required><input className="input" value={form.address} onChange={set('address')} required autoComplete="street-address" /></Field>
        <div className="form-row">
          <Field label="City" required><input className="input" value={form.city} onChange={set('city')} required /></Field>
          <Field label="State" required><input className="input" value={form.state} onChange={set('state')} required /></Field>
        </div>
        <div>
          <LocationPicker value={place} onChange={setPlace} label="Map position" />
          <p className="hint mt-1">Use my location if you are at the venue. Otherwise choose the nearest city; donors still see the address you typed.</p>
        </div>
        <Field label="Expected donors (capacity)"><input className="input" type="number" min="1" value={form.capacity} onChange={set('capacity')} /></Field>
        <Field label="Description"><textarea className="input" rows={2} value={form.description} onChange={set('description')} /></Field>
        <p className="hint">A camp cannot be edited after you submit it, so check the details first.</p>
        <div className="form-actions">
          <button type="submit" disabled={saving} className="btn btn-primary">{saving ? 'Submitting…' : 'Submit camp'}</button>
        </div>
      </form>
    </div>,
  );
}
