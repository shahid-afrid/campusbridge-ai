# CampusBridge AI — opportunity completion demonstration

Live: https://campusbridge-ai-snowy.vercel.app/opportunities

Web v0.6.0; UiPath CampusBridgeAI v0.4.1. Independent pilot; no college adoption or endorsement claimed.

## The story to demonstrate

“A student knows about an opportunity but cannot finish preparation because a college document is missing. CampusBridge preserves the next step, connects the blocker to support, and brings the student back to their plan.”

1. Sign in with your own verified college account. Open **Action plans**.
2. Open **Scholarship application readiness**, clearly labelled as a synthetic demonstration. Show its reviewed source version and fictional deadline.
3. Start the plan. Mark the brief done and the document step in progress. Refresh to demonstrate persistence.
4. On **Arrange the college document**, select **I’m blocked — ask for help**. Describe a demonstration issue without private documents. Save it.
5. Open the linked request. Show actual saved/dispatched/completed timestamps and its opportunity/step context. In Studio Web, show the live flow and the prerequisite routing step; do not describe this as BPMN or Action Center.
6. An authorized invited certificates tester replies through the existing staff workspace. Return to the plan: the reply/status is connected, but the checklist remains blocked until the student changes it.
7. Mark the preparation step done. Explain that this is self-reported preparation, not a verified application or issued certificate.

Keep the walkthrough focused on this one complete journey. Prepare the staff test account beforehand using existing administrator procedures. Do not promote an ordinary student account during a public demonstration.

## What UiPath actually does

Protected webhook → normalize and validate → typed AI classification → approved sample FAQ/department decision → apply approved prerequisite context → signed callback to a fixed Supabase Edge Function → persistent result.

The database supplies the opportunity context. The AI cannot select an arbitrary department for a prerequisite. The database also enforces this route at completion. HMAC verification, run binding, duplicate/stale callback handling, and existing retry behavior remain in place. This uses a Maestro Automate `.flow` with one inline agent, not a claimed network of specialist agents.

The hardened flow has 18 nodes and 20 connections. It checks the callback acknowledgment before reporting saved delivery, distinguishes stale attempts, and has an explicit callback-error branch with bounded retries. Invalid opportunity metadata keeps the ticket binding and produces a recoverable error. A Successful UiPath job can still report `delivery_status: failed`; use the checked result and persisted ticket status when presenting delivery outcomes. A full callback service outage still needs endpoint recovery and retry from the saved request.

Saved dispatches now have an independent minute-based recovery worker, bounded leases and
retry budgets. FAQ follow-ups enter staff review. Clarification keeps the original context;
the automated attempt limit falls back to staff. Long conversations load recent messages,
page through earlier replies and fetch new replies incrementally.

## Three-minute recruiter walkthrough

- **0:00–0:20:** Explain one student problem: preparation stalls because a college prerequisite is unresolved.
- **0:20–0:55:** Open the labelled demo action plan, save progress and raise a blocker.
- **0:55–1:30:** Show the UiPath flow, typed AI classification, approved routing and checked callback acknowledgment. Show the actual saved run timestamps.
- **1:30–1:55:** Show an authorized tester reply and the student resuming the checklist. Explain self-reported versus officially verified outcomes.
- **1:55–2:20:** Show a FAQ follow-up entering staff review and earlier replies loading in a long conversation.
- **2:20–2:45:** Show recorded recovery evidence: an undispatched request recovered unattended, duplicate-safe delivery and a rejected callback handled safely. Use captured evidence rather than waiting for a live failure during the presentation.
- **2:45–3:00:** State measured test results and pilot limits. Describe the next real-college validation step without inventing adoption or impact figures.

## Evidence to show a reviewer

- Private GitHub Actions run: https://github.com/shahid-afrid/campusbridge-ai/actions/runs/41099415924. All 23 tests, production build and dependency audit passed without production secrets in CI. Reviewers require repository access.
- `verification/read-load-report.md`: 60 authenticated reads at concurrency 1/3/5, zero unexpected errors and p95 490–593 ms. This is a bounded baseline, not a college-scale capacity claim.

- `verification/production-opportunity-workflow.json`: ten journey checks through real production APIs and UiPath, using isolated synthetic accounts, including withdrawn-plan discovery and read-only enforcement.
- `verification/production-workflow.json`: existing FAQ, personal request and clarification regression results.
- `supabase/tests/opportunities.sql`: ownership, direct-write rejection, source/version guards, duplicate blocker ticket and model-routing override checks in real PostgreSQL.
- `verification/webhook-input.test.mjs`: input and trusted prerequisite context tests against compiled flow scripts.
- `verification/flow-recovery.json`: actual UiPath outputs for invalid-context recovery, normal retry, duplicate acknowledgment and a deliberately rejected callback. No real student account or provider outage is used.
- `verification/production-reliability.json`: unattended Cron recovery, staff follow-ups, 200+ messages, privacy and context-preserving clarification on the live app.
- `verification/opportunity-completion/desktop.png` and `mobile.png`: read-only synthetic UI fixtures, not real student records.

These runs are functional evidence, not a production-scale benchmark or proof of student demand. Synthetic accounts and their dependent records are removed after each live test. No OTP emails are sent by these scripts.

## Honest current limits

One demonstration opportunity, four preparation steps, one support ticket per blocked step, existing staff conversations. No real scholarship recommendations, eligibility scoring, portal submissions, document issuance, ERP integration, student push reminders, autonomous approvals or specialist chatbot. Source changes require operator review; this release deliberately blocks changes to a plan whose version is stale. Source curation is operator-managed rather than a new administration interface.

Before a real college pilot: obtain approved opportunity sources and department owners, replace sample policies, agree on response expectations, and test with consenting students. Measure completed preparation steps, blockers resolved, time to first staff response and unresolved cases. Do not invent adoption or impact numbers.
