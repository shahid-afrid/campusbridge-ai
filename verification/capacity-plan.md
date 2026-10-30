# Capacity validation plan

Status: prepared, not executed. The existing 60-read result is a bounded baseline,
not certification for thousands of students.

## Hosting constraint

Vercel permits load testing on Enterprise plans or after agreement with its sales
team. Do not increase the live test workload without that agreement.
[Official policy](https://vercel.com/kb/guide/what-s-vercel-s-policy-regarding-load-testing-deployments).

Use isolated staging hosting and a staging database with provider permission.
A local web server still pointing to production Supabase is not isolated.
No plan upgrades or paid resources were purchased.

## Workload and success criteria

Confirm student count, peak active users, polling, staff usage and provider budgets
with the college. For example, 1,000 visible conversations polling every fifteen
seconds generate roughly 67 reads/second before navigation, writes or processing
polls. This is a planning calculation, not observed demand or supported capacity.

1. Seed synthetic students, department staff testers and isolated tickets. Disable
   email and use a deterministic classifier stub for the capacity workload. Verify
   the real UiPath path separately with a small functional sample.
2. Warm up for one minute. Ramp to 5, 10 and 25 active users for two minutes each,
   with realistic 5–15 second think time and an agreed request budget.
3. Exercise session reads, ticket lists, conversation pagination, opportunity reads,
   follow-ups and staff replies. Assert cross-student access is denied at each stage.
4. Proposed pilot gates: zero ownership leaks or duplicate messages, below 1%
   unexpected errors and p95 authenticated reads below 1.5 seconds. These require
   agreement; they are not existing SLAs.
5. Stop for ownership failures, sustained errors above 1%, p95 above three seconds
   for a minute, database saturation or provider budget alarms.
6. Record DB connections, query latency, function duration/errors, request rate,
   CPU/memory, queue age and recovery lag. Separate server timing from network cost.
7. Check recovery after a dispatch worker stops, reject stale/duplicate delivery,
   remove fixtures and confirm database and queue counts return to baseline.

Save the environment, commit, workload, duration, percentiles, errors, cost and
cleanup evidence together. Increase targets only after each stage passes.
A stub run measures application/database capacity; it does not certify UiPath
inference throughput or email delivery capacity.
