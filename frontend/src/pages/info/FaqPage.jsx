import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageShell from '../../layouts/PageShell';
import { Field } from '../../components/ui';

const GROUPS = [
  {
    title: 'Donating',
    items: [
      ['Who can donate blood?', 'Healthy adults aged 18–65 who weigh at least 45 kg and are past the gap since their last donation. A doctor at the blood bank makes the final decision on the day.'],
      ['How often can I donate?', 'LifeLink uses a gap of 90 days for men and 120 days for women and for anyone who has not stated a gender. Your dashboard shows the date you can donate again.'],
      ['What happens when I register?', 'You add your blood group, date of birth, weight and where you live. LifeLink checks your eligibility and, when a verified hospital near you needs a compatible group, sends you an alert.'],
      ['Can I switch alerts off?', 'Yes. Turn off availability on your dashboard whenever you are away or unwell, and choose which alerts you want under Alerts.'],
      ['I accepted a request. What now?', 'Go to the hospital as soon as you can. You can share your live location so the hospital can see you are on the way. Please accept only if you can go right now.'],
    ],
  },
  {
    title: 'Finding blood',
    items: [
      ['Do I need an account to check stock?', 'No. Anyone can search which blood banks list a blood group, and find donation camps, without signing up.'],
      ['Are the stock numbers live?', 'Blood banks enter their own stock, so a number can be out of date. Every result shows when the bank last updated it. Always call the bank to confirm before you travel.'],
      ['What if no blood bank has my group?', 'A hospital can raise an emergency request to alert eligible donors nearby. Only verified hospitals can do this, so ask the hospital treating the patient.'],
      ['Why can I not request donors myself?', 'Alerting strangers is serious. Limiting requests to verified hospitals protects donors from fake or duplicate requests.'],
      ['Which blood group can a patient receive?', 'The directory page has a red cell compatibility table. Whole blood is normally given in the patient’s own group, and the treating doctor decides.'],
    ],
  },
  {
    title: 'Hospitals and blood banks',
    items: [
      ['How is a hospital verified?', 'A hospital registers with its details and location, then an administrator reviews it. Until it is verified it cannot raise emergency requests.'],
      ['What does a hospital see about a donor?', 'The donor’s name and phone number, only after the donor accepts, plus their distance and live location while they are sharing it. It does not see their health details.'],
      ['How does a blood bank keep stock current?', 'Staff add inventory and mark units reserved or expired on the Inventory page. Expired units are left out of search results.'],
    ],
  },
  {
    title: 'Safety and privacy',
    items: [
      ['Is my phone number public?', 'No. It is shared with a hospital only after you accept that hospital’s request.'],
      ['Does LifeLink track my location?', 'It keeps the last location your device shared so it can find donors near a hospital. Live location is shared only after you accept a request and start sharing, only with that hospital, and it stops when you stop or the request ends.'],
      ['Is blood bought or sold here?', 'Never. Donors are not paid and blood is not sold through LifeLink.'],
      ['Is this an official government website?', 'No. LifeLink is an independent student project. For a real emergency call 112 or go to the nearest hospital.'],
    ],
  },
];

export default function FaqPage() {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const groups = GROUPS.map((g) => ({
    ...g,
    items: g.items.filter(([question, answer]) => !q || `${question} ${answer}`.toLowerCase().includes(q)),
  })).filter((g) => g.items.length);

  return (
    <PageShell
      title="Questions, answered"
      subtitle="Donating, finding blood, how hospitals are verified, and what we do with your information."
      crumbs={[{ label: 'Learn' }]}
    >
      <div className="max-w-sm">
        <Field label="Search questions">
          <input className="input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. eligibility, phone number" />
        </Field>
      </div>

      <div className="prose-block mt-2 !max-w-3xl">
        {groups.map((group) => (
          <section key={group.title} className="mt-8">
            <h2 className="eyebrow !m-0 !text-xs">{group.title}</h2>
            <div className="mt-3 flex flex-col gap-2.5">
              {group.items.map(([question, answer]) => (
                <details key={question} className="acc-item" open={Boolean(q)}>
                  <summary>{question}</summary>
                  <div>{answer}</div>
                </details>
              ))}
            </div>
          </section>
        ))}
        {groups.length === 0 && <p className="mt-8" role="status">No questions match “{query}”.</p>}
      </div>

      <div className="callout mt-10">
        <div>
          <h3 className="text-lg">Need blood right now?</h3>
          <p className="mt-1 text-sm text-dim">Skip the reading. Check which blood banks list your group.</p>
        </div>
        <Link to="/emergency" className="btn btn-primary">Need blood now</Link>
      </div>
    </PageShell>
  );
}
