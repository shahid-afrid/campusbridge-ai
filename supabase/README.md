# CampusBridge database

Project: `gkaxpmburwzzxvxygmzg`, organization `yalvslrwhmlxbybwzwhz`.
Dashboard: https://supabase.com/dashboard/project/gkaxpmburwzzxvxygmzg
Free plan; Singapore region. Project identifiers and URL are public configuration, not credentials.

`migrations/20261022000100_campusbridge.sql` creates eight application tables,
explicit grants, row-level policies, default student profiles, two clearly labelled
sample FAQs and Realtime publication for tickets/messages. Department names are demo
routing destinations, not evidence of participating college staff.

Students can create/read their own tickets and post their own student messages.
Staff with operator-assigned department memberships can read and reply to tickets
in those departments. Browser users cannot assign roles/memberships, change ticket
state, forge system messages, or access automation/audit internals. Profile updates
are limited to the user's display name. Server routes must validate identity,
department authorization, transitions and callback contracts before privileged writes.
No real staff or admin accounts are seeded. No passwords belong in these tables.

Apply the migration once to an empty project. It uses a transaction and deliberately
fails on reapplication instead of silently ignoring schema drift. The initial migration
was applied through the dashboard; before enabling CLI/GitHub deployment, reconcile
the remote migration history. This is now DONE for all three local migrations;
`supabase migration list` confirms matching local/remote versions. Do not push
these already-applied migrations again.

Run `tests/access.sql` in the SQL editor as postgres. It creates synthetic identities
inside a transaction, exercises real authenticated/anonymous roles, raises on any
unexpected permission, and rolls back all fixtures. The final result must say PASS.
Never run tests against an unverified project or replace fixture IDs with real users.

Migration 2 adds authenticated, authorization-checked transactional ticket submission,
retry, staff reply and admin sample-article RPCs; completion is service-only.
Migration 3 revokes public/anonymous execution of the setup-created RLS helper.
Migration 4 adds a private security-invoker college-email signup hook, callable only
by `supabase_auth_admin`. The enabled Auth hook blocks direct non-college signups.
All four migrations are applied and tracked. Auth OTP expiry=300 seconds, length=6.
Signup/recovery templates show the code and five-minute expiry and are applied.
Private Gmail SMTP is configured; transport TLS/authentication checks pass.
User confirmed signup OTP delivery and verification in their college inbox.
User also confirmed password-recovery delivery, dashboard access after reset and
sign-in/sign-out with the new password. Dashboard email quota is100/hour as reported
by the user; CLI config push does not manage that setting.
The app, real Auth and Edge result delivery are live-tested; see
`../verification/live-workflow.json`. Test fixtures are removed after verification.
Security-advisor warnings for the four authenticated RPCs are intentional: each
checks the database-owned user/role/department, with explicit grants and empty
search_path. Anonymous execution is revoked. Remaining: browser checks, Realtime
consumption and retention/export/deletion product flows. Keep credentials server-only.
