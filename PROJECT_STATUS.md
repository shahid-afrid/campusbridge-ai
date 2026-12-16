# CampusBridge AI — continuation checkpoint

## Public repository review — 16 December 2026

Hosted verification completed for `da5e8c2`: GitHub Actions run `49778277163`
passed and Vercel reported successful production deployment. Post-deployment HTTP
checks passed for origin rejection, callback authentication, JSON/body bounds,
private caching, and security headers. The direct Vercel CLI inspection stalled
and was stopped; deployment confirmation used GitHub's Vercel status plus the
live HTTP checks.

Reviewed public repository metadata, linked setup documentation, API authorization
and callback boundaries, workflow tests, database test coverage, dependency audit,
and recorded release evidence. Added contribution guidance, private security-report
instructions, bug/PR templates, scheduled dependency updates, and CI run bounds.
Repository topics are populated and GitHub private vulnerability reporting enabled.

Updated Next.js from 16.4.2 to 16.4.5 and the transitive semver package to 7.8.6
to resolve the current moderate advisories. All 14 web/PostgreSQL and nine compiled
flow tests pass, optimized build/type checking passes, and npm audit reports zero
known vulnerabilities. Documentation links and lockfile versions were checked.

Web and database setup guides now cover the eight-migration sequence and separate
operator-only helpers from fresh-clone setup. Pilot-specific callback, recovery,
Content Security Policy, and script destinations require adaptation for forks.
UiPath documentation now describes deployed v0.4.1 instead of pending Phase 1 work.

Licensing remains an owner decision. College assets need an explicit provenance
and reuse policy before a third-party distribution. A public demo video link is
still absent. No new live AI or OTP tests were run in this repository review.

## Automatic deployment verified — 1 November 2026

The approved repository access change and Git connection are complete.
Push `8c2de0b` triggered production deployment `dpl_GavLp4dCYd11VHWhJRBsdt8TswXB`
with source `git`, state READY, and the existing production domain assigned.
Vercel ran all 23 tests, the dependency audit and production build through the
versioned build command. GitHub Actions run `41277564315` also passed.
Live cross-origin rejection, callback authentication, malformed/oversized body
rejection, private caching and security headers passed after deployment.
Evidence is recorded in `verification/github-ci.json`, including deployment metadata.
Web remains v0.6.0 and UiPath v0.4.1. Supabase/UiPath publication is not automated.
Full-college capacity testing still requires isolated staging and provider agreement;
the prepared plan is not a claimed capacity result.

## Git deployment connection — 1 November 2026

User approved adding only CampusBridge to the existing Vercel GitHub app.
The three existing repository selections were preserved. Vercel is now connected
to `shahid-afrid/campusbridge-ai`, production branch `main`, root directory `web`.
A documentation push is being used to verify Git-triggered deployment and the
versioned build gates. No migration, UiPath publication or Auth setting changed.

## Hosted verification rechecked — 1 November 2026

GitHub Actions run `41100941156` completed successfully for `f526798`:
14 web/PostgreSQL tests, nine compiled-flow tests, production build and audit.
Updated evidence: `verification/github-ci.json`. Recruiter README links this run.
Vercel still has no Git repository link; its GitHub app can see three existing
repositories but not CampusBridge. The correct account's GitHub installation page
requires identity verification before repository access can be adjusted.
Production remains `dpl_BWKQYVh56ohGFe6x1qLW4Vduds9x`; no new deployment is claimed.

## Deployment connection and recruiter documentation — 30 October 2026

Recruiter README now covers the problem, working journey, synthetic screenshot,
architecture, UiPath failure handling, verified results, setup and pilot limits.
All relative README links resolve. Vercel builds now declare the same 23 tests
and dependency audit before the application build in `web/vercel.json`.
Git connection is pending GitHub reauthentication and repository-specific app access.
No new access grant has been approved by the agent.

Full-college load testing has not been run: Vercel's official policy requires
Enterprise access or prior agreement. No paid upgrade was purchased.
`verification/capacity-plan.md` defines isolated staging, workload, stop conditions,
proposed gates and cleanup. The earlier 60-read baseline is not scale certification.

## Source hosting and read baseline — 30 October 2026

Private repository created under the user-selected account: `shahid-afrid/campusbridge-ai`.
CI supports push, pull request and manual verification without production secrets.
Hosted checks PASS for code commit `2f28877`: 14 web/PostgreSQL tests, nine
compiled-flow tests, optimized build/type checks and dependency audit.
Run: https://github.com/shahid-afrid/campusbridge-ai/actions/runs/41099415924
Evidence: `verification/github-ci.json`. No production credentials are stored in CI.
Bounded production reads passed: 60 measured requests, concurrency 1/3/5,
zero unexpected errors, p95 490/563/593 ms. Both synthetic accounts removed.
See `verification/read-load-report.md` and `verification/read-load.json`.
Production app remains v0.6.0 and UiPath v0.4.1; no new deployment was needed.
Updated source archive: `deliverables/CampusBridgeAI_Complete_Source_0.6.0_CI.zip`.

## Reliability release — 30 October 2026 — web v0.6.0 / UiPath v0.4.1

All five issues from the broader review are addressed. Supabase Cron checks saved jobs every
minute through a time-bound authenticated recovery endpoint. Dispatch claims are atomic, have
five-minute leases and a three-dispatch budget; expired/exhausted runs become retryable errors.
Replaying an undispatched submission can safely schedule its existing run again.

FAQ follow-ups now enter the approved department's staff queue in a single transaction, with
duplicate protection and ownership checks. Direct message inserts are revoked. Clarification
retains a bounded original request, previous reply, question asked and the complete latest reply
(up to 2,000 characters) within the classifier's 4,000-character limit. After the automated
attempt limit, the case goes to staff instead of trapping the student.

Conversations use timestamp-and-ID cursor pagination, load recent replies first and fetch new
replies incrementally. Earlier history remains reachable, including identical timestamps.
Workflow evidence shares the conversation fetch; polling slows outside processing and stops
for closed tickets. CI paths include UiPath artefacts and the nine compiled-flow tests.
GitHub connection and hosted CI were completed in the checkpoint above.

Production deployment: `dpl_BWKQYVh56ohGFe6x1qLW4Vduds9x` READY at the existing URL.
Three new migrations are applied, bringing the migration count to eight. Recovery credentials
are derived and held in Vault; pg_net queues short-lived signatures, never the signing key.
No signup, OTP, SMTP or staff-role configuration changed. UiPath remains the active v0.4.1.

Validation: 14 web/PostgreSQL tests and nine compiled-flow tests PASS; optimized build and
TypeScript PASS. Seven new production reliability checks PASS, including unattended Cron
recovery in approximately 52 seconds, duplicate-safe follow-up routing, 209 reachable messages,
new-reply polling, privacy and clarification context. Three existing helpdesk paths and ten
opportunity checks PASS. Synthetic accounts and records cleaned up. Desktop/390px phone review
loaded all 210 synthetic UI messages and verified the staff follow-up control. HTTP/security
rejection checks PASS; production dependency audit reports zero known vulnerabilities.

Evidence: `verification/production-reliability.json`, `verification/reliability-ui/`,
`verification/reliability-release.md`. Latest editable source: `deliverables/CampusBridgeAI_Complete_Source_0.6.0.zip`.

## Callback and failure-path hardening — 29 October 2026 — UiPath v0.4.1

The 18-node / 20-edge workflow preserves the bound ticket ID when opportunity metadata is
invalid, saves an actionable automation error, and supports the existing student retry path.
Prerequisite category and department display label now agree. Managed callback delivery has
an explicit error branch and two bounded retries. The final node checks the callback body's
acknowledgment: applied/duplicate means saved; stale remains stale; errors or unknown responses
mean failed/unconfirmed. A Successful UiPath execution alone does not imply delivery succeeded.

CampusBridgeAI-Pilot v0.4.1 is Active. Deployment key `fd60b1c8-67a0-4f63-8145-d9195a9d31b9`;
existing install key retained. Web remains v0.5.0 at the same URL. No schema, auth, SMTP or UI
changes were needed. Local checks: native compile/format/validation, nine compiled-flow tests
and 12 web/PostgreSQL tests PASS. Existing production FAQ/staff/clarification and ten opportunity
journey checks PASS on this version. See `verification/flow-recovery.json` for isolated live
failure/retry/replay checks and actual UiPath job outputs.

## Opportunity completion — 29 October 2026 — web v0.5.0 / UiPath v0.4.0

Live production now includes **Action plans**: one clearly labelled synthetic scholarship-readiness
case, four persistent steps, student-reported progress, and a blocked prerequisite linked to one
existing helpdesk ticket. Repeated/concurrent requests reuse the same blocker ticket. Authorized
staff replies appear beside the saved step; they do not automatically complete it.

Source deadlines, review expiry, publication and saved version are enforced in PostgreSQL.
RLS protects student plans. Prerequisite department context comes from the database, passes through
the protected UiPath webhook, and is enforced again when the signed result is completed.
The 16-node Maestro Automate flow adds `applyGoalContext`; existing FAQ/routing/clarification and
failure/callback paths remain. Ticket pages show actual saved/dispatched/completed timestamps.

Deployment `dpl_D4wyqFoJjEiGAiKpqNY3UJmoqGdR` READY at the existing URL.
UiPath CampusBridgeAI-Pilot 0.4.0 Active; deployment key `766a5b68-35dd-4c3a-a7b2-49babc4deb40`.
Migration `20261029134338_opportunity_completion.sql` applied with the Supabase CLI; migration
history retained. No auth or SMTP configuration changed.

Checks: 12 web/PostgreSQL tests, six compiled-flow script tests, native flow validation, TypeScript
and optimized build PASS. Ten production opportunity journey assertions PASS with actual UiPath
execution and guarded synthetic-account cleanup. Production HTTP/security rejection checks PASS.
Desktop/phone visual evidence uses a read-only synthetic fixture proxy.

See `web/DEMO_RUNBOOK.md`, `verification/production-opportunity-workflow.json` and
`verification/opportunity-completion/`. This is a functional demonstration, not a verified scholarship,
official document service, application submission, specialist chatbot or adopted college deployment.

## Academic UI release — 23 October 2026 — web v0.4.0

Academic/professional redesign requested by the user, using all five named design skills.
User-supplied RGMCET crest and garden photo now appear on landing/login; shared brand,
self-hosted Fraunces/Source Sans 3 (OFL licenses included), green/ivory tokens and quieter
workspace styling cover dashboard, asking, tickets, conversations, staff and admin.
Responsive navigation supports Escape and focus return. Native FAQ disclosures, visible
focus, 44px controls and reduced-motion CSS are present. Pilot disclosure retained.

Live: https://campusbridge-ai-snowy.vercel.app . Vercel deployment
`dpl_HamHtMxUc73xr32GtTDmSeXFsjeN` READY, aliased to existing production URL.
UiPath remains v0.3.0. No database, auth API, SMTP or workflow changes.
Deployment staging now includes public assets/fonts, required by the new local font imports.

Validation: 10 existing tests PASS; typecheck and optimized build PASS; landing source
taste-skill lint 0 FAIL/0 WARN. CUA browser review at 1440/768/390, actual font/image
rendering, FAQ expansion, signup/password visibility/recovery entry, mobile navigation,
Escape/focus return, question suggestions, search and status filtering. Workspace visuals
used a read-only local synthetic fixture proxy, never real student records. Full taste-skill
browser inspector was not run; browser verification used the available CUA surface.
Live public page/login/assets and existing HTTP/security rejection checks PASS.
No new OTP emails, real ticket submissions or UiPath executions were triggered by this UI check.
Evidence: `verification/ui-academic/`. Not a full accessibility audit or new demand validation.

The historical notes below retain previous checkpoints; this section supersedes UI/version details.

Updated: 22 October 2026, India time.

## Latest checkpoint — persistent app integration verified

### Auth update — web v0.3.1

### Password reset follow-up — web v0.3.2

### Recovery email delivery follow-up — web v0.3.3 — RESOLVED

User did not receive a fresh recovery code. Vercel runtime logged recovery send
failures. One controlled Auth recovery request for the sole confirmed non-test
college account returned HTTP429, code `over_email_send_rate_limit`; no email was
sent. A deliberately unknown random college address returned accepted, confirming
why the app must keep a uniform public recovery response. Provider error code/status
are now logged without email/OTP/password data. Public response explicitly makes
delivery conditional and mentions delivery limits; resend uses generic 429/503 errors.
Ten tests/build pass. Five-minute OTP expiry and one-minute resend interval unchanged.

Email quota change COMPLETE: user saved100 emails/hour in the verified project's
Auth → Rate limits dashboard. Initial request was60/hour; user chose100/hour.
CLI2.121.0 reports `auth.rate_limit.email_sent` UNMANAGED, so config push cannot
change it. Supabase connector log query denied permission, browser control disabled.
Do not claim the prior quota was2 or30 based on defaults. An immediate retry after
the initial change still returned429; a later controlled recovery request was
accepted. User then confirmed the fresh code arrived, reset opened the dashboard,
and sign-in/sign-out worked with the new password. User-confirmed saved quota100/hour.
Evidence: `verification/recovery-delivery-incident.json` and
`verification/auth-inbox-verification.json`. No further email requests are needed.

User confirmed recovery email arrived and the app displayed the password-change
success message, but a later manual sign-in returned 401. Fresh isolated live tests
confirmed that reset updates the password and the new password signs in; the precise
cause of the user's manual mismatch is not established. Do not claim their password
was incorrect or that autofill was proven responsible. Updated reset to verify the
new password with signInWithPassword, issue a fresh normal HttpOnly session after
revoking recovery sessions, and open the dashboard immediately. Added Show password
checkbox for login/signup/reset. OTP expiry, purpose binding and one-time checks
remain unchanged. Updated live regression asserts the new session can load the user.

User also asked whether SMTP was UiPath. Corrected explicitly: Supabase Auth
generates/verifies OTPs and Gmail SMTP delivers them; UiPath runs the helpdesk agent
and department routing. Original challenge PDF was re-read: it requires the Maestro
helpdesk workflow and AI agent, and does not mandate UiPath SMTP for account OTPs.
No UiPath workflow/mail connector changes were made in this auth fix.

User requested only `@rgmcet.edu.in` student accounts and five-minute OTPs for
signup/password recovery. Implemented/deployed signup verification, resend,
forgot/reset-password forms and strict server validation. Supabase's OTP expiry
is 300 seconds, length6, confirmations required. Fourth migration
`20261022092148_college_email_signup_hook.sql` is LIVE and migration history repaired.
Private, security-invoker before-user-created hook rejects other domains, including
direct Auth API signup. Authenticated app routes check the user's domain too.

Nine local tests/build pass. Live OTP tests passed wrong/reused/wrong-purpose codes,
signup confirmation/HttpOnly session, recovery password replacement, old-password
denial and a guarded six-minute-old synthetic token rejection. Fixtures signed out
and removed. Evidence `verification/auth-otp-verification.json`; these tests use
admin-generated tokens and do NOT send email.

Email sender CONFIGURED: user requested help configuring a provider. Configured
Gmail SMTP (smtp.gmail.com:465) from the intended project Gmail. User generated the
Google app password and saved it privately in `.local/smtp.env`, then replied saved.
`web/scripts/configure-smtp.mjs` successfully applied SMTP and both OTP templates.
Google TLS certificate and SMTP authentication tests PASS; evidence
`verification/smtp-verification.json`. No test email was sent by that transport test.
User confirmed signup OTP arrived and verified in their own college inbox through
the live app. Requested a final Forgot password → email OTP → new password → sign-in
check; response is pending. Evidence `verification/auth-inbox-verification.json`.
Never substitute
admin-generated token tests or SMTP authentication for inbox delivery confirmation.

Current flow remains v0.3.0; only web/auth changed. Complete source delivery is
v0.3.1; Vercel app keeps the existing production alias.

This section supersedes the historical notes below. Next.js 16.4.2 / React 19.3.1
app in `web/` is built, with student Auth, own tickets/conversations, a department
staff queue/replies and admin sample-article review. Server-only HttpOnly sessions;
database roles never come from user metadata. All three migrations are LIVE and
remote migration history matches local files. Supabase CLI authorization succeeded.

UiPath v0.3.0 is Active in the existing CampusBridgeAI-Pilot deployment. Current
deployment key `e9729724-bf1a-4898-bd12-7e11533aac54`; install key remains
`76414cad-ec4d-4137-af44-4437a6b99434`. Process key
`CampusBridgeAI.Flow.CampusHelpdesk:0.3.0`; release and folder keys below unchanged.
Source compile and flow validation are clean. Manual two-field regression passed.

The fixed Supabase Edge endpoint `/functions/v1/campusbridge-result` is deployed.
Run-bound HMAC, bounded shared contract and service-only completion prevent forged,
duplicate or stale callbacks. Published DB articles supply the answer text.
`verification/live-workflow.json` proves actual app submission → UiPath → callback
→ saved FAQ answer, fees routing, staff reply visible to student and clarification.
All fixtures were removed. Real Auth/isolation/HTTP security tests also passed.

Security advisors now show only four intentionally authenticated, authorization-
checked ticket/article RPCs; the setup-created anonymous RLS helper grant was
revoked. Nine Node/PostgreSQL tests plus five flow parser tests pass. The user
signed up a real student account and verified their college email. No staff/admin
memberships were automatically assigned.

Hosting: user chose Vercel. CLI sign-in VERIFIED for intended account
`shaikmahammadshahidafrid@gmail.com`, team `shahid-afrids-projects-470a8506` (Hobby).
Created project `campusbridge-ai` (`prj_68QNpkV6YDW6ZW49FFjT5IpNChH1`), root `web`.
Minimal source staging is `.local/vercel-deploy`; encrypted production environment
configured. Public alias: https://campusbridge-ai-snowy.vercel.app . Deployment
`dpl_34mus5wtWtzTKXt4xQJzkW15m5tx` is READY. APP_URL and Supabase Auth Site URL/
redirect allowlist match that alias. Public HTTPS Auth/isolation/security tests and
all three workflow cases PASS; see `verification/production-workflow.json`. Accounts
were signed out and removed. Default email signup delivery has not been tested.
Browser control currently says disabled in Work settings;
no fresh authenticated browser screenshot has been captured. Local server port3000.

Known pilot limits: labelled sample policy/tester departments; no external staff
notification, attachment collection, recovery worker, password-reset UI, or account
export/deletion UI. UI polls every4–5s; publication exists but no browser Realtime.
The public tester pilot is verified at the API/workflow level; do not claim an
official production college service. GitHub remains unconnected; CI is supplied.

## Historical checkpoints (superseded where different)

## Current working milestone

`CampusBridgeAI/CampusHelpdesk` is a real Maestro Automate project, built with an inline low-code autonomous AI classifier. Four cloud runs passed: sample certificate answer, fees referral preparation, clarification, and input rejection. Evidence and assertions: `verification/verify-evidence.ps1` and `verification/verification-summary.json`.

Current deliveries: `deliverables/CampusBridgeAI_0.2.0.zip` (native solution package) and `deliverables/CampusBridgeAI_Source_0.2.0.zip` (editable source plus evidence). Version 0.1.0 remains an earlier snapshot.

## Latest completed work — 22 October

The flow now has both a manual trigger and an HTTP Webhook entry point. A shared normalization step parses the raw `request_body`, permits only the two expected inputs, and sends malformed, oversized or invalid data to validation failure before AI runs. The source is `CampusBridgeAI/CampusHelpdesk/.flow-sdk/CampusHelpdesk.flow.ts`; connection labels resolve through its SDK `bindings.json`.

Four local parser tests pass. UiPath source check/compile/validation are clean. The solution was packaged, published and deployed as `CampusBridgeAI-Pilot` version `0.2.0` under the intended user's personal workspace, linking the existing connection.

External HTTP authentication and execution are VERIFIED: missing header returned 401; a POST with the configured header returned 200 and started instance `39ea09a2-4450-4b7d-8c9b-f558df3ac5f5`. It completed in 12.907 seconds with the sample bonafide answer, preserving `CB-TEST-001`. See `verification/webhook-verification.json`. The 200 acknowledgement alone was not treated as completion.

Manual execution also passed after the change: instance `dc1df287-da17-4f97-9ec5-ec7b1aba0247` returned the Fees Office referral for `CB-TEST-002`. Four local parser/security tests pass in `verification/webhook-input.test.mjs`.

Deployment key: `76414cad-ec4d-4137-af44-4437a6b99434`; release key: `ac3bfc90-db87-4309-9ee3-ab7447a5311f`; deployed folder key: `fe57e3e2-6dc4-4059-b0a2-ab02f8611aa0`. Reuse/upgrade this deployment; do not create another pilot folder on subsequent changes. The release's Flow process key is `CampusBridgeAI.Flow.CampusHelpdesk:0.2.0`, not the release GUID. `flow process run` needs the versioned process key plus `--release-key`.

Studio Web: https://cloud.uipath.com/rgmcefnxyxfz/studio_/designer/2d225853-e4b6-4543-8d8a-c793e5ccb3a4?solutionId=4a8a1da2-e5a2-4108-94da-08df29c8dd4b

## Account and tools

The intended UiPath identity AND intended Chrome profile are `shaikmahammadshahidafrid@gmail.com`. Browser profile display name: Shaik Mahammad. In the most recent browser inventory its id was `3`, extension instance `7fa3b1ce-7916-4c66-be3f-6a0ff497eb34`. Verify a fresh inventory rather than assuming these IDs never change. The other Chrome profile (Shahid Afrid / shahidafrid206) is not the project account. Binding an existing tab in the correct profile and using its `goto` worked; creating a tab once landed in the wrong profile.

Current bundled launcher is `C:/Program Files/UiPathPlatform/Studio/26.0.204-cloud.25540/cli/uip.cmd`. Prefer standalone `C:/Users/shahi/AppData/Roaming/npm/uip.cmd` for Integration Service and deployment: bundled CLI refuses installing additional tools. The standalone CLI updated to 1.204.0, with Integration Service, Orchestrator and Maestro tools available. Login was verified in DefaultTenant on 22 October.

## Webhook state and exact next work

A `CampusBridge AI` connection exists in the intended user's personal workspace. Connection ID: `41357306-b38d-46a4-bb5e-bc2e6a5e6253`. Folder key: `af75e5d6-0a32-4c53-b9fc-2c800d70e891`. Connector key: `uipath-http-webhook`. Element instance: `815235`. Header key: `x-campusbridge-secret`. A locally generated 256-bit secret is stored in `.local/campusbridge-webhook-secret.txt` outside the project and outside delivery ZIPs; do not print or include it in deliverables. The connection list reports Enabled/default and ping passed.

External webhook execution is now proven as recorded above. Discovery: the enriched node definition is saved in `verification/webhook-node-definition.json`. Its operation is `GENERIC` and object name `HTTP_WEBHOOK`. There are no required event parameters; output fields are `request_body` (string) and `request_headers` (string). No BYOA is required. The old failed lookup using operation `http-webhook` remains in `verification/webhook-trigger-objects.json` for history; it is superseded. Do not recreate the connection.

The CLI-generated authorization URL rendered blank. Navigating Home → product launcher → More → Integration Service → HTTP Webhook → Connect to HTTP Webhook opened a working form in the correct profile. Header authentication and No challenge were selected. The authorization popup closed automatically after success.

Next: implement the secure result callback and Next.js/Supabase student/staff UI. The Supabase project and initial database are now live (see database milestone below); the public app has not been scaffolded. Never put webhook credentials in browser code. Preserve the original handoff's integration-first sequence.

Private development files: `.local/webhook-config.json` contains the actual endpoint; `.local/webhook-variables.json` contains raw workflow variables including received headers and must never be included in deliverables or public commits. Safe selected evidence lives in `verification/webhook-verification.json`.

## Limits to report honestly

All answers are labelled sample policy. A `referral_prepared` result only chooses a department; staff have not been notified. The database is now live, but there is no app, staff inbox, callback or deployed website yet. Error handlers exist but were not forced in a cloud run. Do not label Phase 1 complete until external trigger and result delivery are proven.

## Supabase setup checkpoint

User requested help creating a new Supabase project. Opened Supabase dashboard in correct Chrome profile. Authentication is still pending; user is completing sign-in/account recovery. No Supabase project has been created and no database credentials were collected. Resume from the existing Supabase tab, do not restart account setup.


Supabase update: verified signed-in email matches intended account. Created FREE organization CampusBridge AI, slug yalvslrwhmlxbybwzwhz. Project creation form prepared with name CampusBridge AI, Asia-Pacific region, Data API enabled, automatic table exposure disabled, automatic RLS enabled. Awaiting user to enter/save database password and submit Create new project (credential handoff). Existing tab 552643293 in Chrome browser 3. No database project exists yet. Screenshot: verification/supabase-project-ready.png.


## Database milestone — 22 October 2026

User completed project creation. Project gkaxpmburwzzxvxygmzg is Healthy, Free plan, Singapore (ap-southeast-1), under CampusBridge AI organization yalvslrwhmlxbybwzwhz. Applied supabase/migrations/20261022000100_campusbridge.sql through dashboard. Eight application tables have RLS; eight demo departments and two labelled sample FAQs; tickets/messages added to Realtime. Live SQL access tests passed using synthetic student/staff identities and anonymous role: owner isolation, department isolation, valid ticket/message writes, rejected ownership/status/role/membership forgery, staff impersonation and anonymous access. Fixture transaction rolled back, independently verified zero tickets and zero synthetic auth users remain. No real student/staff/admin users created. Evidence in verification/supabase-verification.json and matching screenshots/text. Before CLI/GitHub migration deployment, reconcile history as described in supabase/README.md. App, callback, staff state updates and browser Realtime verification remain next. Database changes are separate from the earlier v0.2.0 workflow source ZIP.
