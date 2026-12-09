import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, Droplet, MapPin, Radio } from 'lucide-react';
import PageShell from '../layouts/PageShell';
import { useAuth } from '../context/AuthContext';
import { campAPI } from '../services/endpoints';
import { primaryCta, registerPath } from '../config/navigation';
import { cityByKey } from '../config/places';
import { formatDate } from '../utils/constants';
import { GroupChips } from '../components/ui';
import LocationPicker from '../components/LocationPicker';
import EligibilityCheck from '../components/EligibilityCheck';
import { EmptyState } from '../components/LoadingSpinner';

const FACTS = [
  { value: '8', label: 'Blood groups supported', blob: '#ffb3ad' },
  { value: '5 → 50 km', label: 'Donor search widens in four steps', blob: '#a6e7d7' },
  { value: '90 / 120', label: 'Days between donations, men / women', blob: '#ffd2b8' },
  { value: 'Free', label: 'To search, register and donate', blob: '#d6c8ff' },
];

const STEPS = [
  { art: 'icon-location.svg', title: 'A hospital raises the need', text: 'A verified hospital gives the blood group, the units and when they are needed. Only verified hospitals can do this, so donors are not alerted by strangers.' },
  { art: 'icon-stock.svg', title: 'Nearby stock is shown', text: 'The hospital instantly sees blood banks nearby that list that group, with a phone number to confirm before anyone travels.' },
  { art: 'icon-donors.svg', title: 'Eligible donors are alerted', text: 'Donors who are eligible, available and close by get an alert. If too few accept, the search widens from 5 km to 10, 20 and 50 km.' },
];

const ORGS = [
  { role: 'HOSPITAL', title: 'Hospital', text: 'Raise emergency requests and watch donors respond.', art: 'icon-location.svg', bg: 'linear-gradient(120deg,#f1ecff,#ddd2ff)' },
  { role: 'BLOOD_BANK', title: 'Blood bank', text: 'Publish your stock, take appointments and record donations.', art: 'card-bank.svg', bg: 'linear-gradient(120deg,#fff0e4,#ffdccb)', info: '/blood-banks' },
  { role: 'CAMP_ORGANIZER', title: 'NGO or camp organiser', text: 'List a donation camp, take registrations and check donors in.', art: 'card-camp.svg', bg: 'linear-gradient(120deg,#e7f7f0,#cdeee2)', info: '/ngos' },
];

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const cta = primaryCta(user);
  const [group, setGroup] = useState('');
  const [place, setPlace] = useState(cityByKey('raipur'));
  const [problem, setProblem] = useState('');
  const [camps, setCamps] = useState(null);

  useEffect(() => {
    campAPI.list().then(({ data }) => setCamps(data.data.slice(0, 3))).catch(() => setCamps([]));
  }, []);

  const go = (path) => {
    if (!group) {
      setProblem('Pick a blood group first.');
      return;
    }
    setProblem('');
    navigate(`${path}?group=${group}&city=${place.key}`, { state: { place } });
  };

  return (
    <PageShell bare>
      <div className="home-bg" aria-hidden="true"><img src="/illustrations/home-bg.jpg" alt="" /></div>

      <section className="hero">
        <div className="hero-copy">
          <div className="hero-badge"><Radio className="h-4 w-4" /> Emergency blood coordination</div>
          <h1>Give blood.<br /><span className="hero-hl">Save lives.</span></h1>
          <p>
            Check blood bank stock near you, find a donation camp, or register to be alerted when a hospital close by needs your blood group.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Link to={cta.to} className="btn btn-ink">{cta.label}</Link>
            <Link to="/emergency" className="inline-link underline underline-offset-4">Need blood now <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="hero-note">Free to use · No sign-up to search stock</div>
        </div>

        <div className="find-card" aria-labelledby="find-title">
          <div className="find-drop"><Droplet className="h-5 w-5 fill-white" aria-hidden="true" /></div>
          <h2 id="find-title" className="mt-2.5 text-center text-xl">Find blood fast.</h2>
          <p className="mt-1 text-center text-sm text-dim">Select the blood group you need.</p>
          <div className="mt-4"><GroupChips value={group} onChange={setGroup} /></div>
          <div className="mt-4"><LocationPicker value={place} onChange={setPlace} label="Your location" /></div>
          {problem && <p className="mt-2 text-sm font-semibold text-coral-deep" role="alert">{problem}</p>}
          <div className="mt-4 grid grid-cols-[1fr_1.35fr] gap-2.5">
            <button type="button" className="btn btn-outline" onClick={() => go('/blood-search')}>Directory</button>
            <button type="button" className="btn btn-primary" onClick={() => go('/emergency')}>Check stock</button>
          </div>
          <p className="mt-3 text-center text-xs text-faint">
            {!user && <>Or <Link to={registerPath('DONOR')} className="font-bold text-coral-deep">register to donate</Link></>}
            {user?.role === 'DONOR' && <>Welcome back · <Link to={cta.to} className="font-bold text-coral-deep">open your dashboard</Link></>}
            {user && user.role !== 'DONOR' && <>Signed in as {user.fullName || user.email}</>}
          </p>
        </div>
      </section>

      <section className="section" aria-label="Key facts">
        <div className="grid-4">
          {FACTS.map((fact) => (
            <div key={fact.label} className="stat-card">
              <i style={{ background: fact.blob }} />
              <strong>{fact.value}</strong>
              <span>{fact.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <div className="eyebrow">Donation camps</div>
            <h2 className="section-title mt-1.5">Camps coming up</h2>
          </div>
          <Link to="/camps" className="inline-link">All camps <ArrowRight className="h-4 w-4" /></Link>
        </div>
        {camps === null ? (
          <p className="text-sm text-faint" role="status">Looking for camps…</p>
        ) : camps.length ? (
          <div className="grid-3">
            {camps.map((camp) => (
              <Link key={camp.id} to={`/camps/${camp.id}`} className="card">
                <span className="date-pill">{formatDate(camp.date)}</span>
                <h3 className="mt-3 text-lg">{camp.name}</h3>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-dim"><Calendar className="h-4 w-4" /> {camp.startTime} – {camp.endTime}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-dim"><MapPin className="h-4 w-4" /> {camp.city}</p>
                <p className="mt-3 text-xs text-faint">{camp.registeredCount} of {camp.capacity} places taken</p>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No camps are listed yet"
            description="Approved camps appear here as soon as organisers add them."
            action={!user && <Link to={registerPath('CAMP_ORGANIZER')} className="inline-link">Organising one? Register as a camp organiser →</Link>}
          />
        )}
      </section>

      {!user && (
        <section className="section">
          <div className="section-head">
            <div>
              <div className="eyebrow">For organisations</div>
              <h2 className="section-title mt-1.5">Run a hospital, bank or camp? Join LifeLink.</h2>
            </div>
            <Link to="/login" className="inline-link">Organisation login →</Link>
          </div>
          <div className="grid-3">
            {ORGS.map((org) => (
              <div key={org.role} className="org-card" style={{ background: org.bg }}>
                <img src={`/illustrations/${org.art}`} alt="" />
                <div>
                  <div>
                    <h3>{org.title}</h3>
                    <p>{org.text}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <Link to={registerPath(org.role)} className="inline-link">Register <ArrowRight className="h-4 w-4" /></Link>
                    {org.info && <Link to={org.info} className="inline-link !font-semibold">How it works</Link>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <div>
            <div className="eyebrow">How it works</div>
            <h2 className="section-title mt-1.5">From the request to a donor on the way</h2>
          </div>
          <Link to="/about" className="inline-link">Read more <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="grid-3">
          {STEPS.map((step, i) => (
            <div key={step.title} className="how-card">
              <div className="how-art"><img src={`/illustrations/${step.art}`} alt="" /></div>
              <span className="text-sm font-extrabold text-coral">0{i + 1}</span>
              <h3 className="mt-0.5 text-lg">{step.title}</h3>
              <p className="mt-1.5 text-sm text-dim">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" id="eligibility">
        <div className="band">
          <div>
            <div className="eyebrow">Quick check</div>
            <h2 className="section-title mt-1.5">Can you donate today?</h2>
            <p className="mt-3 max-w-lg text-dim">
              A few questions give you a general idea using the same limits LifeLink applies to donors. The final decision always belongs to the doctor at the blood bank.
            </p>
            <img src="/illustrations/eligibility.svg" alt="" className="mt-6 hidden w-60 sm:block" />
          </div>
          <div className="card"><EligibilityCheck /></div>
        </div>
      </section>

      <section className="section pb-14">
        <div className="callout">
          <div>
            <h3 className="text-lg">Ready to help?</h3>
            <p className="mt-1 text-sm text-dim">Register once. We only alert you when someone nearby needs your blood group.</p>
          </div>
          <div className="form-actions">
            <Link to={cta.to} className="btn btn-primary">{cta.label}</Link>
            <Link to="/donate" className="btn btn-outline">Why donate?</Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
