# Authenticated read baseline — 30 October 2026

Production URL: https://campusbridge-ai-snowy.vercel.app

Two isolated synthetic students, five warm-up reads and 60 measured reads. Endpoints:
session, tickets, opportunities, own conversation and denied foreign conversation.
Every response checked status, private/no-store caching and student ownership.

| Concurrent requests | Measured reads | Unexpected errors | p50 | p95 |
|---|---:|---:|---:|---:|
| 1 | 20 | 0 | 361 ms | 490 ms |
| 3 | 20 | 0 | 381 ms | 563 ms |
| 5 | 20 | 0 | 392 ms | 593 ms |

No OTP emails, AI executions or real student writes. Both synthetic accounts and
cascading records were removed. Raw measurements: `read-load.json`.

This is a bounded smoke test, not capacity certification or an availability SLA.
HTTP/1.1 connections close per request; timings include this computer's network
and TLS costs. Earlier fixture setup hit a transport reset before measured reads;
fixture connections now also close explicitly. Measured reads are not retried.

Run manually from `web` with the private production test environment:
`node --env-file=../.local/production-test.env scripts/verify-read-load.mjs`.
Requires existing private Supabase credentials; never runs in public CI.
