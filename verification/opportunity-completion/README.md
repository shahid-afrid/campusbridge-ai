# Verification — 29 October 2026

Production: https://campusbridge-ai-snowy.vercel.app

Web deployment `dpl_D4wyqFoJjEiGAiKpqNY3UJmoqGdR` READY; web version 0.5.0.
UiPath deployment CampusBridgeAI-Pilot upgraded from 0.3.0 to 0.4.0 and Active.
Deployment key `766a5b68-35dd-4c3a-a7b2-49babc4deb40`; install key unchanged.
Published package inspected: contains the compiled 16-node flow and `applyGoalContext`.

Local checks: 12 web tests PASS, including PGlite PostgreSQL migrations and access/workflow cases; six compiled-flow script tests PASS; native flow compile and validation PASS without flow diagnostics; optimized Next.js build and TypeScript PASS.

Production opportunity test: all ten journey checks PASS; concurrent blocker requests deduplicate; another student cannot see the plan or ticket; approved certificates routing survives an attempted fees redirect; one signed result persists; staff resolves the ticket and the reply is visible; progress remains blocked until the student changes it. Withdrawn saved plans remain discoverable to their owner and read-only. Actual run timestamps are in `../production-opportunity-workflow.json`. Three synthetic accounts, dependent records and an isolated never-published archived source fixture cleaned up.

Existing FAQ, personal-request routing/staff reply and clarification regression cases PASS on the upgraded flow. Earlier runs encountered a client connection reset after two passing cases; the verification harness now closes connections and retries only reads or submissions protected by an existing request ID. The final complete report is `../production-workflow.json`.

Production HTTP checks PASS: cross-origin mutation rejection, unsigned callback rejection, malformed/oversized JSON rejection, private no-store and security headers.

Desktop 1440px and phone 390px inspected in the browser with a read-only local synthetic fixture proxy. No horizontal overflow; source provenance, linked staff response, progress selector and blocker form observed. Screenshots are synthetic visual evidence; live API tests provide functional evidence. No full accessibility audit or scale/load test.

Supabase security adviser: no missing RLS on new tables. Existing informational notices remain for intentionally service-only audit/run tables; existing guarded public ticket/admin functions are flagged for authenticated SECURITY DEFINER execution. New functions use invoker wrappers with private ownership-checking implementations. Existing leaked-password protection warning remains; it was not changed in this feature release. Reference: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection .

CLI resource refresh warned that Flow resource contributions were not checked, despite the current tool. Packaging and native flow validation succeeded; the actual published package was inspected and the upgraded workflow exercised through production. No IXP nodes are used; registry fetch warning for IXP was unrelated to this flow.
