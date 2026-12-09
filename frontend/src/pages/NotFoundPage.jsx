import { Link } from 'react-router-dom';
import PageShell from '../layouts/PageShell';

export default function NotFoundPage() {
  return (
    <PageShell title="Page not found" subtitle="The page you are looking for does not exist, or has moved.">
      <div className="card mx-auto max-w-xl text-center">
        <p className="font-display text-6xl font-extrabold text-coral-deep">404</p>
        <p className="mt-3 text-dim">Check the address, or start from one of these.</p>
        <div className="form-actions mt-6 justify-center">
          <Link to="/" className="btn btn-primary">Go home</Link>
          <Link to="/emergency" className="btn btn-outline">Need blood now</Link>
          <Link to="/camps" className="btn btn-outline">Donation camps</Link>
        </div>
      </div>
    </PageShell>
  );
}
