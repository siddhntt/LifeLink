import { Droplet, Phone } from 'lucide-react';
import { formatDateTime } from '../utils/constants';

// One blood bank in a stock search. The numbers are what the bank last entered, so the card says so.
export default function BankResult({ bank }) {
  return (
    <div className="row-card">
      <span className="avatar" aria-hidden="true"><Droplet className="h-5 w-5" /></span>
      <div className="grow">
        <strong>{bank.name}</strong>
        <small>
          {[bank.city, bank.distanceKm != null && `${bank.distanceKm.toFixed(1)} km away`].filter(Boolean).join(' · ')}
        </small>
        <small>
          {bank.inventoryUpdatedAt ? `Stock updated ${formatDateTime(bank.inventoryUpdatedAt)}` : 'Stock update time unknown'}
        </small>
      </div>
      <span className="badge badge-success">{bank.availableUnits ?? 0} {bank.availableUnits === 1 ? 'unit' : 'units'}</span>
      {bank.contactPhone && (
        <a href={`tel:${bank.contactPhone}`} className="btn btn-primary btn-sm" aria-label={`Call ${bank.name}`}>
          <Phone className="h-3.5 w-3.5" /> Call
        </a>
      )}
    </div>
  );
}
