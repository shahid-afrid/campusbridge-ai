# CampusBridge AI

Student helpdesk pilot: verified sample-policy answers, department queues and
persistent student/staff conversations.

**Live app:** https://campusbridge-ai-snowy.vercel.app

Next.js 16 / React 19 / TypeScript → Supabase Auth/Postgres → UiPath Maestro
Automate → signed Supabase Edge callback → saved ticket result.

- `web/`: student login, dashboard, ask, tickets, staff queue and admin articles.
- `supabase/`: three applied migrations, RLS, transactional RPCs, callback and SQL tests.
- `CampusBridgeAI/`: native UiPath solution and editable TypeScript flow source.
- `verification/`: selected test evidence; synthetic accounts/records are removed.
- `deliverables/`: native workflow package and complete editable source archive.

The live app's FAQ, staff routing/reply and clarification paths were tested using
real Supabase Auth and cloud UiPath execution. See `verification/production-workflow.json`.
Tests use isolated synthetic accounts; no real student/staff memberships are seeded.
Sign up and confirm your email to use a student account. Staff/admin roles require
the project operator to verify a user's UUID and assign database permissions.

Local setup and limits: `web/README.md`. Database operations: `supabase/README.md`.
Continuation details: `PROJECT_STATUS.md`. Do not commit or distribute `.local`,
`.env.local`, raw runtime variables or authentication caches. Deployment credentials
belong in Vercel's secret store; source archives contain placeholders only.

This is a labelled sample/tester pilot, not an official college service. No external
staff notification is sent. Browser records poll every4–5seconds. Password recovery,
attachments, retention/export/deletion flows and a background recovery worker are
not included. Fresh authenticated browser visual checks remain unverified because
browser control is disabled in Work settings.

CI workflow is provided for a future GitHub repository connection; no remote has
been connected. Vercel is currently deployed directly through the authorized CLI.
