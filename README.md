<div align="center">

# CampusBridge AI

### College support, connected to a clear next step.

A student support and opportunity-readiness pilot built around a real, persistent workflow.<br/>
Students ask, UiPath routes, and the result returns to the same conversation.

[![CampusBridge checks](https://github.com/shahid-afrid/campusbridge-ai/actions/workflows/web-ci.yml/badge.svg?branch=main)](https://github.com/shahid-afrid/campusbridge-ai/actions/workflows/web-ci.yml)
![Web release](https://img.shields.io/badge/web-v0.6.0-166534?style=flat-square)
![UiPath solution](https://img.shields.io/badge/UiPath%20solution-v1.0.1-FA4616?style=flat-square)
![Project stage](https://img.shields.io/badge/stage-working_pilot-64748B?style=flat-square)

**[Explore the application](https://campusbridge-ai-snowy.vercel.app)** ·
**[Demo walkthrough](web/DEMO_RUNBOOK.md)** ·
**[Workflow source](CampusBridgeAI/CampusHelpdesk/.flow-sdk/CampusHelpdesk.flow.ts)** ·
**[Test evidence](verification/reliability-release.md)**

</div>

<table align="center">
  <tr>
    <td align="center"><strong>18</strong><br/><sub>Maestro nodes</sub></td>
    <td align="center"><strong>3</strong><br/><sub>live request outcomes</sub></td>
    <td align="center"><strong>51 sec</strong><br/><sub>synthetic recovery check</sub></td>
    <td align="center"><strong>209</strong><br/><sub>messages verified across pages</sub></td>
  </tr>
</table>

<div align="center">

**[The problem](#why-campusbridge)** &nbsp; · &nbsp;
**[Student journey](#the-student-journey)** &nbsp; · &nbsp;
**[Architecture](#how-a-request-moves)** &nbsp; · &nbsp;
**[Verification](#verification-you-can-inspect)** &nbsp; · &nbsp;
**[Run locally](#run-locally)**

</div>

---

## Why CampusBridge

A student needs a certificate before an application deadline. They have a question,
a missing prerequisite, and several possible offices to contact. CampusBridge
connects that question to guidance or department review, keeps the response with
the request, and lets the student continue their preparation.

Built for **Automate Campus Quest, Challenge 3 — College Helpdesk**, the project
combines a deployed student interface with real UiPath execution, persistent
conversations, and recovery for interrupted work.

> **Pilot scope** · Independent project using sample policies, synthetic opportunity
> data, and invited testers. Student preparation progress is self-reported.
> College adoption and official outcomes require institutional validation.

## The student journey

| Step | What happens |
| :--- | :--- |
| **01 · Prepare** | Save the four-step scholarship-readiness demonstration plan. |
| **02 · Ask** | Raise a question directly or connect a support request to a blocked prerequisite. |
| **03 · Route** | Maestro classifies the question and prepares guidance, clarification, or department review. |
| **04 · Respond** | An authorized department tester replies in the persistent conversation. |
| **05 · Continue** | Read the response, return to the plan, and update preparation progress. |

The deployed pilot accepts verified **`@rgmcet.edu.in`** accounts. Staff access is
assigned by the operator to approved department testers.
Reviewers can run the automated checks locally using the commands below.

## Built for the whole support loop

| Student experience | Staff and operations |
| :--- | :--- |
| College-domain signup and password recovery | Department-scoped staff queues |
| Six-digit email codes with five-minute expiry | Authorized replies and article review |
| Automatic answers from published sample guidance | Validated AI classification and routing |
| Follow-up questions that retain conversation context | Duplicate-safe completion and staff escalation |
| Saved action plans and linked support blockers | Scheduled recovery of queued dispatches |
| Paginated conversations and recorded workflow timestamps | Explicit callback acknowledgment and bounded retries |

## Inside the UiPath workflow

**18 nodes · 20 connections · One typed inline AI agent**

The workflow validates incoming questions, interprets student intent, selects an
approved outcome, and sends the result back to the student's saved request.
Every branch has an explicit outcome, including inference and delivery failures.

| Design choice | Engineering purpose |
| :--- | :--- |
| **Validation before inference** | Reject malformed input before spending agent credits. |
| **Typed, allowlisted output** | Keep classification within supported categories and departments. |
| **Published guidance lookup** | Load approved answer text from the database. |
| **Trusted prerequisite context** | Preserve the approved department for an action-plan blocker. |
| **Run-bound HMAC callback** | Bind result delivery to its saved automation run. |
| **Acknowledgment checking** | Distinguish applied, duplicate, stale, and failed delivery. |
| **Explicit error branches** | Capture inference, output-contract, and callback failures. |
| **Bounded recovery** | Use atomic claims, five-minute dispatch leases, and a three-dispatch budget. |

Runs end after answering, requesting clarification, or routing to staff. Later
student replies can start a fresh run. Repeated clarification and FAQ follow-ups
can escalate to staff review.

<details>
<summary><strong>Explore the workflow implementation</strong></summary>

- Editable flow definition and inline-agent wiring. [TypeScript source](CampusBridgeAI/CampusHelpdesk/.flow-sdk/CampusHelpdesk.flow.ts)
- Compiled designer artifact. [Maestro flow](CampusBridgeAI/CampusHelpdesk/CampusHelpdesk.flow)
- Native solution and project structure. [UiPath workspace](CampusBridgeAI/)
- Invalid context, retry, duplicate delivery, and rejected callback evidence. [Failure-path verification](verification/flow-recovery.json)
- Tests that exercise compiled workflow scripts. [Compiled-flow tests](verification/webhook-input.test.mjs)

</details>

## How a request moves

```mermaid
flowchart LR
    Student[Student] --> Portal[CampusBridge portal]
    Portal --> Auth[(Supabase Auth<br/>college email OTP)]
    Portal --> Store[(PostgreSQL<br/>tickets and replies)]
    Portal -->|Protected request| Hook[UiPath HTTP webhook]
    Hook --> Check[Validate input]
    Check --> Agent[Typed inline AI agent]
    Agent --> Decision{Verified outcome}
    Decision --> FAQ[Published sample guidance]
    Decision --> Clarify[Ask for missing detail]
    Decision --> Staff[Prepare department review]
    FAQ --> Callback[Signed result callback]
    Clarify --> Callback
    Staff --> Callback
    Callback -->|Run-bound verification| Store
    Store -->|Authorized conversation| Portal
    Cron[Supabase Cron] --> Recovery[Bounded dispatch recovery]
    Recovery --> Hook

    classDef people fill:#f4efe4,stroke:#a98543,color:#182d3a,stroke-width:1.5px
    classDef web fill:#e8f1ed,stroke:#47755f,color:#183629,stroke-width:1.5px
    classDef data fill:#edf0f4,stroke:#64758b,color:#172433,stroke-width:1.5px
    classDef flow fill:#fff3e7,stroke:#b85a36,color:#452315,stroke-width:1.5px
    class Student people
    class Portal,Auth,Store web
    class Hook,Check,Agent,Decision,FAQ,Clarify,Staff,Callback,Recovery flow
    class Cron data
```

Every completed path returns to the saved request. A callback is checked against
its run before the database applies the result; failed dispatches have a bounded,
scheduled recovery path.

| Layer | Technology and responsibility |
| :--- | :--- |
| **Interface** | Next.js 16, React 19, TypeScript, academic visual design |
| **Automation** | UiPath Maestro Automate, inline AI agent, protected HTTP webhook |
| **Identity and data** | Supabase Auth, PostgreSQL, row-level security, transactional functions |
| **Result delivery** | Supabase Edge Function, run-bound signatures, acknowledgment checks |
| **Authentication email** | Gmail SMTP configured through Supabase Auth |
| **Delivery pipeline** | GitHub Actions checks and Vercel Git deployments |

## Verification you can inspect

**Recorded release evidence** · Web v0.6.0 / UiPath solution v1.0.1

| Verification | Recorded outcome | Evidence |
| :--- | :--- | :--- |
| **Automated checks** | 14 web/PostgreSQL tests and nine compiled-flow tests passed | [CI record](verification/github-ci.json) |
| **Helpdesk integration** | FAQ, department routing, staff reply, and clarification passed | [Production cases](verification/production-workflow.json) |
| **Opportunity journey** | Ten saved-plan and blocker checks passed | [Journey cases](verification/production-opportunity-workflow.json) |
| **Recovery and conversations** | Seven checks passed, including unattended recovery in about 51 seconds and 209 reachable messages | [Reliability cases](verification/production-reliability.json) |
| **Failure handling** | Invalid context, retry, duplicate acknowledgment, and rejected callback verified | [Flow recovery](verification/flow-recovery.json) |
| **Authenticated reads** | 60 measured reads at concurrency 1/3/5, zero unexpected errors, p95 490–593 ms | [Method and results](verification/read-load-report.md) |
| **Email journeys** | User confirmed signup verification, password reset, and subsequent sign-in | [Inbox verification](verification/auth-inbox-verification.json) |
| **Git deployment** | Production Git deployment and HTTP/security checks passed | [Deployment record](verification/github-ci.json) |

Live integration checks use isolated synthetic identities and clean up dependent
records. Timing measurements cover the recorded test environment and include
network/TLS costs. College-scale capacity validation remains a separate milestone.

## Run locally

Use **Node.js 22.18 or newer**. CI uses Node 24.

```powershell
git clone https://github.com/shahid-afrid/campusbridge-ai.git
cd campusbridge-ai/web
npm ci --ignore-scripts
Copy-Item .env.example .env.local
```

Populate `.env.local` with your own Supabase credentials, protected UiPath webhook,
and callback signing secret. Set up a separate Supabase project and UiPath
deployment using the linked setup guides. Keep credentials in local or hosting
secret stores.

```powershell
npm test
node --test ../verification/webhook-input.test.mjs
npm run build
npm audit --audit-level=high
npm run dev
```

The automated suite runs without production credentials. End-to-end application
use requires configured Supabase and UiPath services. Operator-run live tests
may consume provider credits.

**Setup guides** · [Web application](web/README.md) · [Database and Auth](supabase/README.md)

<details>
<summary><strong>Security and deployment details</strong></summary>

- Student ownership and department access are enforced through server authorization,
  row-level security, and transactional database functions.
- Signup metadata cannot grant privileged roles. Staff memberships are operator-managed.
- Server credentials stay outside browser code. Signed callbacks are scoped to saved runs.
- Vercel deploys from `main`, with `web` as the project root. Its build command
  independently runs tests and the dependency audit before building.
- Supabase migrations and UiPath publication are explicit operator actions.
- Authentication templates and Gmail SMTP are configured in Supabase Auth.
  A dedicated transactional sender is a broader-rollout milestone.

</details>

## Repository map

```text
campusbridge-ai/
├── CampusBridgeAI/    Native UiPath solution, flow source, and agent configuration
├── web/               Student portal, staff workspace, server routes, and tests
├── supabase/          Migrations, authorization, callbacks, and SQL tests
├── verification/      Recorded integration, recovery, and deployment evidence
├── .github/workflows/ Automated checks
└── PROJECT_STATUS.md  Release checkpoints and implementation history
```

## Next milestones

- [ ] Validate sample guidance with college-approved sources and department owners.
- [ ] Run a consented student pilot and measure blockers resolved and response times.
- [ ] Add account retention, export, and deletion workflows.
- [ ] Introduce a dedicated transactional email sender.
- [ ] Execute provider-approved capacity tests in isolated staging.

The current pilot includes one synthetic opportunity and four preparation steps.
Attachments, external staff notifications, ERP integration, document issuance,
portal submission, and a specialist chatbot remain future scope.

**Further reading** · [Demo walkthrough](web/DEMO_RUNBOOK.md) ·
[Capacity plan](verification/capacity-plan.md) · [Implementation history](PROJECT_STATUS.md)

**Project participation** · [Contributing](CONTRIBUTING.md) ·
[Security reporting](SECURITY.md)

---

<div align="center">

Built by **[Shaik Mahammad Shahid Afrid](https://github.com/shahid-afrid)**

UiPath orchestration · Full-stack development · Secure workflow integration

</div>
