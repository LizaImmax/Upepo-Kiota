# Upepo Kiota

The incubator of the Upepo ecosystem. *Kiota* is Swahili for "nest". Kiota takes promising technical work (a prototype, a research project, a lab build) from a validated idea to a venture-ready project. Acceleration and investment come after it, in Upepo Ventures.

The site has four parts:

| Part | Where | Who |
|---|---|---|
| Programme pages | `/`, `/programme`, `/cohorts`, `/mentors`, `/faq`, `/privacy` | Everyone |
| Application form | `/apply` | Anyone signed in |
| Founder workspace | `/workspace`, `/workspace/<venture>` | Applicants and accepted founders |
| Review dashboard | `/review` (applications, ventures, cohorts, mentors) | Kiota staff |

Part of the Upepo ecosystem, alongside [Upepo Labs](https://github.com/LizaImmax/upepo-labs-2). Built with Next.js 16 (App Router, server actions) and Supabase (sign-in by email link, Postgres with row level security). It uses the **same Supabase project as Upepo Labs**, so one Upepo account works on both sites. Every Kiota table starts with `kiota_`.

## How it works

1. A visitor signs in with an email link and fills in the application. They can edit it until someone starts reviewing it, and withdraw it until a decision.
2. Staff score each application on three things (a real problem, something that works, ready to learn) from 1 to 5 and set its status: being reviewed, shortlisted, accepted or not this time. The applicant sees the status and the note in their workspace, and gets an email if email is set up.
3. Accepting an application creates a **venture**. The founder and staff track it through Explore → Build → Validate → Launch → Graduated, with milestones and mentor sessions. Only staff move a venture between stages.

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
| `NEXT_PUBLIC_SITE_URL` | Yes | The site's public address, e.g. `https://upepo-kiota.vercel.app`. Used in sign-in and email links. |
| `RESEND_API_KEY` | No | Sends application and decision emails through Resend. Leave it out and the site works without emails. |
| `KIOTA_FROM_EMAIL` | With Resend | Sender, e.g. `Upepo Kiota <kiota@your-domain>`. The domain must be verified in Resend. |
| `KIOTA_TEAM_EMAIL` | No | Where new-application alerts go. |

## Set up the database (once)

1. In Supabase, open **SQL Editor**, paste all of `supabase/schema.sql` and run it. It is safe to run again after changes.
2. Make yourself staff. Sign in to the Kiota site once, then run (with your email):
   ```sql
   insert into public.kiota_staff (user_id) select id from auth.users where email = 'you@example.com';
   ```
3. In **Authentication → URL Configuration**, add `https://<your-kiota-site>/auth/callback` (and `http://localhost:3000/auth/callback` for local work) to **Redirect URLs**. Labs' existing settings stay as they are.
4. Open `/review/cohorts` and add the first cohort. Tick "Show on the public site" and set the status to "Open for applications" when you're ready to take applications.

## Deploy on Vercel

1. In Vercel, **Add New → Project**, import this GitHub repository.
2. Leave **Root Directory** as it is (the repository root). The framework is detected as Next.js.
3. Add the environment variables above, then **Deploy**.
4. Put the deployed address in `NEXT_PUBLIC_SITE_URL` and in the Supabase redirect URLs, then redeploy.

## Tests

`supabase/tests.sql` checks the database rules (46 checks: who can read and write what, the open-cohort and 3-application limits, scoring, decisions, ventures, milestones, withdrawals). Run it only against a **throwaway** Postgres that has the Supabase `auth` schema and roles, after `schema.sql`:

```bash
psql -v ON_ERROR_STOP=1 -o /dev/null -f supabase/schema.sql -f supabase/tests.sql
```

It runs inside a transaction and rolls back. Each check prints `ok - …`; the first failure stops the run.

Type checks and a production build:

```bash
npm run typecheck && npm run build
```

## Content rules

The site shows no invented numbers, people or quotes. Mentors appear only once staff add them (with their permission), and cohorts only once staff publish them. Founders keep ownership of their ideas, and Kiota takes no equity.

## Licence

MIT, see [LICENSE](LICENSE).
