import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import UtilityStrip from './UtilityStrip';
import SiteHeader from './SiteHeader';
import SiteFooter from './SiteFooter';

// Every page uses this shell, so the header, footer and page title always match.
//   crumbs: [{ label, to }]   actions: buttons shown beside the title
//   narrow: a reading-width column     bare: no title block (the home page)
export default function PageShell({ title, subtitle, crumbs = [], actions, narrow, bare, children }) {
  useEffect(() => {
    document.title = title ? `${title} — LifeLink` : 'LifeLink — Find blood, donate blood';
  }, [title]);

  return (
    <div className="site">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <UtilityStrip />
      <SiteHeader />
      {!bare && (
        <section className="page-hero">
          <div className="page-hero-inner">
            <div>
              <nav className="crumb" aria-label="Breadcrumb">
                <Link to="/">Home</Link>
                {crumbs.map((crumb) => (
                  <span key={crumb.label} className="inline-flex items-center gap-2">
                    <ChevronRight className="h-3 w-3" />
                    {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : <span>{crumb.label}</span>}
                  </span>
                ))}
                {title && (
                  <span className="inline-flex items-center gap-2"><ChevronRight className="h-3 w-3" />{title}</span>
                )}
              </nav>
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
        </section>
      )}
      <main id="main-content" className={bare ? 'flex-1' : `page-body ${narrow ? 'narrow' : ''}`}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
