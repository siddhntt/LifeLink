import { Link, useNavigate } from 'react-router-dom';
import PageShell from '../../layouts/PageShell';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME, loginPath, registerPath } from '../../config/navigation';
import { ROLE_LABELS } from '../../utils/constants';
import { Alert } from '../../components/ui';

// The buttons depend on who is looking: a visitor registers or signs in, the right kind of
// account goes to its dashboard, and anyone else is told why they need a separate account.
function OrgActions({ content }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { role, registerLabel, dashboardLabel, orgName } = content;

  if (!user) {
    return (
      <div className="form-actions">
        <Link to={registerPath(role)} className="btn btn-primary">{registerLabel}</Link>
        <Link to={loginPath(role)} className="btn btn-outline">Sign in</Link>
      </div>
    );
  }
  if (user.role === role) {
    return (
      <div className="form-actions">
        <Link to={ROLE_HOME[role]} className="btn btn-primary">{dashboardLabel}</Link>
      </div>
    );
  }
  return (
    <div className="max-w-md">
      <Alert tone="info">
        You are signed in as {ROLE_LABELS[user.role] || user.role}. Each account has one role, so register {orgName} with a separate account.
      </Alert>
      <div className="form-actions mt-3">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={async () => { await logout(); navigate(registerPath(role)); }}
        >
          Log out and register
        </button>
      </div>
    </div>
  );
}

export default function OrganisationPage({ content }) {
  const { title, subtitle, eyebrow, headline, lead, art, features, needs, steps, visibility, goodToKnow } = content;

  return (
    <PageShell title={title} subtitle={subtitle} crumbs={[{ label: 'Organisations' }]}>
      <div className="band">
        <div>
          <div className="eyebrow">{eyebrow}</div>
          <h2 className="section-title mt-1.5">{headline}</h2>
          <p className="mt-3 max-w-xl text-dim">{lead}</p>
          <div className="mt-5"><OrgActions content={content} /></div>
        </div>
        <img src={`/illustrations/${art}`} alt="" className="mx-auto w-60 max-w-full sm:w-72" />
      </div>

      <section className="mt-10" aria-labelledby="org-features">
        <h2 id="org-features" className="section-title">What you can do</h2>
        <div className="grid-3 mt-5">
          {features.map(({ icon: Icon, title: name, text }) => (
            <div key={name} className="card">
              <span className="avatar"><Icon className="h-5 w-5" aria-hidden="true" /></span>
              <h3 className="mt-4 text-lg">{name}</h3>
              <p className="mt-2 text-sm text-dim">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="org-needs">
        <h2 id="org-needs" className="section-title">What we need from you</h2>
        <p className="mt-2 max-w-2xl text-dim">Have these ready before you start. You can fill them in over a few visits; nothing goes public until an administrator has reviewed it.</p>
        <div className="grid-3 mt-5">
          {needs.map(({ title: name, items, note }) => (
            <div key={name} className="card">
              <h3 className="text-lg">{name}</h3>
              <ul className="mt-3 flex flex-col gap-2.5">
                {items.map(([text, level]) => (
                  <li key={text} className="flex items-start justify-between gap-3 text-sm">
                    <span>{text}</span>
                    <span className={`badge ${level === 'required' ? 'badge-info' : 'badge-neutral'}`}>{level === 'required' ? 'Required' : 'Optional'}</span>
                  </li>
                ))}
              </ul>
              {note && <p className="mt-4 text-xs text-faint">{note}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="org-steps">
        <h2 id="org-steps" className="section-title">How it works</h2>
        <div className="card mt-5">
          {steps.map(([name, text], i) => (
            <div key={name} className="timeline-step">
              <span className="timeline-num">0{i + 1}</span>
              <div>
                <h3>{name}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="org-visibility">
        <h2 id="org-visibility" className="section-title">Who sees what</h2>
        <div className="grid-3 mt-5">
          {visibility.map(({ title: name, items }) => (
            <div key={name} className="card">
              <h3 className="text-lg">{name}</h3>
              <ul className="checklist">{items.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="org-good">
        <h2 id="org-good" className="section-title">Good to know</h2>
        <div className="mt-5 flex max-w-3xl flex-col gap-2.5">
          {goodToKnow.map(([question, answer]) => (
            <details key={question} className="acc-item">
              <summary>{question}</summary>
              <div>{answer}</div>
            </details>
          ))}
        </div>
      </section>

      <div className="callout mt-10">
        <div>
          <h3 className="text-lg">Ready to start?</h3>
          <p className="mt-1 text-sm text-dim">It takes a few minutes. An administrator then reviews what you entered.</p>
        </div>
        <OrgActions content={content} />
      </div>
    </PageShell>
  );
}
