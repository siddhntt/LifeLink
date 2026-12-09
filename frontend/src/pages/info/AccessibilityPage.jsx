import PageShell from '../../layouts/PageShell';

export default function AccessibilityPage() {
  return (
    <PageShell
      title="Accessibility"
      subtitle="What LifeLink does today to be usable by everyone, and where it still falls short."
      crumbs={[{ label: 'Good to know' }]}
      narrow
    >
      <div className="prose-block">
        <h2>What you can do</h2>
        <ul>
          <li><strong>Change the text size.</strong> Use A−, A and A+ in the dark bar at the top of every page.</li>
          <li><strong>Turn on high contrast.</strong> The “High contrast” button switches to black text on white with stronger borders. Both choices are remembered on your device.</li>
          <li><strong>Skip to the content.</strong> Press Tab once on any page to reach the “Skip to main content” link.</li>
          <li><strong>Use the keyboard.</strong> Menus, buttons, forms and the blood group pickers can all be used without a mouse.</li>
          <li><strong>Reduce motion.</strong> If your device asks for reduced motion, animations are switched off.</li>
        </ul>

        <h2>How the pages are built</h2>
        <ul>
          <li>Every form field has a visible label, and errors are announced as they appear.</li>
          <li>Search results are shown as a list as well as on a map, so the map is never the only way to get an answer.</li>
          <li>Status is never shown by colour alone. Badges carry a text label.</li>
        </ul>

        <h2>Where we fall short</h2>
        <ul>
          <li>LifeLink is available in English only. Hindi is not available yet.</li>
          <li>The interactive maps are not fully usable with a keyboard or screen reader. The lists beside them carry the same information.</li>
          <li>We have not yet tested with every screen reader and device.</li>
        </ul>
        <p>If something blocks you, please tell the hospital, blood bank or organiser you are working with, and ask them to pass it on to the LifeLink team.</p>
      </div>
    </PageShell>
  );
}
