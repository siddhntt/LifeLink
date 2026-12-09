const TONES = {
  success: ['ELIGIBLE', 'AVAILABLE', 'FULFILLED', 'VERIFIED', 'ACCEPTED', 'APPROVED', 'CONFIRMED', 'COMPLETED', 'ACTIVE', 'ARRIVED', 'DONATION_COMPLETED', 'CHECKED_IN'],
  warning: ['TEMPORARILY_UNAVAILABLE', 'SEARCHING', 'PARTIALLY_FULFILLED', 'PENDING', 'PENDING_APPROVAL', 'URGENT', 'DEFERRED', 'NEEDS_MEDICAL_REVIEW'],
  danger: ['EXPIRED', 'REJECTED', 'NO_SHOW', 'SUSPENDED', 'EMERGENCY'],
  info: ['CREATED', 'NOTIFIED', 'VIEWED', 'SCHEDULED', 'REGISTERED', 'NORMAL'],
};

const toneOf = (status) => Object.keys(TONES).find((tone) => TONES[tone].includes(status)) || 'neutral';

export default function StatusBadge({ status, label }) {
  const raw = label || status?.replace(/_/g, ' ').toLowerCase() || 'unknown';
  const text = raw.charAt(0).toUpperCase() + raw.slice(1);
  return <span className={`badge badge-${toneOf(status)}`}>{text}</span>;
}
