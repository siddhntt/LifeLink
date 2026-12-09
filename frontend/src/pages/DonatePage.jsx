import { Link } from 'react-router-dom';
import { Clock, Heart, User } from 'lucide-react';
import PageShell from '../layouts/PageShell';
import { useAuth } from '../context/AuthContext';
import { primaryCta } from '../config/navigation';
import EligibilityCheck from '../components/EligibilityCheck';

const BASICS = [
  { icon: User, title: 'Who can donate?', text: 'Adults aged 18–65 who weigh at least 45 kg and are in good health.' },
  { icon: Clock, title: 'What happens?', text: 'A short health check, about 10–15 minutes for the donation, then a rest and a snack.' },
  { icon: Heart, title: 'How often?', text: 'At least 90 days between donations for men and 120 days for women. The blood bank doctor confirms on the day.' },
];

const STEPS = [
  ['Register once', 'Add your blood group, weight, date of birth and where you live. It takes a couple of minutes.'],
  ['A short health check', 'At a camp or blood bank, staff check your haemoglobin, weight and general health.'],
  ['The donation', 'A trained professional collects one unit of blood. Most people feel only a brief pinch.'],
  ['Rest and recover', 'Sit for a few minutes, drink fluids and avoid heavy exercise for the rest of the day.'],
  ['Your blood helps', 'It is tested and made available to hospitals and patients who need it.'],
];

const MYTHS = [
  ['Donating blood makes you weak.', 'One unit is a small, safe amount. Most people feel normal within a day.'],
  ['I do not know my blood group, so I cannot help.', 'A blood bank tests your group at your first visit.'],
  ['Donors are contacted without their knowledge.', 'You choose when you are available, and a hospital sees your phone number only after you accept a request.'],
  ['I donated once, so I am done.', 'Blood is always needed. You can donate again after the gap, and LifeLink shows you the date.'],
];

export default function DonatePage() {
  const { user } = useAuth();
  const cta = primaryCta(user);

  return (
    <PageShell
      title="Why donate blood"
      subtitle="What to expect, who can donate, and a quick check you can run in a minute."
      crumbs={[{ label: 'Donate' }]}
    >
      <div className="band warm">
        <div>
          <div className="eyebrow !text-white">Give blood</div>
          <h2 className="section-title mt-1.5">One donation can give someone tomorrow.</h2>
          <p className="mt-3 max-w-xl text-[#5c3f46]">
            Blood cannot be made in a factory. It only comes from people who choose to give. In an emergency, the right group in the right place can make all the difference.
          </p>
          <div className="form-actions mt-5">
            <Link to={cta.to} className="btn btn-ink">{cta.label}</Link>
            <Link to="/camps" className="btn btn-outline">Find a camp</Link>
          </div>
        </div>
        <img src="/illustrations/hero-3d.svg" alt="" className="mx-auto w-56 max-w-full sm:w-72" />
      </div>

      <div className="grid-3 mt-6">
        {BASICS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card">
            <span className="avatar"><Icon className="h-5 w-5" aria-hidden="true" /></span>
            <h2 className="mt-4 text-lg">{title}</h2>
            <p className="mt-2 text-sm text-dim">{text}</p>
          </div>
        ))}
      </div>

      <section className="mt-10" id="eligibility">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
          <div>
            <div className="eyebrow">Quick check</div>
            <h2 className="section-title mt-1.5">Can you donate?</h2>
            <p className="mt-3 text-dim">
              These are the same limits LifeLink applies when it decides which donors to alert. Nothing you type here is saved.
            </p>
          </div>
          <div className="card"><EligibilityCheck /></div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="section-title">What to expect, step by step</h2>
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
        <h2 className="section-title">Common myths, clear facts</h2>
        <div className="grid-2 mt-5">
          {MYTHS.map(([myth, fact]) => (
            <div key={myth} className="card">
              <small className="eyebrow !text-faint">Myth</small>
              <p className="mt-1 font-bold">{myth}</p>
              <p className="mt-1.5 text-sm text-dim">{fact}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="callout mt-10">
        <div>
          <h3 className="text-lg">Ready to give?</h3>
          <p className="mt-1 text-sm text-dim">Join the donor circle or find a camp near you.</p>
        </div>
        <div className="form-actions">
          <Link to={cta.to} className="btn btn-primary">{cta.label}</Link>
          <Link to="/camps" className="btn btn-outline">Find a camp</Link>
        </div>
      </div>
    </PageShell>
  );
}
