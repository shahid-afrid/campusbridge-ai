# Reliability release — 30 October 2026

Live: https://campusbridge-ai-snowy.vercel.app . Web v0.6.0, UiPath v0.4.1.
Vercel deployment `dpl_BWKQYVh56ohGFe6x1qLW4Vduds9x` READY.

## Verified outcomes

- Fourteen web/PostgreSQL tests and nine compiled-flow tests pass. PostgreSQL tests execute
  pending replay, atomic dispatch claims, lease recovery, exhausted budgets, staff fallback,
  follow-up deduplication/ownership and complete cursor pagination with tied timestamps.
- Optimized Next.js build, TypeScript and HTTP/security rejection checks pass. The production
  dependency audit reports zero known vulnerabilities; this is not a complete security assessment.
- Seven live reliability checks pass (`production-reliability.json`). A synthetic request was
  saved directly through its normal authenticated RPC without app dispatch. The minute-based
  Cron worker recovered it, UiPath answered and the verified result was saved. Console timing
  was approximately 52 seconds. `journeyElapsedMs` measures the whole reliability test, not
  just recovery latency.
- Concurrent FAQ follow-ups created one student message and a department referral. Staff could
  see and reply to the case. All 209 messages remained reachable through keyset pages, with
  no overlap; the latest staff reply was visible and incremental polling returned a later reply.
  Another student could not read the ticket or its history. A four-character clarification
  retained the original request in actual classifier input.
- Existing FAQ/staff/clarification and ten opportunity journey checks pass. Guarded synthetic
  account cleanup completed. No OTP emails were sent by these verification scripts.
- Browser checks at desktop and 390px phone width used a read-only synthetic proxy. Loading
  earlier pages reached all 210 fixture messages, then removed the exhausted pagination control.
  The latest reply and the enabled staff follow-up control were visible, with no horizontal
  overflow. Screenshots in `reliability-ui/` are synthetic UI evidence, not real student data.

## Recovery security and operations

The worker accepts a domain-separated, timestamped HMAC with a two-minute past window and
15-second clock-skew allowance. The derived signing key is stored in Supabase Vault. The
database queues only the short-lived signature in pg_net. Supabase's managed net tables can
be readable to database roles; keep net and Vault out of Data API schemas and never queue a
long-lived service key. A replay can only invoke the bounded recovery sweep; atomic claims
prevent duplicate dispatch within its lease. It cannot sign a ticket-result callback.

The cron job is `campusbridge-dispatch-recovery`, every minute. Its successful runs and HTTP
200 responses were checked. It processes at most 20 candidates per tick. An ambiguous dispatch
is eligible again after five minutes, with at most three dispatches per run; callback binding
and idempotency protect saved results. Expiry/exhaustion surfaces a retryable error.

After rotating CAMPUSBRIDGE_CALLBACK_SECRET, run `node web/scripts/configure-dispatch-recovery.mjs`
to update the derived Vault key. The script verifies the project and prints no credentials.
Cloud Cron/pg_net infrastructure was verified on Supabase rather than emulated in local PGlite.

## Remaining limits

GitHub is unconnected. CI now selects UiPath-only changes and runs compiled-flow tests, but
no hosted GitHub Actions execution is claimed. No load test, full provider-outage drill or
full accessibility audit. Supabase still reports the pre-existing leaked-password-protection
warning and guarded public SECURITY DEFINER RPC notices. Auth settings were not changed.

The product remains an independent, single-college pilot with sample guidance and invited
staff testers. Real institutional policies, response SLAs, privacy/retention procedures,
tenant isolation for multiple colleges and actual adoption validation remain separate work.
