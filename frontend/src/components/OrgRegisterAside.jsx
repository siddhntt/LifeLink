import { Link } from 'react-router-dom';

// Beside an organisation's registration form: what we ask for, and what happens afterwards.
// The wording comes from the organisation's information page, so the two always agree.
export default function OrgRegisterAside({ content, infoTo }) {
  const details = content.needs[1];

  return (
    <aside className="stack">
      <div className="card">
        <h2 className="card-title">Information we ask for</h2>
        <ul className="mt-3 flex flex-col gap-2.5">
          {details.items.map(([text, level]) => (
            <li key={text} className="flex items-start justify-between gap-3 text-sm">
              <span>{text}</span>
              <span className={`badge ${level === 'required' ? 'badge-info' : 'badge-neutral'}`}>{level === 'required' ? 'Required' : 'Optional'}</span>
            </li>
          ))}
        </ul>
        {details.note && <p className="mt-4 text-xs text-faint">{details.note}</p>}
      </div>
      <div className="card">
        <h2 className="card-title">What happens next</h2>
        <ul className="checklist">
          {content.steps.slice(2).map(([name, text]) => <li key={name}><span><strong>{name}.</strong> {text}</span></li>)}
        </ul>
        <Link to={infoTo} className="inline-link mt-3">Read the full guide →</Link>
      </div>
    </aside>
  );
}
