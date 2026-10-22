# CampusBridge AI — Phase 1 workflow

Built and tested with UiPath Maestro Automate. Version 0.3.0 now saves results to
the persistent app at https://campusbridge-ai-snowy.vercel.app through a fixed,
run-signed Supabase Edge callback. End-to-end production cases are recorded in
`../verification/production-workflow.json`; the app source is in `../web/`.
The earlier Phase 1 evidence below remains a historical checkpoint.

## What works

- Manual input and a protected HTTP webhook: `ticketId` and `studentQuestion`.
- Webhook requests must contain the configured secret header; malformed or oversized bodies are rejected before AI runs.
- Input validation before spending agent credits.
- Real UiPath inline AI agent with typed classification fields.
- Category/department mapping for exams, fees, certificates, hostels, placements, attendance, events and general support.
- Exact sample FAQ text for bonafide certificate and hostel maintenance procedures.
- Clarification for unclear questions, and referral preparation for staff cases.
- Distinct `automation_error` results on agent or output-contract failure.
- Each path ends; no multi-day wait for staff.

## Verified cloud runs

| Input | Expected and observed result | Instance |
|---|---|---|
| How can I apply for my bonafide certificate? | `answered`, sample certificate FAQ | `3e70b9da-7276-4cec-9741-3e4cb5f2ebd5` |
| I paid fees but the payment is pending | `referral_prepared`, Fees Office | `5f063e63-5f55-424b-a871-be297c900c1a` |
| My document isn't working | `needs_clarification` | `24c930b9-f19d-4d80-9237-15080f611cbb` |
| Whitespace question | `invalid_input`, agent skipped | `3fc1a752-f5b6-40fd-bdca-177cbed48b7f` |

All four cloud executions completed. Raw input/output evidence is in `../verification/`.

### Version 0.2.0 — external trigger verified, 22 October 2026

An external POST to the real HTTP Webhook endpoint started a Maestro Automate run and returned the sample certificate answer. Requests without the configured secret returned HTTP 401; the authenticated request returned HTTP 200. The acknowledgement is not the AI result: the finished result was separately checked in the run's variables.

- External-trigger instance: `39ea09a2-4450-4b7d-8c9b-f558df3ac5f5`, Successful, 12.907 seconds.
- Manual fees regression: `dc1df287-da17-4f97-9ec5-ec7b1aba0247`, Successful, correct Fees Office referral.
- Four local input/parser tests pass; source check and UiPath validation pass without warnings.
- Pilot deployment: `CampusBridgeAI-Pilot`, version `0.2.0`, in the intended account's personal workspace. The existing protected connection is linked, not recreated.
- Evidence: `../verification/webhook-verification.json`, `manual-regression-result.json` and `deployment-0.2.0.json`.

Run the local parser tests from the workspace root with `node --test verification/webhook-input.test.mjs`. The development-only `verification/invoke-webhook.ps1` sends a sample POST using credentials stored in `.local/`; it does not expose them to browser clients. Each authenticated invocation can consume UiPath credits.

## Files

- `CampusHelpdesk/CampusHelpdesk.flow`: compiled workflow for the designer.
- `CampusHelpdesk/.flow-sdk/CampusHelpdesk.flow.ts`: editable TypeScript source.
- `CampusHelpdesk/c9191a33-11d4-4d69-86ac-00d6d57efc37/agent.json`: real inline agent configuration; keep this directory with the flow.
- `CampusBridgeAI.uipx`: CLI-managed solution manifest.
- `../deliverables/CampusBridgeAI_0.2.0.zip`: current packaged UiPath solution, created by `uip solution pack`.
- `../deliverables/CampusBridgeAI_Source_0.2.0.zip`: editable source and selected test evidence; credentials and raw webhook variables are excluded.

Studio Web: https://cloud.uipath.com/rgmcefnxyxfz/studio_/designer/2d225853-e4b6-4543-8d8a-c793e5ccb3a4?solutionId=4a8a1da2-e5a2-4108-94da-08df29c8dd4b

## Rebuild

From `CampusHelpdesk`, install the pinned SDK with `npm ci`, then:

```powershell
uip.cmd maestro flow check .flow-sdk/CampusHelpdesk.flow.ts --source
uip.cmd maestro flow compile .flow-sdk/CampusHelpdesk.flow.ts -o CampusHelpdesk.flow
uip.cmd agent refresh c9191a33-11d4-4d69-86ac-00d6d57efc37 --inline-in-flow --output json
uip.cmd agent validate c9191a33-11d4-4d69-86ac-00d6d57efc37 --inline-in-flow --output json
uip.cmd maestro flow format CampusHelpdesk.flow --output json
uip.cmd maestro flow validate CampusHelpdesk.flow --output json
```

From the solution root, refresh resources before a cloud debug or pack:

```powershell
uip.cmd solution resources refresh --solution-folder . --output json
uip.cmd maestro flow debug CampusHelpdesk --inputs '@../verification/faq-input.json' --output json
```

Use the standalone npm CLI when Integration Service commands are needed. The Studio-bundled CLI is managed by Studio and cannot accept additional tools. Login credentials stay in UiPath's managed login store, outside the project.

## Honest limitations and next gate

The FAQs are explicitly labelled DEMO POLICY and are not official college policies. `referral_prepared` means a department was selected; a staff notification has not been sent. Every result currently has `delivery_status: not_connected`.

The application, persistent ticket database, staff inbox, approved live knowledge API, authenticated callback, and public website remain to be built. The `CampusBridge AI` HTTP Webhook connection uses header authentication (`x-campusbridge-secret`); its health check and external-trigger execution are verified. The secret is stored outside this project and excluded from delivery archives. Authenticated callback delivery is still pending, so the full Phase 1 integration gate is not yet complete.

Agent and contract failure handlers exist but were not forced in a cloud test. The four passing examples demonstrate the named paths, not universal classification accuracy or production readiness.
