import PageShell from '../../layouts/PageShell';
import { Alert } from '../../components/ui';

export default function PrivacyPage() {
  return (
    <PageShell
      title="Privacy"
      subtitle="What LifeLink stores, who can see it, and which outside services it uses."
      crumbs={[{ label: 'Good to know' }]}
      narrow
    >
      <Alert tone="warning" title="Project in development">
        LifeLink is a student project. This page describes in plain words how the app works today. It is not a legal contract and should be reviewed before the service is offered to the public.
      </Alert>

      <div className="prose-block mt-6">
        <h2>What we store</h2>
        <ul>
          <li><strong>Your account:</strong> name, email address and your password, which is stored scrambled (hashed), never as plain text.</li>
          <li><strong>Donors:</strong> date of birth, gender, blood group, weight, address, city, state, last donation date, availability, eligibility status, appointments, camp registrations and donation history.</li>
          <li><strong>Location:</strong> the last location your device shared while you were signed in as a donor, so we can find donors near a hospital. While you share your live location during an emergency you accepted, we store your latest position for that request.</li>
          <li><strong>Organisations:</strong> hospital, blood bank and NGO details, address, map position, phone number and, for blood banks, stock.</li>
          <li><strong>Notifications:</strong> your alert preferences and, if you allow push notifications, a device token.</li>
          <li><strong>Activity logs:</strong> sign-ins and administrator actions, so misuse can be traced.</li>
        </ul>

        <h2>Who can see it</h2>
        <ul>
          <li><strong>Everyone:</strong> blood bank names, addresses, phone numbers and stock, and approved camps. Never donor information.</li>
          <li><strong>A hospital:</strong> a donor’s name and phone number only after that donor accepts the hospital’s request, and the donor’s live location while they are sharing it for that request. Hospitals do not see donors’ health details.</li>
          <li><strong>A blood bank:</strong> the name and phone number of donors who booked an appointment with it.</li>
          <li><strong>Administrators:</strong> account and profile details, so they can verify organisations and moderate accounts.</li>
        </ul>

        <h2>Outside services</h2>
        <ul>
          <li><strong>Firebase (Google):</strong> delivers push notifications.</li>
          <li><strong>OpenStreetMap:</strong> supplies map images. It can see your IP address and the area you are viewing.</li>
          <li><strong>OSRM public routing service:</strong> when you accept an emergency and share your location, your browser asks this service to draw the driving route. That request contains the start and end coordinates.</li>
          <li><strong>Google Fonts:</strong> supplies the typefaces. It can see your IP address.</li>
          <li><strong>Google Maps:</strong> only if you choose “Open in Google Maps”.</li>
        </ul>

        <h2>Your choices</h2>
        <ul>
          <li>Turn off availability on your dashboard, or switch alert types off under Alerts.</li>
          <li>Block location access in your browser. Matching will be less accurate.</li>
          <li>Stop live location sharing at any time from the emergency page.</li>
          <li>Deleting an account from inside the app is not available yet.</li>
        </ul>

        <h2>Not an official service</h2>
        <p>LifeLink is an independent project and is not run by, or endorsed by, the Government of India or any blood donation programme.</p>
      </div>
    </PageShell>
  );
}
