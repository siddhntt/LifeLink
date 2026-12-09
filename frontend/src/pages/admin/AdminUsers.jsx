import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import PageShell from '../../layouts/PageShell';
import { adminAPI } from '../../services/endpoints';
import { errorMessage } from '../../hooks/useApi';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Alert } from '../../components/ui';
import { BLOOD_GROUP_LABELS, formatDateTime } from '../../utils/constants';

const TABS = [
  { key: 'DONOR', label: 'Donors' },
  { key: 'HOSPITAL', label: 'Hospitals' },
  { key: 'BLOOD_BANK', label: 'Blood banks' },
  { key: 'CAMP_ORGANIZER', label: 'NGOs / organisers' },
  { key: 'ADMIN', label: 'Admins' },
];

function Row({ label, value }) {
  if (value == null || value === '') return null;
  return (
    <div className="flex justify-between gap-4 border-b border-line py-1.5 text-sm last:border-0">
      <span className="text-faint">{label}</span>
      <span className="text-right font-semibold">{String(value)}</span>
    </div>
  );
}

const loginRow = (u) => <Row label="Last login" value={u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never'} />;
const missing = (text) => <p className="mt-3 text-sm text-faint">{text}</p>;

// What an administrator sees when a row is opened, by account type.
function Details({ tab, u }) {
  if (tab === 'DONOR') {
    const d = u.donorProfile;
    if (!d) return missing('Profile not completed');
    return (
      <>
        <Row label="Blood group" value={BLOOD_GROUP_LABELS[d.bloodGroup] || d.bloodGroup} />
        <Row label="Gender" value={d.gender} />
        <Row label="Date of birth" value={d.dateOfBirth ? new Date(d.dateOfBirth).toLocaleDateString() : null} />
        <Row label="Weight" value={d.weight ? `${d.weight} kg` : null} />
        <Row label="Total donations" value={d.totalDonations} />
        <Row label="Last donation" value={d.lastDonationDate ? new Date(d.lastDonationDate).toLocaleDateString() : 'Never'} />
        <Row label="Eligibility" value={d.eligibilityStatus} />
        <Row label="Availability" value={d.availability} />
        <Row label="Email" value={u.email} />
        <Row label="Phone" value={u.phone} />
        {loginRow(u)}
      </>
    );
  }
  const org = { HOSPITAL: u.hospital, BLOOD_BANK: u.bloodBank, CAMP_ORGANIZER: u.ngo }[tab];
  if (tab === 'ADMIN') {
    return (
      <>
        <Row label="Email" value={u.email} />
        <Row label="Phone" value={u.phone} />
        <Row label="Profile complete" value={u.profileComplete ? 'Yes' : 'No'} />
        {loginRow(u)}
      </>
    );
  }
  if (!org) return missing('Organisation profile not registered');
  return (
    <>
      <Row label="Name" value={org.name} />
      <Row label="Registration / licence" value={org.licenseNumber || org.registrationNumber} />
      <Row label="Representative" value={org.representativeName} />
      <Row label="City" value={org.city} />
      <Row label="Address" value={org.address} />
      <Row label="Contact phone" value={org.contactPhone} />
      <Row label="Contact email" value={org.contactEmail} />
      <Row label="Verification" value={org.verificationStatus} />
      <Row label="Account email" value={u.email} />
      {loginRow(u)}
    </>
  );
}

function subtitle(tab, u) {
  if (tab === 'DONOR') return u.donorProfile ? `${BLOOD_GROUP_LABELS[u.donorProfile.bloodGroup] || '—'} · ${u.donorProfile.totalDonations || 0} donations` : 'Profile incomplete';
  if (tab === 'HOSPITAL') return u.hospital ? `${u.hospital.name} · ${u.hospital.city}` : 'Not registered';
  if (tab === 'BLOOD_BANK') return u.bloodBank ? `${u.bloodBank.name} · ${u.bloodBank.city}` : 'Not registered';
  if (tab === 'CAMP_ORGANIZER') return u.ngo ? `${u.ngo.name} · ${u.ngo.city}` : 'Not registered';
  return u.email || u.phone || '';
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState('DONOR');
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [message, setMessage] = useState(null);

  const load = (role) => {
    setLoading(true);
    adminAPI.getUsers({ role })
      .then(({ data }) => setUsers(data.data.users))
      .catch((err) => setMessage({ tone: 'danger', text: errorMessage(err, 'We could not load users.') }))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(activeTab); }, [activeTab]);

  const updateStatus = async (id, accountStatus) => {
    setMessage(null);
    try {
      await adminAPI.updateUser(id, { accountStatus });
      load(activeTab);
    } catch (err) {
      setMessage({ tone: 'danger', text: errorMessage(err, 'We could not update that account.') });
    }
  };

  const label = TABS.find((t) => t.key === activeTab)?.label.toLowerCase();

  return (
    <PageShell
      title="User management"
      subtitle="See who has joined, and suspend or restore accounts."
      crumbs={[{ label: 'Admin', to: '/admin/dashboard' }]}
    >
      <div className="chip-row mb-5" role="tablist" aria-label="Account type">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`chip ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => { setActiveTab(tab.key); setExpanded(null); setMessage(null); }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {message && <Alert tone={message.tone} className="mb-4">{message.text}</Alert>}

      {loading ? <LoadingSpinner /> : users.length === 0 ? (
        <div className="empty"><p>No {label} found.</p></div>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {users.map((u) => (
            <li key={u.id} className="card !p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{u.fullName || u.phone || u.email || '—'}</p>
                  <p className="truncate text-sm text-dim">{subtitle(activeTab, u)} · Joined {formatDateTime(u.createdAt)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={u.accountStatus} />
                  <button
                    type="button"
                    onClick={() => setExpanded(expanded === u.id ? null : u.id)}
                    aria-expanded={expanded === u.id}
                    aria-label={`Details for ${u.fullName || 'account'}`}
                    className="btn btn-outline btn-sm !min-h-8 !px-2.5"
                  >
                    {expanded === u.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                  {u.role !== 'ADMIN' && (
                    u.accountStatus === 'ACTIVE'
                      ? <button type="button" onClick={() => updateStatus(u.id, 'SUSPENDED')} className="btn btn-danger btn-sm">Suspend</button>
                      : <button type="button" onClick={() => updateStatus(u.id, 'ACTIVE')} className="btn btn-success btn-sm">Activate</button>
                  )}
                </div>
              </div>
              {expanded === u.id && (
                <div className="mt-3 rounded-xl bg-surface p-3"><Details tab={activeTab} u={u} /></div>
              )}
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
