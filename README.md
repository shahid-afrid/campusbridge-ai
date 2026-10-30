# CampusBridge AI

Student helpdesk pilot: verified sample-policy answers, department queues and
persistent student/staff conversations.

Web v0.5.0 adds a demonstration **opportunity → saved action plan → blocked prerequisite →
UiPath department routing → staff reply → student progress** journey. Start at `/opportunities`.
The source brief and deadline are synthetic; completion is self-reported, never an official
application or document outcome. See [the demonstration runbook](web/DEMO_RUNBOOK.md).

Web v0.6.0 adds scheduled dispatch recovery, staff escalation for FAQ follow-ups, preserved
clarification context and complete cursor-paginated conversations. UiPath v0.4.1 remains active.
See [the reliability evidence](verification/reliability-release.md).

**Live app:** https://campusbridge-ai-snowy.vercel.app

Next.js 16 / React 19 / TypeScript → Supabase Auth/Postgres → UiPath Maestro
Automate → signed Supabase Edge callback → saved ticket result.

- `web/`: student login, dashboard, action plans, ask, tickets, staff queue and admin articles.
- `supabase/`: eight applied migrations, RLS, transactional RPCs, scheduled recovery, callback and SQL tests.
- `CampusBridgeAI/`: native UiPath solution and editable TypeScript flow source.
- `verification/`: selected test evidence; synthetic accounts/records are removed.
- `deliverables/`: native workflow package and complete editable source archive.

The live app's FAQ, staff routing/reply and clarification paths were tested using
real Supabase Auth and cloud UiPath execution. See `verification/production-workflow.json`.
Tests use isolated synthetic accounts; no real student/staff memberships are seeded.
Student accounts accept only `@rgmcet.edu.in`. Signup verification and password
recovery use six-digit, one-time email codes that expire after five minutes.
The domain restriction is also enforced by a private Supabase Auth signup hook.
The live OTP security tests pass (`verification/auth-otp-verification.json`).
Gmail SMTP and both OTP email templates are configured. TLS and SMTP authentication
passed. The user confirmed a signup OTP reached their college inbox and verified.
The user also confirmed recovery email delivery, reset opening the dashboard, and
sign-in/sign-out with the new password. Email sending quota is100/hour (user-confirmed).
Staff/admin roles require
the project operator to verify a user's UUID and assign database permissions.

Local setup and limits: `web/README.md`. Database operations: `supabase/README.md`.
Continuation details: `PROJECT_STATUS.md`. Do not commit or distribute `.local`,
`.env.local`, raw runtime variables or authentication caches. Deployment credentials
belong in Vercel's secret store; source archives contain placeholders only.

This is a labelled sample/tester pilot, not an official college service. No external
staff notification is sent. Conversations poll every four seconds while processing,
slow to fifteen seconds otherwise, and stop when closed. Attachments and
retention/export/deletion flows remain launch work. Scheduled dispatch recovery is
active. Visual evidence uses read-only synthetic fixtures, not real student records.

Private source repository: https://github.com/shahid-afrid/campusbridge-ai (owner access required).
GitHub Actions runs web/database tests, compiled UiPath flow tests, build/type checks
and the dependency audit on relevant pushes and pull requests. Manual runs are supported.
Vercel is currently deployed directly through the authorized CLI; automatic deployment is not configured.

Bounded authenticated read baseline: 60 requests at concurrency 1/3/5 passed with
ownership and private-cache checks. See `verification/read-load-report.md` for scope and timing limits.
