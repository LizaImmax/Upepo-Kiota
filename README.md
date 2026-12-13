# Upepo Kiota

The incubator of the Upepo ecosystem. *Kiota* is Swahili for "nest". Kiota takes promising technical work (a prototype, a research project, a lab build) from a validated idea to a venture-ready project. Acceleration and investment come after it, in Upepo Ventures.

The site has four parts:

| Part | Where | Who |
|---|---|---|
| Programme pages | `/`, `/programme`, `/cohorts`, `/mentors`, `/faq`, `/privacy`, `/agreement`, `/mentors/agreement` | Everyone |
| Application form | `/apply` | Anyone signed in |
| Mentor sign-up | `/mentors/join` | Anyone signed in |
| Founder workspace | `/workspace`, `/workspace/<venture>` | Applicants and accepted founders |
| Review dashboard | `/review` (applications, ventures, cohorts, mentors, outcomes, team and data) | Kiota staff |

Part of the Upepo ecosystem, alongside [Upepo Labs](https://github.com/LizaImmax/upepo-labs-2). Built with Next.js 16 (App Router, server actions) and Supabase (sign-in by email link, Postgres with row level security). It uses the **same Supabase project as Upepo Labs**, so one Upepo account works on both sites. Every Kiota table starts with `kiota_`.

## How it works

1. A visitor signs in with an email link and fills in the application. They can edit it until someone starts reviewing it, and withdraw it until a decision.
2. Staff score each application on three things (a real problem, something that works, ready to learn) from 1 to 5 and set its status: being reviewed, shortlisted, accepted or not this time. The applicant sees the status and the note in their workspace, and gets an email if email is set up.
3. Accepting an application creates a **venture**. The founder first accepts the participant agreement (`/agreement`; bump `AGREEMENT_VERSION` in `lib/content.ts` to ask everyone again after a change). The founder and staff then track it through Explore → Build → Validate → Launch → Graduated, with milestones and mentor sessions. Only staff move a venture between stages.
4. Each cohort can have a **demo day** (date and details), shown on its public page and in its founders' workspaces.
5. When a venture graduates, staff set its **next step** (Upepo Ventures, Upepo Studio, continuing independently, or paused) with a note; the founder sees it in their workspace and gets an email. Staff also record **outcomes** (prototype built, launched, people using it, funding raised), totalled per cohort on `/review/outcomes`.
6. People offer to **mentor** at `/mentors/join` and accept the mentor agreement. Staff add them to the roster from `/review/mentors`; they appear on the public page only if they said they may be listed.
7. **Data retention:** declined and withdrawn applications are deleted 12 months after the decision (`RETENTION_MONTHS` in `lib/content.ts`). `/review/staff` shows how many are due and deletes them with one button.

The database enforces the rules, not just the pages: applications only go to published, open cohorts; one account can have at most 3 applications under consideration; applicants can't read each other's work or change their own status. See `supabase/schema.sql`.

## Run it locally

```bash
npm install
```

```bash
cp .env.example .env.local
```

Fill in `.env.local` (below), then:

```bash
npm run dev
```

Without Supabase settings the programme pages still work. Sign-in, applications and dashboards show a "not connected yet" note.

## Environment variables

| Name | Needed | What |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL (Settings → API). The same project as Upepo Labs. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | The project's public anon key. Never use the service-role key here. |
| `NEXT_PUBLIC_SITE_URL` | Yes | The site's public address, e.g. `https://upepo-kiota.immaxliza.workers.dev`. Used in sign-in and email links. |
| `RESEND_API_KEY` | No | Sends application and decision emails through Resend. Leave it out and the site works without emails. |
| `KIOTA_FROM_EMAIL` | With Resend | Sender, e.g. `Upepo Kiota <kiota@your-domain>`. The domain must be verified in Resend. |
| `KIOTA_TEAM_EMAIL` | No | Where new-application alerts go. |

## Set up the database (once)

1. In Supabase, open **SQL Editor**, paste all of `supabase/schema.sql` and run it. It is safe to run again after changes.
2. Make yourself staff. Sign in to the Kiota site once, then run (with your email):
   ```sql
   insert into public.kiota_staff (user_id) select id from auth.users where email = 'you@example.com';
   ```
   After that, add and remove other staff on `/review/staff`.
3. In **Authentication → URL Configuration**, add `https://<your-kiota-site>/auth/callback` (and `http://localhost:3000/auth/callback` for local work) to **Redirect URLs**. Labs' existing settings stay as they are.
4. Open `/review/cohorts` and add the first cohort. Tick "Show on the public site" and set the status to "Open for applications" when you're ready to take applications.

## Deploy on Cloudflare Workers

The site runs on Cloudflare Workers through the OpenNext adapter (`@opennextjs/cloudflare`). The Worker settings are in `wrangler.jsonc`; the Worker is called `upepo-kiota`.

1. In Cloudflare, open **Workers & Pages → upepo-kiota → Settings → Builds** and connect this GitHub repository (branch `main`). If the Worker doesn't exist yet, use **Create → Import a repository** instead.
2. Set the commands:
   - **Build command:** `npm run cf:build`
   - **Deploy command:** `npx wrangler deploy`
3. Under **Builds → Variables**, add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SITE_URL` (e.g. `https://upepo-kiota.immaxliza.workers.dev`). Next.js writes these into the build, so they must be set here, not only on the Worker.
4. Under **Settings → Variables and Secrets**, add `RESEND_API_KEY` as a secret, and `KIOTA_FROM_EMAIL` and `KIOTA_TEAM_EMAIL` as text variables.
5. Retry the build (or merge to `main`). Every merge to `main` then builds and deploys automatically, and the build shows up as a check on GitHub.
6. Put the site's address in the Supabase redirect URLs (step 3 above).

To build and try the Worker locally: `npm run cf:preview`. To deploy from your own computer instead: `npx wrangler login`, then `npm run cf:deploy`.

## Tests

`supabase/tests.sql` checks the database rules (70 checks: who can read and write what, the open-cohort and 3-application limits, scoring, decisions, ventures, milestones, withdrawals, staff management, mentor sign-ups, outcomes, the participant agreement and data retention). Run it only against a **throwaway** Postgres. On plain Postgres, load `supabase/ci/auth-stub.sql` first; it stands in for Supabase's `auth` schema and roles:

```bash
psql -v ON_ERROR_STOP=1 -o /dev/null -f supabase/ci/auth-stub.sql -f supabase/schema.sql -f supabase/tests.sql
```

GitHub Actions (`.github/workflows/ci.yml`) runs the type check, the build and these database tests on every push to `main` and every pull request.

It runs inside a transaction and rolls back. Each check prints `ok - …`; the first failure stops the run.

Type checks and a production build:

```bash
npm run typecheck && npm run build
```

## Content rules

The site shows no invented numbers, people or quotes. Mentors appear only once staff add them (with their permission), and cohorts only once staff publish them. Founders keep ownership of their ideas, and Kiota takes no equity.

## Licence

MIT, see [LICENSE](LICENSE).

## Brand

The logo files are in `public/brand/` (the emblem, and the full logo used at the top of emails).
`app/icon.png`, `app/apple-icon.png` and `app/opengraph-image.jpg` are the browser icon,
the home-screen icon and the link preview image. The theme colours in `app/globals.css`
come from the logo: deep teal `#124b53`, teal `#2a7179`, light teal `#5a98a1` and nest
orange `#dc7c38`. Text uses slightly darker shades (teal `#17606a`, orange `#a8531a`)
so it stays readable.
