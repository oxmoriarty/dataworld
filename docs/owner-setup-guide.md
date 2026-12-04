# Owner setup guide: Supabase, authentication, migrations and email

One ordered checklist for everything the owner sets up so the deployed app works end to end. Each
step says where it happens, what to do, and what to send back. The detailed references are:

- `docs/auth-configuration.md`: Auth settings, email templates, redirect URLs (P15.8, P15.9).
- `docs/p16-5-runbook.md`: applying the migrations and running the access-control suite (P16.5).
- `docs/migrations.md`: the review checklist and the application log.
- `docs/vercel.md`: Vercel settings and environment variables.

**Never share:** the Supabase secret key, the database password, the Gmail App Password, or any
`.env*` file. **Safe to share with the assistant:** the project URL, the publishable key and the
Vercel deployment URL (all three are public by design).

Placeholders: `<app>.vercel.app` is your Vercel production domain, `<project-ref>` is the Supabase
project reference (the first part of `https://<project-ref>.supabase.co`).

---

## Step 1. Create the Supabase project (P15.8)

Where: [supabase.com/dashboard](https://supabase.com/dashboard).

1. Create **one** project (decision D3). The free plan is enough.
2. Pick the **region** carefully: it cannot be changed later. Choose the one closest to your users.
3. Set a **database password** and keep it only in your password manager. The app never needs it.
4. Wait until the project is **active** (not "setting up" or "paused").

Detail: `docs/p16-5-runbook.md` section 2.2.

## Step 2. Configure Authentication (P15.8)

Where: Dashboard → **Authentication**.

| Setting                 | Value                                                                    | Where in the Dashboard            |
| ----------------------- | ------------------------------------------------------------------------ | --------------------------------- |
| Email provider          | On                                                                       | Sign In / Providers → Email       |
| Confirm email           | On                                                                       | Same page                         |
| Minimum password length | 8 or more                                                                | Email provider or Auth settings   |
| Site URL                | `https://<app>.vercel.app`                                               | URL Configuration                 |
| Redirect URLs           | `https://<app>.vercel.app/verify-email`                                  | URL Configuration → Redirect URLs |
|                         | `https://<app>.vercel.app/reset-password`                                |                                   |
|                         | `http://localhost:5173/verify-email` (only if you run the app locally)   |                                   |
|                         | `http://localhost:5173/reset-password` (only if you run the app locally) |                                   |
| Confirmation template   | Must contain `{{ .Token }}` (the 6-digit code); short and neutral        | Email Templates → Confirm signup  |
| Recovery template       | A link to the app; short and neutral                                     | Email Templates → Reset password  |
| Data API                | Enabled                                                                  | Integrations → Data API           |

Suggested confirmation template:

```text
Subject: Your verification code

Your verification code is {{ .Token }}. It expires soon.
If you did not ask for this, ignore this email.
```

Use exact redirect paths, not wildcards. Detail: `docs/auth-configuration.md` sections 3 to 5.

## Step 3. Copy the keys

Where: Dashboard → **Settings → API Keys**, or the **Connect** dialog.

1. **Project URL** `https://<project-ref>.supabase.co`: for Vercel and the assistant.
2. **Publishable key** (`sb_publishable_...`): for Vercel and the assistant. Public by design; Row
   Level Security protects the data.
3. **Secret key** (`sb_secret_...`): create one for the access-control suite in step 7. Keep it on
   your machine only. Never in Vercel, never `VITE_`-prefixed, never in chat.

## Step 4. Connect the deployed app (P14.3)

Where: Vercel → project → **Settings → Environment Variables** (Production and Preview).

1. Add `VITE_SUPABASE_URL` = the project URL from step 3.
2. Add `VITE_SUPABASE_PUBLISHABLE_KEY` = the publishable key from step 3.
3. Keep `VITE_REGISTRY_ADDRESS` = `0xEDA624369a8Cf519Fc962A6F4F441723C0CD2860`.
4. Redeploy the latest commit.
5. **Send the assistant** the project URL and the deployment URL. The assistant then narrows the
   Content-Security-Policy in `vercel.json` from `*.supabase.co` to your project host (finding
   SR-01) and pushes it; Vercel redeploys on its own.

Until step 6 is done, registration works but saving data fails, because the tables do not exist
yet. That is expected.

## Step 5. Check the auth flow (P15.9)

Use **your own email address** that is a member of the Supabase project team: until custom SMTP
(step 8) is set up, the built-in sender only emails project team members and only a few messages
per hour.

On the deployed site: register, enter the code from the email, log in, log out, try a wrong
password, request a password reset and follow the link. Record what happened in
`docs/auth-configuration.md` section 8 (no addresses or codes), or tell the assistant.

## Step 6. Apply the migrations (P16.5)

Where: Dashboard → **SQL Editor**. Files: `supabase/migrations/` in the repository.

1. Check the PostgreSQL version first: run `select version();` in the SQL Editor. It must be **15
   or newer** (Supabase projects normally are). If it is lower, stop and follow runbook section 5.1.
2. Apply the six files **in order, one at a time**, each pasted whole into a new query and run
   once:
   1. `0001_core_tables.sql`
   2. `0002_provenance_tables.sql`
   3. `0003_files_and_notices.sql`
   4. `0004_grants_and_policies.sql` (cannot be run twice: "policy already exists" on a re-run)
   5. `0005_triggers.sql`
   6. `0006_storage_buckets_and_policies.sql`
3. After each file, read the result. **Any error: stop, do not run it again**, and send the error
   text to the assistant (runbook section 11 explains the forward-only fix).
4. After all six, run `supabase/verification/catalog_checks.sql` in the SQL Editor and keep the
   output.
5. Check **Storage → Settings**: the global file size limit should allow 50 MB (runbook section 8).

Before applying, you may review each file against the checklist in `docs/migrations.md`. Detail:
`docs/p16-5-runbook.md` sections 3 to 8.

## Step 7. Run the access-control suite (P16.5)

Where: your own computer, in a clone of the repository, with Node.js 22.

1. `npm ci`
2. Create `.env.access-control.local` in the repository root (ignored by Git):

   ```sh
   ACCESS_CONTROL_SUPABASE_URL=https://<project-ref>.supabase.co
   ACCESS_CONTROL_PUBLISHABLE_KEY=<publishable key>
   ACCESS_CONTROL_SECRET_KEY=<secret key>
   ACCESS_CONTROL_EMAIL_DOMAIN=<a domain you control, used only to name test users>
   ACCESS_CONTROL_CONFIRM_PROJECT_REF=<project-ref>
   ```

3. `git check-ignore -v .env.access-control.local` must print a rule.
4. Dry run (no network): `npm run test:access-control`
5. Live run: `npm run test:access-control -- --i-understand-this-touches-the-project`
6. **Send the assistant** the printed result lines (case ids, pass or fail, run id, exit code) and
   the `catalog_checks.sql` output from step 6. The run prints no keys; read it once anyway. Do not
   send the env file or `.access-control-runs/`.

The suite creates two test users, checks that each can see only its own data, and deletes them.
It sends no email. Detail: `docs/p16-5-runbook.md` section 9 and `docs/access-control-tests.md`.

Then record one row per migration in the application log in `docs/migrations.md` (or tell the
assistant the date and result and it records them).

## Step 8. Set up email delivery (P15.11 to P15.14)

Without this, only project team members receive verification and reset emails.

1. **Gmail account** (P15.11): create a dedicated Gmail account for the app's emails. Turn on
   **2-Step Verification**, then create an **App Password** (Google Account → Security → App
   passwords). Keep the App Password in your password manager only.
2. **Supabase SMTP** (P15.12): Dashboard → Authentication → **SMTP Settings** → enable custom SMTP:

   | Field        | Value                       |
   | ------------ | --------------------------- |
   | Host         | `smtp.gmail.com`            |
   | Port         | `587` (STARTTLS)            |
   | Username     | the dedicated Gmail address |
   | Password     | the App Password            |
   | Sender email | the dedicated Gmail address |
   | Sender name  | `Data World`                |

3. Review **Authentication → Rate Limits** and note the email limit (`docs/auth-configuration.md`
   section 7).
4. **Live tests** (P15.13, P15.14): register with an address that is not on the project team and
   check the code arrives; request a password reset and check the link works. Also check the spam
   folder.

Gmail has sending limits and may restrict an account that sends unusual volumes; that is accepted
for this project (decision D1).

## Step 9. Tell the assistant

When steps 1 to 7 are done (step 8 can follow), send:

- the project URL and the Vercel deployment URL;
- the access-control suite result and the `catalog_checks.sql` output;
- anything that did not match this guide.

The assistant then narrows the CSP, runs the 128 live checks in `docs/pending-live-checks.md`
against your project (with your help for the steps that need a second browser profile or your
MetaMask), runs the deployed-site checks (P14.4, P14.8), and prepares the remaining review gates.
