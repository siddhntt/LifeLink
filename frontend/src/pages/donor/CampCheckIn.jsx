import { useState } from 'react';
import { Link } from 'react-router-dom';
import { QrCode } from 'lucide-react';
import PageShell from '../../layouts/PageShell';
import { campAPI } from '../../services/endpoints';
import { errorMessage } from '../../hooks/useApi';
import { Alert, Field } from '../../components/ui';

export default function CampCheckIn() {
  const [qrCode, setQrCode] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const checkIn = async (e) => {
    e.preventDefault();
    setResult(null);
    setBusy(true);
    try {
      await campAPI.checkIn(qrCode.trim());
      setResult({ tone: 'success', text: 'You are checked in. Thank you for coming.' });
      setQrCode('');
    } catch (err) {
      setResult({ tone: 'danger', text: errorMessage(err, 'Check-in failed. Please try again.') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageShell
      title="Camp check-in"
      subtitle="Arrived at a camp you registered for? Enter the camp code shown there."
      crumbs={[{ label: 'Donor', to: '/donor/dashboard' }, { label: 'Camps', to: '/camps' }]}
      narrow
    >
      <form onSubmit={checkIn} className="card form">
        <span className="avatar lg mx-auto" aria-hidden="true"><QrCode className="h-7 w-7" /></span>
        {result && <Alert tone={result.tone}>{result.text}</Alert>}
        <Field label="Camp code" required hint="You must have registered for the camp first.">
          <input className="input" value={qrCode} onChange={(e) => setQrCode(e.target.value)} placeholder="Code from the camp desk" required autoComplete="off" />
        </Field>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={busy || !qrCode.trim()}>{busy ? 'Checking in…' : 'Check in'}</button>
          <Link to="/camps" className="btn btn-outline">Find a camp</Link>
        </div>
      </form>
    </PageShell>
  );
}
