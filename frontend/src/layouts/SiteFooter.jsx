import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { footerColumns } from '../config/navigation';
import Brand from './Brand';

export default function SiteFooter() {
  const { user } = useAuth();

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <div className="[&_.brand]:text-white">
            <Brand />
          </div>
          <p className="mt-4 max-w-72 text-sm text-white/65">
            Find blood banks and donation camps, and let hospitals reach eligible donors nearby when every minute counts.
          </p>
          <p className="mt-6 text-xs text-white/45">© {new Date().getFullYear()} LifeLink · A student project</p>
        </div>
        <div className="footer-links">
          {footerColumns(user).map((column) => (
            <div key={column.title}>
              <div className="footer-heading">{column.title}</div>
              <ul>
                {column.links.map((link) => (
                  <li key={link.to}><Link to={link.to}>{link.label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <p className="legal">
        LifeLink is an independent student project. It is not an official government service and is not affiliated with
        the Government of India or any blood donation programme. Eligibility checks are informational only; a doctor at
        the blood bank makes the final decision. In a medical emergency call 112 or go to the nearest hospital.
      </p>
    </footer>
  );
}
