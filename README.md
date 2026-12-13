# CampusQuest React

A React/Vite CampusQuest app backed by Supabase for authentication, profiles, events and registrations, company visits, academic subjects, timetables, quest catalog, Lost & Found reports, leaderboard demo data, and Teacher’s Corner data. Quest completions/custom quests, theme, and settings preferences remain browser-local. The original vanilla `CampusQuest/` folder remains untouched.

## Supabase database

The app reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the root `.env`. Copy `.env.example` as a starting point and provide your Supabase project URL and publishable key. Never put a Supabase `service_role` key in a Vite environment variable or commit `.env`.

To create the database, open your Supabase project's **SQL Editor** and run the SQL migration files in `supabase/migrations/` in filename order. For an existing installation with the initial schema applied, run only any later migration that has not yet been applied. This sets up the schema, row-level security, sample events, companies, subjects, timetable entries, quest catalog, leaderboard entries, Lost & Found reports, and private PDF Storage bucket. The portal hardening migration limits academic access to active accounts and restricts stored files to PDFs up to 15 MB. The signup trigger creates each real student/teacher profile in `public.profiles`; the sample `initialStudent` is display/demo data, not a Supabase Auth account. It does not need or use a service-role key from the frontend.

The original mock datasets map to these tables: `events` → `public.events`, `companies` → `public.companies`, `subjects` → `public.subjects`, `timetable` → `public.timetable_entries`, `initialQuests` → `public.quests`, `initialReports` → `public.lost_found_reports`, and `leaderboardStudents` → `public.leaderboard_demo_students`. The React app fetches these catalogs from Supabase. Quest completion/custom quest progress remains local to preserve the existing Redux behavior.

Accounts use Supabase Auth. Student signup may require email verification, depending on the project's Auth settings. Teacher accounts remain pending until an administrator activates them through the Supabase SQL Editor (instructions are at `/teacher-approval`). This approval intentionally requires an administrator with SQL Editor access; there is no client-side admin role or approval endpoint. Academic PDFs are stored in the private `study-materials` bucket and served with short-lived signed links. The temporary `/supabase-test` route performs a read-only `profiles` query and classifies connection, permission, and missing-table errors.

## Run locally

```bash
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`). Confirm the Supabase project's Auth URL configuration allows the local app URL. Account, events, company visits, academic subjects, timetable, quest catalog, Lost & Found, leaderboard sample data, and Teacher’s Corner data are read from Supabase; event registrations and user-owned records are stored there. Quest completions/custom quests and appearance/preferences remain local to each browser.

```bash
npm run build
npm run preview
```

There is no configured automated test suite yet. `npm run build` validates the frontend imports and production bundle.

## Teacher approval

The `/teacher-approval` page explains the admin-only approval step. From the Supabase SQL Editor, an administrator can activate a pending teacher with:

```sql
update public.profiles
set status = 'active'
where email = 'teacher@college.edu'
  and role = 'teacher'
  and status = 'pending';
```

Replace the example email with the teacher's registered address. Approval is intentionally unavailable to public app users.

## Project structure

```text
src/
  app/store.js                  Redux store and quest persistence
  components/UI.jsx             Shared buttons, fields, cards, modal, and states
  context/                      Auth, theme, and toast notification providers
  data/mockData.js              Sample campus data
  features/quests/              Redux Toolkit quest slice and quest page
  hooks/useDebouncedValue.js    Shared debounce hook
  layouts/Layout.jsx            Responsive sidebar, topbar, and nested outlet
  pages/                        Routes for campus pages and account forms
  services/campusService.js     Supabase event and registration operations
  services/lostFoundService.js  Supabase Lost & Found operations
  services/portalService.js     Supabase Auth, profile, and Teacher’s Corner operations
  App.jsx                       React Router route tree and access guard
  index.css                     Theme tokens, components, and responsive layouts
  main.jsx                      Application providers and entry point
server/                         Optional API source; not called by the current frontend
```

## Rubric map

| Evaluation area | Demonstration |
| --- | --- |
| React Router | `BrowserRouter`, nested protected layout, `Outlet`, `NavLink`, route parameters for company details, redirects, and a 404 page. |
| Context API | Auth/profile, theme, and notifications are shared through separate contexts. Profile edits update the sidebar immediately. |
| Redux Toolkit | The quest slice owns quest items and XP. Completing a quest is idempotent; its reward cannot be collected twice. The dashboard and leaderboard read the same Redux state. Redux DevTools support comes from `configureStore`. |
| React forms | Role-specific registration, login, profile editing, quest creation, and Lost & Found reports use controlled fields and field-level validation. Supabase Auth manages account passwords. |
| Campus pages | Dashboard, academics, timetable, events, companies/details, quests, leaderboard, Lost & Found, profile, and settings have demo content and working interactions. Dashboard and profile show quest activity; profile also displays earned/in-progress achievements. |
| Async/data states | Supabase-backed events, Lost & Found, and Teacher’s Corner features expose loading/error states; search on several pages is debounced. |
| Persistence | Supabase stores accounts, profiles, events/registrations, Lost & Found reports, PDFs, announcements, and doubts. Theme, settings, and quest progress remain browser-local. |
| Responsive/accessibility | Small-screen sidebar, responsive page grids, labeled controls, keyboard-operable dialogs, visible focus states, status announcements, and reduced-motion support. |

## Demo and manual checks

1. Start Vite. Register and verify the email if required; sign in and verify the dashboard, sidebar, profile name, and logout/login persistence.
2. Open Quests, complete a quest, and check its XP and level progress. Click its disabled **Completed** button and confirm the reward cannot be repeated. Add a new quest and reload.
3. Edit the profile name and branch. Confirm the sidebar and dashboard greeting reflect the update, then reload.
4. Switch dark/light theme in Settings, reload, and confirm the selection persists.
5. In Events, search/filter/sort, open details, register, cancel, and reload to verify the registration state is synced from Supabase.
6. In Companies, filter a sector and open a company detail route. Refresh that detail URL while running Vite.
7. In Lost & Found, search and filter, post a report, edit it, mark it recovered, delete it, and reload. Only the report owner can edit or delete it.
8. Register a teacher, verify that sign-in is blocked while pending, activate the account using the administrator SQL instructions, then verify teacher login and dashboard access.
9. From Teacher’s Corner, search for the teacher, filter PDFs by subject and semester, read announcements, submit a doubt, and verify the reply after the teacher answers it.
10. Try invalid and valid registration/profile/report values and confirm field errors and success toasts. Visit an unknown path and test the sidebar at a narrow viewport.

### Short evaluator walkthrough

Register and sign in as a student → edit the profile → complete a quest and show the Redux DevTools state/XP update → open Teacher’s Corner → submit a doubt. Approve a teacher account, sign in as the teacher, upload a PDF, publish an announcement, and reply to the doubt.

### Viva prompts

- **Why React Router?** It maps URL paths to components and lets the shared layout remain mounted while nested page content changes.
- **What belongs in Context?** App-wide profile/authentication, theme, and notification concerns shared by unrelated pages.
- **What belongs in local component state?** Temporary form values, filters, open dialogs, and pagination controls used by one page.
- **Why Redux Toolkit for quests?** Quest completion and XP are related shared state used by multiple pages; a slice centralizes the transitions and prevents a second reward.
- **What is a controlled form?** React state owns each field value through `value` and `onChange`, allowing validation before submission.
- **How are passwords handled?** Supabase Auth handles passwords; the frontend never stores password hashes itself.
- **How are teachers approved?** Registration creates a pending profile; a trusted administrator activates it in Supabase.
- **Does the portal use a backend?** Supabase stores account, events, Lost & Found, and Teacher’s Corner data. Quests and some preferences are still local.

## Deployment notes

Vite handles deep links in its development server. A production static host must serve the app's `index.html` for unknown application routes; otherwise a refresh at `/companies/c1` may return a server 404. The `public/_redirects` file is included for Netlify (`/* /index.html 200`). For other hosts, configure the equivalent SPA fallback. For example, with Nginx inside the site's `server` block:

```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

The React app does not import accounts or browser data from the original vanilla project. Supabase Row Level Security protects user-owned records; never expose a service-role key in the client.
