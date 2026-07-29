# NgaKhom

A casual/temporary hiring marketplace for Bhutan — connects shops, farmers, and event hosts who
need short-term workers with people looking for work, skilled or unskilled, literate or not.

This is the **Phase 1 MVP** — profiles, job posting, apply/accept, shift scheduling & attendance,
manual (cash) payment tracking, per-job group chat, and an icon-first, voice-narrated PWA — plus
the first slice of **Phase 2**: an admin dashboard for platform operators (analytics, dispute
resolution, agent verification). Voice/SMS/IVR, bulk digital payments, and native mobile builds
are still later phases (see "Not built yet" below).

## Stack

- **Backend**: Node.js, Express, TypeScript, Prisma ORM, PostgreSQL, `ws` for realtime chat, JWT auth
- **Web**: React + Vite, TypeScript, Tailwind CSS, `vite-plugin-pwa` (installable, offline-caches job/shift data), `react-i18next` (English + Dzongkha)
- **Mobile**: Expo (SDK 57) + Expo Router, React Native, TypeScript — same backend API, same design system in spirit (StyleSheet instead of Tailwind, no NativeWind)
- **Local infra**: Docker Compose for Postgres + Redis (Redis is provisioned for future matching queues; nothing uses it yet)

## Why these choices for Bhutan

- Currency defaults to `BTN`; `Payment.method` is `CASH` or `DIGITAL` so a real payment gateway
  (e.g. RMA-backed rails, mBoB, MyPay) can be plugged into the `DIGITAL` path later without a schema change.
- `locationName` (a village/town name) is the primary location field everywhere — GPS is not required,
  matching low-smartphone-literacy usage in rural areas.
- `language` is `en` | `dz` on every user. **`web/src/i18n/dz.json` is a placeholder copy of the English
  strings** — it needs review/translation by a native Dzongkha speaker before this ships to real users.

## Getting started

```bash
# 1. Start Postgres + Redis
docker compose up -d

# 2. Backend
cd backend
cp .env.example .env
npm install
npm run db:migrate   # creates tables
npm run db:seed       # demo farmer/worker/admin/agent + a sample job, payment, and dispute (password: password123)
npm run dev            # http://localhost:4000

# 3. Web app (new terminal)
cd web
cp .env.example .env
npm install
npm run dev             # http://localhost:5173

# 4. Mobile app (new terminal)
cd mobile
cp .env.example .env
npm install
npm run web              # runs in a browser via react-native-web, http://localhost:8081
# or: npm run ios / npm run android (needs a simulator/device + Expo Go or a dev build)
```

Or from the repo root: `npm install` installs all workspaces, then `npm run dev:backend` / `npm run dev:web` / `npm run dev:mobile`.

## Project layout

```
backend/
  prisma/schema.prisma   # Users, WorkerProfile, EmployerProfile, Job, Application, Shift, Payment, Message, Rating
  src/routes/            # auth, users, jobs, applications, shifts, payments, messages, ratings, admin
  src/middleware/admin.ts # requireAdmin — re-checks the caller's roles from the DB on every request
  src/lib/ws.ts           # per-job chat rooms over WebSocket
web/
  src/pages/              # Onboarding, Home (feed), PostJob, JobDetails, MyJobs, Profile
  src/pages/admin/        # AdminDashboard — Overview / Disputes / Agents / Jobs tabs (ADMIN role only)
  src/components/         # BottomNav, IconTile, JobCard, ReadAloudButton (speaker icon on every screen)
  src/components/charts/  # StatTile, LineChart, BarChart — admin-dashboard-only, dataviz-skill-validated palette
  src/i18n/               # en.json, dz.json (placeholder)
mobile/
  src/app/                # Expo Router route files (thin — each re-exports a screen from src/screens/)
  src/app/(tabs)/         # index (Home), post-job, my-jobs, profile — the tab group
  src/app/jobs/[id].tsx    # Job details — a Stack screen that pushes over the tabs, hiding them
  src/screens/             # The actual screen implementations, mirroring web/src/pages/ 1:1
  src/components/AppTabs.tsx # One cross-platform tab bar (expo-router/ui) instead of native tab chrome per platform,
                              # so the icon-first brand look stays consistent on web, iOS, and Android
  src/i18n/               # copied from web/src/i18n (not symlinked — keep both in sync by hand for now)
```

## Admin dashboard

Log in with the seeded admin (`17000000` / `password123`) and the app routes straight to
`AdminDashboard` instead of the worker/employer PWA — admins are a separate, desktop-oriented
staff persona, so they skip the icon-first bottom nav entirely (`web/src/App.tsx` branches on
`user.roles.includes("ADMIN")`).

- **Overview** — active jobs, fill rate, worker/employer counts, confirmed payment volume, and two
  30-day charts (signups by role, payment volume). Backed by `GET /admin/analytics/overview`.
- **Disputes** — every `DISPUTED` payment, with the worker's stated reason. Resolving one requires
  a resolution note and either confirms the payment or resets it to pending
  (`PATCH /admin/disputes/:id/resolve`).
- **Agents** — local agents awaiting verification, with a one-tap `Verify` action
  (`PATCH /admin/users/:id/verify-agent`). This is the seed of the "local agent/verifier" role from
  the product spec — there's no agent-side onboarding flow yet, just the admin approval step.
- **Jobs** — job counts by category (bar chart) and a recent-jobs table.

The chart components were built against the dataviz skill: the categorical palette (blue/orange)
is validated with `scripts/validate_palette.js` before use, gridlines snap to divisors of the max
value so ticks never skip a number, and there's a hover crosshair + tooltip on both line charts.
They're light-mode only, matching the rest of the app (which has no dark mode yet).

## Trust & verification layer

- **Community vouching** (`Vouch` model, `POST /users/:id/vouch`): restricted to people who have
  actually worked together — either the employer of a job the vouchee was `ACCEPTED` to, or another
  worker `ACCEPTED` to the same job — so it stays a real trust signal rather than an open endorsement
  anyone can hand out. One vouch per (voucher, vouchee) pair, ever; the employer's applicant list
  (`JobDetails`) shows the running count and only offers the button when the current user hasn't
  already vouched (`GET /jobs/:jobId/applications` now returns `vouchedByMe` per worker so this is
  known upfront, not discovered via a failed click).
- **Agent-assisted worker onboarding** (`POST /agents/onboard-worker`, verified agents only): lets a
  verified local agent register a worker who has no phone/app literacy, using the agent's own device
  — a one-question-per-screen wizard at `/onboard-worker`, linked from `Profile` for AGENT-role users.
  The agent sets the worker's initial password on their behalf; there's no forced password-reset flow
  yet, so that's a gap if this goes to production as-is.

## Design decisions worth knowing about

- **Visual direction pivoted from icon-first/emoji toward a polished, professional look**
  (Sidekicker-level), on explicit user feedback that the emoji-and-flat-color prototype read as
  "basic." Real icons (`lucide-react`), a self-hosted Inter type family, initials-based `Avatar`s,
  and consistent `Card`/`StatusBadge` elevation now run across every screen. This is a real tradeoff
  against the original brief's stated priority order ("accessibility and simplicity first... visual
  polish third") — large tap targets and one-question-per-screen wizards are kept, but literal emoji
  pictographs (arguably more legible to a non-literate/low-vision user than a thin-stroke line icon)
  are gone. Worth revisiting with real target users before shipping, not just assumed correct.
- **Onboarding and job posting are one-question-per-screen wizards**, not forms — per the accessibility
  requirement that non-literate users must be able to complete them via icons and short prompts alone.
- **`ReadAloudButton`** uses the browser's built-in `speechSynthesis` API (no external TTS service) as a
  functional first pass at "read this to me." It's a real fallback for literacy but is lower-quality than
  a dedicated TTS/narration service — swap it out if voice quality matters for launch.
- **Skill filter is the first, most prominent choice** on the job feed and on job posting, per the "no
  experience needed vs. requires skill" requirement.
- **Bulk hiring**: a `Job` has one `workersNeeded` count; `POST /jobs/:jobId/shifts/generate` creates one
  `Shift` per accepted worker per day of the job, so each worker's attendance/pay is tracked individually.
- **Cash trust loop**: `Payment.status` goes `PENDING → MARKED_PAID → CONFIRMED`, requiring both the
  employer ("mark as paid") and the worker ("confirm I received it") to agree — this is what builds a
  trust/payment history even when no money moves through the app. The full loop has UI on both sides:
  employers record/mark payments per accepted worker from `JobDetails`; workers confirm or dispute
  from the Payments section of `MyJobs`. A disputed payment shows up immediately in the admin
  dashboard's Disputes tab.

## Offline mode (web PWA)

The service worker (`vite-plugin-pwa`) NetworkFirst-caches `/jobs`, `/me/shifts`, and `/me/payments`
GET responses (3s network timeout before falling back to cache), so the feed, shift list, and
payment history still render with no connectivity — the "cache today's/this week's shifts and
timesheet data" requirement. Reads were the easy half; writes needed a queue:

- **`web/src/lib/offlineQueue.ts`**: a localStorage-backed queue. Clock-in/clock-out
  (`web/src/pages/MyJobs.tsx`) check `navigator.onLine` — offline, the action is queued and the UI
  updates optimistically (shift flips to `PRESENT` immediately); online, it calls the API directly
  as before. Scoped to shift attendance only, since that's the specific offline scenario the product
  spec calls out — not every mutation in the app (applying, payments, chat) is queue-aware.
- **`OfflineBanner`** (mounted once, at the app root) owns the only flush loop: it retries every 5s
  while `online` is true and the queue is non-empty, rather than trusting a single `online` event.
  That distinction came from a real bug caught during testing — the browser's `online` event can fire
  before the network is actually usable again (reproducible with Playwright's `context.setOffline`),
  so a one-shot flush on that event silently stranded the queued action. The interval retry is what
  actually closes the loop.
- **Verified live**: built the production bundle (the offline behavior depends on the real service
  worker, which isn't registered in plain `vite dev`), served it with `vite preview`, and used
  Playwright's network emulation to clock in while offline, reload the page mid-offline (confirming
  the queued action survives via localStorage), then reconnect and confirm the shift synced and the
  banner cleared.

## Mobile app (Expo)

Scaffolded with `create-expo-app --template default@sdk-57`, which ships Expo Router (file-based
routing) pre-wired — that's now the strongly-recommended default over hand-configuring React
Navigation, per Expo's own current docs. A few decisions worth knowing about:

- **`web.output` is `"single"` (SPA), not the template's default `"static"`.** Static output
  server-renders each route in Node at build/dev time; this app calls `AsyncStorage` at module load
  (in `src/i18n/index.ts`) and reads auth state before first paint, both of which assume a browser.
  SSR crashed with `window is not defined` until this was switched — this app is client-only, like
  the PWA, so SPA output is the correct fix, not a workaround.
- **One tab bar for every platform** (`src/components/AppTabs.tsx`, built on `expo-router/ui`'s
  cross-platform `Tabs`/`TabList`/`TabTrigger`), instead of the template's split
  native-tab-bar-on-mobile / different-component-on-web approach. NgaKhom's icon-first brand look
  needs to be identical everywhere, so platform-native tab chrome (SDK 57's new `NativeTabs`) was
  the wrong fit here even though it's the newer/flashier API.
- **No NativeWind.** Styling is plain `StyleSheet` against a small `src/lib/theme.ts` token file
  mirroring the web app's Tailwind palette, to avoid an extra dependency at a SDK/React 19/RN 0.86
  version combination that's only weeks old.
- **Verified by running it**, not just typechecking: `expo start --web` (react-native-web) driven
  with Playwright through onboarding, login, the feed, job details (apply/accept flow, chat), the
  post-job wizard, and the worker's shifts/payments screen — all against the same live backend and
  Postgres data the web app and admin dashboard use.
- **i18n files are copied, not shared**, from `web/src/i18n/` — there's no shared package yet, so a
  new translation key currently has to be added in both places by hand.

## Not built yet (by design — MVP scope)

These are in the full product spec but intentionally deferred past Phase 1:

- SMS / USSD / WhatsApp bot and IVR phone line
- Digital payment gateway integration (payment abstraction exists in the schema; no provider wired up)
- Offline mode only covers the web PWA's shift attendance (see above) — applying, payments, chat, and
  the entire mobile app are not offline/queue-aware yet
- Video intro uploads
- ID-based background check (document upload + verification) and a required video interview step during registration
- Auto-translation of job posts/chat, push notifications (Firebase Cloud Messaging isn't wired up)
- Native app icons/splash screens (still Expo's default placeholders) and app store listings
- Real PWA icons (`web/public/icons/icon-192.png`, `icon-512.png` referenced in the manifest don't exist yet)

## Known gap

`web/src/i18n/dz.json` needs a native Dzongkha speaker's review — it currently mirrors the English copy
so the language toggle is wired up end-to-end, but no text is actually translated yet.
