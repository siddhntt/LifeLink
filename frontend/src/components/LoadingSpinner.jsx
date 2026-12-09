import { AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../hooks/useApi';

export default function LoadingSpinner({ message = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center py-14" role="status">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-coral-deep border-t-transparent" />
      <p className="mt-3 text-sm text-faint">{message}</p>
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// Shown when a page could not load. A 404 on a profile means the person has not finished registering.
export function LoadError({ error, onRetry, setup }) {
  const missingProfile = error?.response?.status === 404 && setup;
  return (
    <div className="card text-center">
      <AlertTriangle className="mx-auto h-8 w-8 text-coral-deep" />
      <h2 className="mt-3">{missingProfile ? setup.title : 'We could not load this page'}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-dim">
        {missingProfile ? setup.text : errorMessage(error, 'Check your connection and try again.')}
      </p>
      <div className="form-actions mt-5 justify-center">
        {missingProfile ? (
          <Link to={setup.to} className="btn btn-primary">{setup.label}</Link>
        ) : (
          onRetry && <button type="button" onClick={onRetry} className="btn btn-outline">Try again</button>
        )}
      </div>
    </div>
  );
}
