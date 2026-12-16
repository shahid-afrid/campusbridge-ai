# CampusBridge web application

Next.js 16, React 19, and TypeScript provide the student portal, staff workspace,
and server routes. Supabase supplies Auth and PostgreSQL. UiPath Maestro Automate
classifies requests and delivers signed results to the saved conversation.

## Quick start

Use Node.js 22.18 or newer. From this directory:

```powershell
npm ci --ignore-scripts
Copy-Item .env.example .env.local
```

Set these values privately for your own environment:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-safe publishable key |
| `SUPABASE_SECRET_KEY` | Server-only privileged key |
| `APP_URL` | Exact application origin, such as `http://localhost:3000` |
| `UIPATH_WEBHOOK_URL` | Protected webhook for your deployed Maestro flow |
| `UIPATH_WEBHOOK_SECRET` | Existing webhook header secret |
| `CAMPUSBRIDGE_CALLBACK_SECRET` | Random server signing secret shared with the Edge Function |

```powershell
npm run dev
```

For a production build, run `npm run build`, then `npm start`. Use the matching
`APP_URL` origin when sending requests. Mutation routes verify the Origin header.

## Connected deployment prerequisites

The repository includes pilot-specific integration destinations. A fork needs
these adapted to its own resources before cloud execution:

- Supabase migrations, Auth hook, email templates, SMTP, and Edge Function.
  Follow the [database guide](../supabase/README.md).
- Maestro callback URL in the flow source and the callback URL in
  `src/lib/dispatch.ts`.
- Supabase hosts in `next.config.ts` Content Security Policy.
- Recovery destination in the scheduled-recovery migrations and the destination
  checks in operator scripts.
- UiPath connection bindings and deployment resources for your own account.

`scripts/prepare-local.mjs` is an existing-operator helper. It expects ignored
credentials under `.local`. New clones should copy `.env.example` as shown above.
Other configuration and live-verification scripts also assert the original pilot
project. Review and adapt those assertions for a separate environment.

## Verification

Run from this directory:

```powershell
npm test
node --test ../verification/webhook-input.test.mjs
npm run build
npm audit --audit-level=high
```

The 14 web/PostgreSQL tests and nine compiled-flow tests need no production
credentials. The PGlite harness uses real PostgreSQL authorization and transaction
behavior with a small managed-Auth boundary fixture. It applies the first six
migrations in order. Supabase-managed Cron, network, and Vault integration is
covered separately by recorded live checks.

`scripts/verify-http.mjs` needs a running application. Set `APP_TEST_URL` to the
intended origin. Live integration scripts create synthetic users and cases and
may consume provider credits. Their recorded results are in `../verification/`.

## Runtime behavior

Students use verified `@rgmcet.edu.in` accounts. Signup and recovery codes expire
after five minutes. Auth email is delivered through Supabase's configured Gmail
SMTP sender. Account roles and department memberships are operator-assigned.

Conversations load the latest 50 messages, support earlier-page navigation, and
fetch new replies incrementally. Processing conversations poll every four seconds,
other open conversations every fifteen seconds, and closed conversations stop.
Ticket lists and their counts cover the most recent 100 authorized records.

Saved dispatches are checked every minute by Supabase Cron. Atomic claims,
five-minute leases, and a three-dispatch budget bound recovery work. FAQ follow-ups
enter staff review. Repeated clarification falls back to staff after its limit.

## Deployment

Vercel deploys the `main` branch with `web` as its root. `vercel.json` runs both
test suites and the dependency audit before the optimized build. GitHub Actions
runs independently. Database migrations and UiPath publication are separate
operator actions. Keep server credentials in the hosting secret store.

Release history and dated verification are in [PROJECT_STATUS.md](../PROJECT_STATUS.md).
Presentation guidance is in the [demo runbook](DEMO_RUNBOOK.md).
