# Contributing to CampusBridge AI

Start with an issue describing the student or staff problem, the expected behavior,
and the smallest change that addresses it. Use synthetic examples when discussing
authentication, tickets, department queues, or workflow failures.

## Development

Use Node.js 22.18 or newer. From `web`, run `npm ci --ignore-scripts`.
The automated tests run without cloud credentials. For the connected application,
follow the [web setup guide](web/README.md) and use your own service accounts.

Before opening a pull request, run from `web`:

```sh
npm test
node --test ../verification/webhook-input.test.mjs
npm run build
npm audit --audit-level=high
```

Keep pull requests focused. Describe the problem, resulting behavior, validation,
and any migration or deployment steps. Preserve ticket ownership, department
authorization, OTP expiry, result signatures, and duplicate/stale callback checks.
Add a regression test when changing one of those behaviors.

## Workflow and database changes

- Edit the Maestro TypeScript source and use the UiPath CLI to compile and validate
  its native artifact. Keep the inline agent configuration with the flow.
- Manage the `.uipx` solution through the UiPath CLI.
- Add a new migration for schema changes. Review migration history before applying
  changes to an existing database.
- Keep live integration verification operator-run with synthetic identities and
  cleanup. Obtain provider permission before capacity testing.
- Record real results with their environment and date. Explain sample data in demos.

Keep credentials, runtime authentication caches, and personal student records out
of source, issues, pull requests, and attachments. For security reports, follow
[SECURITY.md](SECURITY.md).
