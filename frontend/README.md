# LifeLink frontend

React 19 · Vite · Tailwind CSS v4 · React Router 7 · Leaflet · Socket.IO · Firebase (push).

```bash
cp .env.example .env     # then fill in the Firebase values
npm install
npm run dev              # http://localhost:5173, /api is proxied to the backend on :5000
npm run build            # production bundle in dist/
npm run lint
```

## Where things live

| You want to change | Edit |
|---|---|
| A link in the navbar, footer, or a main call-to-action | `src/config/navigation.js` (the only place links are defined) |
| Colours, fonts, card/button/form look | `src/index.css` (tokens at the top, then component classes) |
| The header, footer, page title block | `src/layouts/` (`PageShell` wraps every page) |
| Cities offered in "Near" pickers | `src/config/places.js` |
| Who can open which page | `src/App.jsx` (routes) and `src/components/ProtectedRoute.jsx` |
| API calls | `src/services/endpoints.js` |

The visual design (warm cream background, coral red, navy, pill buttons, rounded cards) follows the
RaktSetu prototype. Only the look is shared: no RaktSetu code, links or data are used. Its navbar,
footer and buttons were rebuilt on `navigation.js` so they point at LifeLink's own routes and roles.

## Navigation and calls to action

`src/config/navigation.js` exports:

- `PUBLIC_NAV` for visitors, `ROLE_NAV[role]` for signed-in people, `footerColumns(user)` for the footer;
- `ROLE_HOME[role]`, the dashboard each role lands on;
- `primaryCta(user)`, the one button most useful to that person (for example "Become a donor" for a
  visitor, "Raise an emergency request" for a hospital);
- `registerPath(role)`, which builds `/register?role=...` so a call to action opens sign-up with the
  right account type already chosen.

Never write a path by hand in a header, footer or call-to-action. Import it from this file.

## Artwork

`public/illustrations/` holds the hand-drawn SVGs from the RaktSetu prototype (cards, step icons, the
eligibility and donor illustrations). `home-bg.jpg` is the faint home page background, a composite of
Unsplash photos. The Balco logo and the government logos from that prototype are deliberately not used.

## Pages

Public (no sign-in): `/`, `/emergency`, `/blood-search`, `/nearby`, `/camps`, `/camps/:id`, `/donate`,
`/blood-banks`, `/ngos`, `/about`, `/faqs`, `/privacy`, `/terms`, `/accessibility`, `/login`, `/register`,
and a 404. `/login` and `/register` send someone who is already signed in to their dashboard.

`/login` and `/register` take `?role=DONOR|HOSPITAL|BLOOD_BANK|CAMP_ORGANIZER` to preselect an account
type. Signing in always follows the account, not the option chosen: if they differ, the person is
signed in and told which kind of account it is.

`/blood-banks` and `/ngos` explain, for each kind of organisation, what it can do, the information it
needs to provide, how verification works and who sees what. Their wording lives in
`src/content/organisations.js`; the same lists feed the panel beside each registration form, so they
cannot drift apart. Keep them true to what the app does.

Private, by role: `/donor/*`, `/hospital/*`, `/blood-bank/*`, `/camps/manage` and `/camps/ngo-register`
(blood banks and camp organisers), `/admin/*`. Opening a private page signed out goes to `/login` and
returns afterwards. An expired session signs the person out without breaking public pages.

Only **verified hospitals** can alert donors. `/emergency` therefore shows stock to everyone and
explains the hospital step, and shows hospital staff a button to raise the request.

## Adding a page

1. Create it under `src/pages/` and wrap the content in `<PageShell title="..." subtitle="..." crumbs={[...]}>`.
2. Add the route in `src/App.jsx` (inside `ProtectedRoute` with `roles` if it is private).
3. Add the link to `ROLE_NAV`, `PUBLIC_NAV` or `footerColumns` in `src/config/navigation.js`.

Load data with `useApi(() => someAPI.call(), [deps])`. It returns `{ data, error, loading, reload }`,
so a failed call shows `LoadError` instead of a blank page. For a profile that does not exist yet,
pass `setup={{ title, text, to, label }}` to `LoadError` and the person gets a clear next step.

## Text size and contrast

The dark bar at the top sets `data-font` and `data-contrast` on `<html>` (`src/utils/displayPrefs.js`).
Sizes are in `rem` and colours are CSS variables, so both settings reach every page. Keep it that way:
use the tokens in `index.css` (`text-dim`, `bg-surface`, `text-coral-deep`, ...) and avoid fixed pixel sizes
and raw hex colours.
