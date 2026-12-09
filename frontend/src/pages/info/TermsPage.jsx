import PageShell from '../../layouts/PageShell';
import { Alert } from '../../components/ui';

export default function TermsPage() {
  return (
    <PageShell
      title="Terms of use"
      subtitle="The ground rules for using LifeLink."
      crumbs={[{ label: 'Good to know' }]}
      narrow
    >
      <Alert tone="danger" title="In an emergency">
        Do not rely on LifeLink alone. Call 112 or go to the nearest hospital, and call blood banks directly to confirm stock.
      </Alert>

      <div className="prose-block mt-6">
        <h2>What LifeLink is</h2>
        <p>
          LifeLink helps people find blood bank stock and donation camps, and lets verified hospitals alert eligible donors nearby. It is an independent student project. It is not affiliated with the Government of India, the Ministry of Health and Family Welfare, or any official blood donation programme.
        </p>

        <h2>Not medical advice</h2>
        <p>
          Eligibility checks and donor rankings are informational. They cannot replace a doctor’s assessment. The doctor at the blood bank or camp decides whether you can donate, and the treating doctor decides what blood a patient receives.
        </p>

        <h2>Blood is never for sale</h2>
        <p>Blood is not bought or sold through LifeLink, and donors are not paid. Anyone who asks for money in connection with a request is breaking these terms.</p>

        <h2>Using your account</h2>
        <ul>
          <li>Give accurate information, especially your blood group, weight and last donation date.</li>
          <li>Hospitals must raise only genuine requests for real patients. Repeated or duplicate requests are flagged for review.</li>
          <li>Blood banks must keep stock figures honest and current.</li>
          <li>Accept a request only if you can go to the hospital right now.</li>
          <li>Accounts that misuse LifeLink can be suspended by an administrator.</li>
        </ul>

        <h2>No guarantee</h2>
        <p>
          Stock figures are entered by blood banks and can be out of date. Alerts depend on donors being nearby, available and online. LifeLink cannot promise that a donor or a unit of blood will be found.
        </p>

        <h2>Changes</h2>
        <p>These terms may change as the project develops.</p>
      </div>
    </PageShell>
  );
}
