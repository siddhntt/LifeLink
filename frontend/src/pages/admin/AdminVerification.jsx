import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import PageShell from '../../layouts/PageShell';
import { adminAPI } from '../../services/endpoints';
import { errorMessage, useApi } from '../../hooks/useApi';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { LoadError } from '../../components/LoadingSpinner';
import { Alert } from '../../components/ui';

function Row({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-4 border-b border-line py-1.5 text-sm last:border-0">
      <span className="text-faint">{label}</span>
      <span className="text-right font-semibold">{value}</span>
    </div>
  );
}

const SECTIONS = [
  {
    title: 'Hospitals', key: 'hospitals', type: 'hospital',
    fields: [['Hospital name', 'name'], ['Licence number', 'licenseNumber'], ['City', 'city'], ['State', 'state'], ['Full address', 'address'], ['Contact phone', 'contactPhone'], ['Contact email', 'contactEmail'], ['Emergency phone', 'emergencyPhone'], ['Representative', 'representativeName']],
  },
  {
    title: 'Blood banks', key: 'bloodBanks', type: 'bloodBank',
    fields: [['Blood bank name', 'name'], ['Registration / licence', 'registrationNumber'], ['City', 'city'], ['State', 'state'], ['Full address', 'address'], ['Contact phone', 'contactPhone'], ['Contact email', 'contactEmail']],
  },
  {
    title: 'NGOs', key: 'ngos', type: 'ngo',
    fields: [['NGO name', 'name'], ['Registration no.', 'registrationNumber'], ['City', 'city'], ['State', 'state'], ['Address', 'address'], ['Representative', 'representativeName'], ['Contact phone', 'contactPhone'], ['Contact email', 'contactEmail']],
  },
  {
    title: 'Camps pending approval', key: 'camps', type: 'camp',
    fields: [['Camp name', 'name'], ['Date', 'date'], ['City', 'city'], ['Address', 'address'], ['Start time', 'startTime'], ['End time', 'endTime'], ['Capacity', 'capacity']],
  },
];

export default function AdminVerification() {
  const { data, error, loading, reload } = useApi(() => adminAPI.getVerifications(), []);
  const [expanded, setExpanded] = useState(null);
  const [message, setMessage] = useState(null);

  const act = async (run) => {
    setMessage(null);
    try {
      await run();
      reload();
    } catch (err) {
      setMessage({ tone: 'danger', text: errorMessage(err, 'We could not save that decision.') });
    }
  };

  const verify = (type, id, status) => {
    const call = { hospital: adminAPI.verifyHospital, bloodBank: adminAPI.verifyBloodBank, ngo: adminAPI.verifyNGO }[type];
    return act(() => call(id, { status }));
  };

  return (
    <PageShell
      title="Verification queue"
      subtitle="Review hospitals, blood banks, NGOs and camps before they go live."
      crumbs={[{ label: 'Admin', to: '/admin/dashboard' }]}
    >
      {message && <Alert tone={message.tone} className="mb-4">{message.text}</Alert>}
      {loading && <LoadingSpinner />}
      {error && <LoadError error={error} onRetry={reload} />}
      {data && (
        <div className="stack">
          {SECTIONS.map(({ title, key, type, fields }) => {
            const list = data[key] || [];
            return (
              <section key={key} className="card">
                <div className="card-head">
                  <h2>{title}</h2>
                  <span className="badge badge-neutral">{list.length} waiting</span>
                </div>
                {list.length ? (
                  <ul className="mt-4 flex flex-col gap-2.5">
                    {list.map((item) => {
                      const pending = item.verificationStatus === 'PENDING' || item.status === 'PENDING_APPROVAL';
                      return (
                        <li key={item.id} className="rounded-2xl border border-line p-3">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <p className="font-bold">{item.name}</p>
                              <p className="text-sm text-dim">{item.city} · {item.contactPhone || item.representativeName || ''}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge status={item.verificationStatus || item.status} />
                              <button
                                type="button"
                                onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                                aria-expanded={expanded === item.id}
                                aria-label={`Details for ${item.name}`}
                                className="btn btn-outline btn-sm !min-h-8 !px-2.5"
                              >
                                {expanded === item.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                              </button>
                              {pending && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => (type === 'camp' ? act(() => adminAPI.approveCamp(item.id)) : verify(type, item.id, 'VERIFIED'))}
                                    className="btn btn-success btn-sm"
                                  >
                                    Approve
                                  </button>
                                  {type !== 'camp' && (
                                    <button type="button" onClick={() => verify(type, item.id, 'REJECTED')} className="btn btn-danger btn-sm">Reject</button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                          {expanded === item.id && (
                            <div className="mt-3 rounded-xl bg-surface p-3">
                              {fields.map(([label, field]) => <Row key={field} label={label} value={item[field] || item.user?.[field]} />)}
                              <Row label="Registered phone" value={item.user?.phone} />
                              <Row label="Registered email" value={item.user?.email} />
                              <Row label="Registration date" value={item.user?.createdAt && new Date(item.user.createdAt).toLocaleDateString()} />
                              <Row label="GPS coordinates" value={item.latitude && `${item.latitude}, ${item.longitude}`} />
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-faint">Nothing waiting for review.</p>
                )}
              </section>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
