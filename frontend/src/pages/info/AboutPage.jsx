import { Link } from 'react-router-dom';
import { Building2, Heart, MapPin, Shield } from 'lucide-react';
import PageShell from '../../layouts/PageShell';
import { useAuth } from '../../context/AuthContext';
import { registerPath } from '../../config/navigation';

const AUDIENCES = [
  { icon: Heart, role: 'DONOR', title: 'Donors', text: 'Register once and choose when you are available. You are alerted only when a hospital near you needs a compatible group.' },
  { icon: Building2, role: 'HOSPITAL', title: 'Hospitals', text: 'Raise an emergency request, see nearby stock at once and follow donors on their way. Verified hospitals only.' },
  { icon: Shield, role: 'BLOOD_BANK', title: 'Blood banks', text: 'Keep your stock current, manage appointment slots and record donations so the history stays accurate.' },
  { icon: MapPin, role: 'CAMP_ORGANIZER', title: 'Camp organisers', text: 'List a donation camp for approval, take registrations and check donors in with a camp code.' },
];

const STEPS = [
  ['A hospital raises the request', 'A verified hospital enters the blood group, the units and when they are needed.'],
  ['Nearby stock is shown', 'The hospital sees blood banks within reach that list the group, with a phone number to confirm.'],
  ['Donors are filtered', 'Only donors who are available and eligible are considered: compatible group, old enough, heavy enough and past the gap since their last donation.'],
  ['The best matches are ranked', 'Donors are ranked by distance, eligibility, availability and how reliably they responded before.'],
  ['Alerts go out, and the search widens', 'Donors within 5 km are alerted. If too few accept after a few minutes the search widens to 10, 20 and then 50 km.'],
  ['The hospital follows along', 'Accepted donors can share their live location with the hospital. The search pauses once enough donors have accepted, restarts if one cannot donate, and ends when the blood is donated.'],
];

export default function AboutPage() {
  const { user } = useAuth();

  return (
    <PageShell
      title="How LifeLink works"
      subtitle="A coordination layer between hospitals, blood banks and the donors nearby."
      crumbs={[{ label: 'Learn' }]}
    >
      <div className="prose-block">
        <p>
          When someone needs blood, the question is rarely "where is a blood bank?". It is "can someone get me this blood group, near this hospital, in the next hour?". LifeLink helps answer that. It shows which blood banks list a group, and it lets a verified hospital reach eligible donors close by.
        </p>
        <p>
          LifeLink does not hold or sell blood, and it does not replace a hospital&apos;s own blood bank or any official service. It connects the people who already do that work.
        </p>
      </div>

      <div className="grid-4 mt-8">
        {AUDIENCES.map(({ icon: Icon, role, title, text }) => (
          <div key={title} className="card flex flex-col">
            <span className="avatar"><Icon className="h-5 w-5" aria-hidden="true" /></span>
            <h2 className="mt-4 text-lg">For {title.toLowerCase()}</h2>
            <p className="mt-2 flex-1 text-sm text-dim">{text}</p>
            {!user && <Link to={registerPath(role)} className="inline-link mt-4">Register →</Link>}
          </div>
        ))}
      </div>

      <section className="mt-10">
        <h2 className="section-title">What happens in an emergency</h2>
        <div className="card mt-5">
          {STEPS.map(([title, text], i) => (
            <div key={title} className="timeline-step">
              <span className="timeline-num">0{i + 1}</span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="section-title">What LifeLink is not</h2>
        <div className="grid-3 mt-5">
          <div className="card"><h3 className="text-base">Not a blood bank</h3><p className="mt-2 text-sm text-dim">LifeLink never stores, tests or sells blood. Donations happen at blood banks, camps and hospitals.</p></div>
          <div className="card"><h3 className="text-base">Not a government service</h3><p className="mt-2 text-sm text-dim">It is an independent student project, not affiliated with the Government of India or any official programme.</p></div>
          <div className="card"><h3 className="text-base">Not medical advice</h3><p className="mt-2 text-sm text-dim">Eligibility checks are informational. A doctor at the blood bank always makes the final decision.</p></div>
        </div>
      </section>

      <div className="callout mt-10">
        <div>
          <h3 className="text-lg">Questions?</h3>
          <p className="mt-1 text-sm text-dim">The FAQs cover donating, finding blood, privacy and how hospitals are verified.</p>
        </div>
        <Link to="/faqs" className="btn btn-primary">Read the FAQs</Link>
      </div>
    </PageShell>
  );
}
