# UiPath failure-path hardening — 29 October 2026

CampusBridgeAI-Pilot v0.4.1 Active. Deployment key: fd60b1c8-67a0-4f63-8145-d9195a9d31b9.
Web v0.5.0 and the production URL are unchanged. No auth, SMTP or database configuration changes.

The shipped package was inspected: 18 nodes, 20 edges, an explicit saveResult error branch,
and an acknowledgment checker. Native compile/format/validation report no flow diagnostics.
Nine compiled-flow tests and 12 existing web/PostgreSQL tests pass.

The recovery script checks actual UiPath OutputArguments, rather than inferring success from
the job's Successful execution state. It uses an isolated synthetic account and the existing
protected webhook. Invalid opportunity metadata must save a bound automation error; a normal
student retry must recover; replay must acknowledge duplicate without another message; an
invalid callback signature must produce failed/unconfirmed delivery without replacing a saved
answer. The completed run's results and job keys are in `flow-recovery.json`.

The initial verifier stopped waiting too early for the negative callback case. The actual
trace showed three HTTP attempts, two retry delays of about 30 seconds, then the new error
branch and failed delivery output. The verifier now allows the full retry budget.

Malformed/unrecognized responses, HTTP errors and stale acknowledgment are also covered by
compiled-node tests. Existing production FAQ, staff conversation, clarification and ten action-plan
journey checks pass on the upgraded flow. Synthetic fixtures are removed after each run.

Limits: the negative live case is a deliberately rejected callback, not an outage of Supabase
or the AI provider. During a genuine callback service outage, the saved request still needs
endpoint recovery and retry; this release does not introduce a background redelivery service.
