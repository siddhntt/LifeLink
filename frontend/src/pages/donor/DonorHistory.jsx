import PageShell from '../../layouts/PageShell';
import { useApi } from '../../hooks/useApi';
import { donorAPI } from '../../services/endpoints';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner, { EmptyState, LoadError } from '../../components/LoadingSpinner';
import { BLOOD_GROUP_LABELS, formatDate } from '../../utils/constants';

export default function DonorHistory() {
  const { data: donations, error, loading, reload } = useApi(() => donorAPI.getHistory(), []);

  return (
    <PageShell
      title="Donation history"
      subtitle="Every donation a blood bank has recorded for you."
      crumbs={[{ label: 'Donor', to: '/donor/dashboard' }]}
    >
      {loading && <LoadingSpinner />}
      {error && <LoadError error={error} onRetry={reload} setup={{ title: 'Finish your donor profile', text: 'Your history appears once your profile is set up.', to: '/donor/profile', label: 'Complete your profile' }} />}
      {!loading && !error && (donations.length ? (
        <ul className="flex flex-col gap-2.5">
          {donations.map((d) => (
            <li key={d.id} className="row-card">
              <span className="avatar" aria-hidden="true">{BLOOD_GROUP_LABELS[d.bloodGroup]}</span>
              <div className="grow">
                <strong>{d.bloodBank?.name || 'Blood bank'}</strong>
                <small>{formatDate(d.donationDate)}{d.certificateRef ? ` · Ref ${d.certificateRef}` : ''}</small>
              </div>
              <StatusBadge status={d.status} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No donations recorded yet" description="Your history appears here after a blood bank records a donation for you." />
      ))}
    </PageShell>
  );
}
