# CampusBridge AI

**From a student's blocked task to a tracked next step.**

An independent campus-support pilot built with **UiPath Maestro Automate,
Next.js and Supabase**. CampusBridge connects student questions and preparation
checklists to approved guidance, department review and persistent conversations.
The engineering focus is reliable execution: a decision matters when the right
student can see the saved result and recover when delivery fails.

[Live application](https://campusbridge-ai-snowy.vercel.app) ·
[Three-minute demo](web/DEMO_RUNBOOK.md) ·
[Verification evidence](verification/reliability-release.md) ·
[Release status](PROJECT_STATUS.md)

**Current release:** web **v0.6.0**, UiPath **v0.4.1**. This is a sample-data pilot,
not an official RGMCET service or a claim of college adoption. The repository is
private; reviewers need access to inspect source and GitHub Actions.

## The working journey

A student preparing for an opportunity can get blocked by a prerequisite such as
a certificate. CampusBridge ties that preparation step to a support case, routes
it and keeps the response with the student's saved plan.

1. Open the labelled scholarship-readiness demonstration and save its four-step plan.
2. Mark a prerequisite as blocked and raise a linked support request.
3. UiPath classifies the request into approved categories. The application returns
   a published sample-policy answer, requests clarification or prepares staff review.
4. An authorized staff tester replies in the same conversation.
5. The student reads the reply and updates their preparation progress.

The opportunity and deadline are synthetic. Progress is **student-reported**;
it does not represent scholarship submission, document issuance or official approval.

![CampusBridge opportunity preparation journey](verification/opportunity-completion/desktop.png)

*Read-only synthetic UI fixture; no real student record is shown.*

## Implemented capabilities

| Capability | Current behavior |
|---|---|
| College accounts | Exact `@rgmcet.edu.in` domain, verified signup and recovery with six-digit, five-minute OTPs |
| Student support | Saved tickets, approved sample FAQ answers, clarification and department queues |
| Human review | Authorized staff replies and administrator article review; signup metadata cannot grant roles |
| Opportunity preparation | One demonstration opportunity, four saved steps, linked blockers and version checks |
| Conversations | Recent replies first, cursor pagination and incremental polling |
| Recovery | Scheduled dispatch checks, atomic claims, bounded retries and visible recoverable errors |
| Result delivery | Run-bound signed callbacks, duplicate/stale rejection and explicit save acknowledgment |

Authentication email uses Gmail SMTP configured in Supabase Auth. **UiPath handles
request automation and classification; it is not the OTP mail sender.**

## Architecture

```mermaid
flowchart TD
    User[Student / authorized staff] --> Web[Next.js server routes]
    Web --> DB[Supabase Auth + PostgreSQL]
    Web -->|Protected webhook and saved run ID| Flow[UiPath Maestro Automate]
    Flow --> Agent[Typed inline AI classification]
    Agent --> Decision[Validated category and routing result]
    Decision -->|Run-bound signed callback| Edge[Supabase Edge Function]
    Edge -->|Transactional completion| DB
    DB -->|Authorized conversation reads| Web
    Cron[Supabase Cron] -->|Time-bound signed request| Recovery[Dispatch recovery endpoint]
    Recovery -->|Atomic claim and bounded dispatch| Flow
```

The browser never receives server credentials. Row-level security, transactional
functions and server authorization enforce ownership and department access.
AI output is allowlisted; it cannot grant roles, choose an arbitrary callback
destination or invent an approved article's answer text.

### UiPath engineering to inspect

The deployed flow has **18 nodes and 20 edges**. Editable TypeScript, the native
solution and inline agent configuration are in [CampusBridgeAI](CampusBridgeAI/).

- **Validate before inference:** malformed requests stop before consuming AI credits.
- **Constrain decisions:** typed classification is checked against supported categories and departments.
- **Verify delivery:** a successful UiPath execution alone does not prove a result was saved. The acknowledgment distinguishes applied, duplicate, stale and failed delivery.
- **Handle failure:** callback errors have an explicit error branch and two bounded retries. Invalid opportunity context retains the bound ticket ID so the failure can be saved correctly.
- **Recover saved work:** Cron checks queued dispatches each minute. Atomic claims, five-minute leases, a three-dispatch budget and a fifteen-minute run window limit duplicate and abandoned work.
- **Escalate to people:** repeated clarification and FAQ follow-ups can enter staff review instead of trapping the student in an automated loop.

These behaviors are covered by [compiled-flow tests](verification/webhook-input.test.mjs),
[actual failure-path evidence](verification/flow-recovery.json) and
[production recovery evidence](verification/production-reliability.json).

## Verified results

| Check | Recorded result | Evidence |
|---|---|---|
| Hosted CI | 14 web/PostgreSQL + nine compiled-flow tests, production build and dependency audit passed | [GitHub Actions](https://github.com/shahid-afrid/campusbridge-ai/actions/runs/41277564315) |
| Git deployment | Push to `main` triggered a production deployment; Vercel build gates and live HTTP/security checks passed | [CI and deployment evidence](verification/github-ci.json) |
| Helpdesk integration | FAQ, staff routing/reply and clarification through real Supabase Auth and UiPath | [Workflow results](verification/production-workflow.json) |
| Opportunity journey | Ten saved-plan and blocker workflow checks | [Journey results](verification/production-opportunity-workflow.json) |
| Failure handling | Invalid context, retry, duplicate acknowledgment and deliberately rejected callback | [Recovery results](verification/flow-recovery.json) |
| Reliability | Seven checks, including unattended recovery in about 52 seconds and 209 reachable messages | [Reliability results](verification/production-reliability.json) |
| Bounded reads | 60 requests at concurrency 1/3/5; zero unexpected errors; p95 490–593 ms | [Method and limits](verification/read-load-report.md) |
| Inbox verification | User-confirmed signup OTP, reset and subsequent successful sign-in/sign-out | [Inbox evidence](verification/auth-inbox-verification.json) |

Live scripts use isolated synthetic accounts and clean up dependent records.
Read timings include network/TLS time from one computer. They are **not a
full-college capacity test, availability SLA or measured student-impact claim**.

## Run and verify locally

Prerequisite: Node.js **22.18 or newer**; hosted CI uses Node 24.

```powershell
git clone https://github.com/shahid-afrid/campusbridge-ai.git
cd campusbridge-ai/web
npm ci --ignore-scripts
Copy-Item .env.example .env.local
```

Populate `.env.local` privately with your own Supabase credentials, protected
UiPath webhook and callback signing secret. See [web setup](web/README.md) and
[database setup](supabase/README.md) for migrations, Auth and callback configuration.
The example project URL identifies this pilot; it grants no database access.
Use a separate project for your own deployment.

```powershell
npm test
node --test ../verification/webhook-input.test.mjs
npm run build
npm audit --audit-level=high
npm run dev
```

Automated tests need no production credentials. Full live integration requires
configured Supabase and UiPath services; the app does not substitute simulated
AI when they are unavailable. Operator-run live scripts may consume provider credits.

## Repository guide

| Path | Contents |
|---|---|
| [web](web/) | Next.js application, authentication, server authorization and verification scripts |
| [CampusBridgeAI](CampusBridgeAI/) | Native UiPath solution, compiled flow, editable source and agent configuration |
| [supabase](supabase/) | Eight applied migrations, RLS, transactional functions, callback and SQL tests |
| [verification](verification/) | Selected test results and desktop/mobile screenshots |
| [.github/workflows](.github/workflows/) | Automated checks for relevant pushes and pull requests |
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | Release checkpoints and operator continuation details |

Credentials, auth caches, `.local`, `.env.local`, dependency folders and UiPath
user profiles are excluded from source delivery. The check workflow needs no
production credentials.

Vercel deploys from `main`, using `web` as its root. It independently runs the
same tests and audit before building; it does not wait for the separate GitHub
Actions run. Database migrations and UiPath publication remain explicit operator
actions. Web deployment does not automatically publish either service.

## Pilot boundaries and next validation

Before college use, replace sample policies with approved sources, confirm
department owners and response expectations, and run a consented student pilot.
Measure completed preparation steps, blockers resolved, first staff response time
and unresolved cases. No adoption, time-saving or placement figures are claimed.

Current limits include one synthetic opportunity, operator-managed roles, no
attachments, external staff notifications, ERP integration, document issuance,
portal submission or specialist chatbot. Retention/export/deletion flows, a
dedicated transactional sender and provider-approved capacity testing remain
launch work. See the [capacity validation plan](verification/capacity-plan.md).

Built by [shahid-afrid](https://github.com/shahid-afrid) as an independent project
demonstrating agent orchestration, secure workflow integration and failure recovery.
