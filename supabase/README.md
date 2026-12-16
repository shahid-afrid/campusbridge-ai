# CampusBridge database and Auth

PostgreSQL stores tickets, conversations, department access, articles, action plans,
and automation runs. Row-level security and transactional functions enforce
student ownership, staff permissions, and consistent workflow transitions.

## Migration sequence

| Migration | Responsibility |
|---|---|
| `20261022000100` | Initial tables, policies, profiles, sample guidance, and Realtime publication |
| `20261022000200` | Transactional ticket submission, retry, replies, articles, and completion |
| `20261022085400` | Restrict the setup-created RLS helper |
| `20261022092148` | College-domain signup hook |
| `20261029134338` | Opportunity plans, progress, source versions, and linked blockers |
| `20261029172907` | Dispatch claims, reliable follow-ups, and conversation pagination |
| `20261029173036` | Scheduled dispatch recovery through Cron, pg_net, and Vault |
| `20261029173956` | Time-bound signatures for queued recovery requests |

All eight migrations were applied to the pilot project. For an existing database,
inspect and reconcile migration history before applying pending changes. For a
new isolated project, review destinations and apply the sequence in timestamp order.

## Provision a separate environment

1. Create your own Supabase project and review every migration. The recovery
   migrations contain the original application's URL. Adapt that destination
   before applying them to your separate project.
2. Apply the migrations through the Supabase CLI or dashboard. The cloud recovery
   integration requires pg_cron, pg_net, and Supabase Vault.
3. Configure the private `college_email_signup` before-user-created Auth hook.
   The pilot permits the exact `@rgmcet.edu.in` domain. A different institution
   requires aligned changes to the signup hook and web domain validation.
4. Enable email confirmations, six-digit OTPs, a 300-second expiry, and the
   confirmation/recovery templates. Configure your own SMTP sender and quotas.
5. Set the application origin and redirect URLs for your deployment.
6. Deploy `functions/campusbridge-result` and set `CAMPUSBRIDGE_CALLBACK_SECRET`
   and the required Supabase service credentials in its secret store. The Edge
   Function verifies a run-bound HMAC with JWT verification disabled in config.
7. Set the same callback secret in the web host. Update the Maestro callback
   destination and publish the flow through the UiPath CLI.
8. Configure the derived recovery signing key in Vault. The existing web helper
   `scripts/configure-dispatch-recovery.mjs` asserts the original project ID, so
   adapt and review it before using it with your own project.

The final recovery function queues a short-lived signature instead of the Vault
signing key. Reconfigure the derived recovery key after callback-secret rotation.

## Authorization

Students read their own tickets and submit messages through guarded transactional
operations. Staff need a database-owned role and department membership. Operators
verify Auth UUIDs before granting those memberships. Signup metadata cannot grant
roles. Privileged automation and audit records are service-controlled.

Callbacks validate signatures, run binding, allowed output fields, and run state.
Duplicate and stale delivery are handled explicitly. Published FAQ answer text
comes from the database. Keep private credentials out of client code and source.

## Tests and evidence

From `web`, run `npm test`. The PGlite harness applies migrations and SQL checks
in the required order. `tests/access.sql` tests the initial schema before later
migrations replace direct writes, so use that harness for the full sequence.
Each SQL test uses synthetic identities and rolls back its fixtures.

Cloud Cron, pg_net, Vault, Auth, and callback delivery have separate recorded
integration evidence in [production-reliability.json](../verification/production-reliability.json)
and [production-workflow.json](../verification/production-workflow.json).

Operator checkpoints and known rollout limits are in [PROJECT_STATUS.md](../PROJECT_STATUS.md).
