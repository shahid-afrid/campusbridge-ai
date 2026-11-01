# CampusBridge web app

Next.js 16 / React 19 / TypeScript. The application uses Supabase Auth and
Postgres, with UiPath Maestro as the classifier. No simulated AI is substituted.

## Current verification

Production build/TypeScript, 14 Node/PostgreSQL tests, nine compiled-flow tests,
HTTP security checks and actual Supabase Auth/isolation checks pass. All migrations
are live with reconciled history. Deployed UiPath v0.4.1 and the fixed Supabase Edge
callback pass actual student → UiPath → saved answer, fees queue/staff reply and
clarification tests. Evidence: `../verification/live-workflow.json`. Synthetic
accounts/tickets were removed. Desktop/mobile visual evidence uses read-only
synthetic fixtures. Vercel is LIVE at
https://campusbridge-ai-snowy.vercel.app ; production HTTP/Auth/workflow tests pass
(`../verification/production-workflow.json`). Signup and recovery inbox delivery are user-confirmed.

Web v0.3.1 adds college-domain-only signup/login/recovery, six-digit signup OTP,
forgot-password OTP/reset forms, resend cooldowns and a five-minute countdown.
Supabase expiry is 300 seconds and confirmation is required. The private signup
hook prevents direct Auth API bypass. Live generated-token tests verify wrong,
reused, wrong-purpose and expired codes, password replacement and HttpOnly signup
sessions. The recovery client remains isolated from browser cookies.
Web v0.3.2 updates the final reset step: the recovery client changes the password
and revokes sessions, then a separate normal password sign-in verifies the new
password and issues HttpOnly cookies. Successful reset opens the dashboard without
requiring a second password entry. Show password is available on all password forms.
Web v0.3.3 diagnoses recovery delivery blocked by Supabase's email quota (HTTP429
`over_email_send_rate_limit`). Public recovery feedback stays identical for unknown
and registered addresses and mentions delivery limits; server logs include only
provider code/status. Email sending quota must be changed in the Supabase dashboard:
CLI2.121.0 does not manage this field. User saved100 emails/hour, then confirmed
delivery/reset/sign-in/sign-out worked. A controlled recovery request was also
accepted after the change. OTP expiry and per-address resend intervals are unchanged.
`verification/auth-otp-verification.json` is security evidence, not inbox delivery
evidence. Google SMTP and both templates are now configured; TLS/authentication
passed (`verification/smtp-verification.json`). User confirmed signup OTP delivery
and verification in their college inbox. Recovery email, reset opening the dashboard,
and subsequent sign-in/sign-out with the new password are also user-confirmed
(`verification/auth-inbox-verification.json`).
Credentials are stored only in the ignored `.local/smtp.env` and Supabase's secret settings;
`node scripts/configure-smtp.mjs` applies the prepared sender/templates once supplied.
Never enter the normal Google password. Personal Gmail is for this limited pilot;
use a dedicated transactional sender before a larger rollout.

## Run locally

Use Node >=22.18. From this folder:

```
npm ci --ignore-scripts
node scripts/prepare-local.mjs
npm run build
npm start
```

The preparation script reuses the private local UiPath endpoint/header without
printing them and generates a server callback signing secret. It preserves any
existing `.env.local`. Set the existing project's publishable key and server-only
secret key in `.env.local`; never paste secrets into chat or source. No Supabase
database password is needed by the web app. For a new checkout without local
UiPath configuration, use `.env.example` and configure the host's secret store.

Apply `../supabase/migrations/20261022000200_ticket_operations.sql` once, after
the initial migration. Run `../supabase/tests/operations.sql` against the verified
pilot project. It rolls back all fixtures. The original `access.sql` tests the
initial migration; migration 2 intentionally replaces direct ticket insertion
with a rate-limited transactional function, so run that original test only before
applying migration 2 (the local test harness does this in order).

```
npm test
npm run typecheck
node scripts/verify-http.mjs  # requires a running app
npm audit
```

The PostgreSQL test harness reproduces only the managed Auth table/UID helper;
SQL constraints, role grants, RLS, triggers, transactions and functions execute in
PGlite's real PostgreSQL engine. It does not test Supabase Auth, network callbacks,
PostgREST permissions or cloud Realtime delivery.

## Runtime behavior and boundaries

- `/api/auth`: account sign-up/sign-in/sign-out; HttpOnly, SameSite cookies.
- `/api/session`: verified Supabase user and database-owned role.
- `/api/tickets`: save a ticket/run atomically with a stable request ID, then
  dispatch after response. Shared database limit: 10 new requests/hour/user.
- `/api/tickets/:id`: RLS-protected conversation, clarification/retry, staff reply
  and validated state changes. At most three total runs per ticket. A run may be
  retried after five minutes; an old callback cannot replace the new attempt.
- Supabase Edge `campusbridge-result` (and local `/api/automation/callback`): a run-specific HMAC header, bounded input, typed
  result validation and a service-only database transaction. Duplicate callbacks
  create no extra messages. Callback window is 15 minutes. The database loads
  the answer from the published article rather than trusting AI answer text.
- `/api/articles`: RLS reads and admin-only sample article reviews.

Conversations poll every four seconds while processing and fifteen seconds otherwise,
stopping when closed. Supabase
Realtime publication is configured separately, but the UI does not yet consume
Realtime. Lists/counts currently cover the most recent 100 authorized records,
while threads use cursor pagination with 50 recent messages and reachable older
history. There is no attachment collection or external staff email notification.

Role assignment is a trusted operator action in Supabase. After a user signs up,
verify their Auth UUID before assigning `profiles.role`; staff also need rows in
`staff_department_memberships`. Never derive roles from signup metadata or make
the first arbitrary signup an administrator. No real roles have been assigned.

## Remaining live integration and deployment

Vercel is connected to `shahid-afrid/campusbridge-ai`, with `main` as the
production branch and `web` as the root directory. The versioned Vercel build
command runs web/PostgreSQL tests, compiled-flow tests and the dependency audit
before building. Supabase migrations and UiPath publication remain separate
operator actions; a web deployment does not publish those changes.

1. Deployment, encrypted server credentials, APP_URL and Supabase Auth origin are
   configured. Production HTTP/Auth/workflow tests passed on 22 October 2026.
2. The user confirmed signup and password reset email delivery and successful login.
   Retain earlier packages as rollback checkpoints. Private GitHub source and Actions:
   https://github.com/shahid-afrid/campusbridge-ai. See PROJECT_STATUS.md for run evidence.

Supabase Cron checks saved dispatches every minute with atomic claims, five-minute
leases and a three-dispatch budget. Students can retry recoverable failures;
a process crash cannot erase the saved ticket. Retention, account export/deletion, staff
invitation management and production privacy arrangements remain launch work.
All policies and department destinations are explicitly sample/tester data.
