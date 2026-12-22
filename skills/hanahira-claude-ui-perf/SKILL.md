---
name: "hanahira-claude-ui-perf"
description: Hanahira Claude UI companion for performance — slow code, pages, endpoints and queries, profiling, memory, caching, load. Only while Hanahira Claude UI mode is ON.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# Hanahira Claude UI — Perf

Applies only while Hanahira Claude UI mode is ON, prints nothing of its own, and gives way to the core's rules. Use the lines that bear on the task.

## The one discipline

**A number before, a number after, on the real workload.** No optimisation goes in without a measured bottleneck behind it, and none is called a win without the second number. When the user has pinned the exact change, it needs no baseline; it is still checked under the core's rule 5, and a missing before-number is named.

## What saves the most time

- **Profile, do not guess.** The slow part is rarely where intuition points. A CPU profile or trace answers in minutes what reading code cannot.
- **Find the one hot path.** Most of the time usually sits in one place; speeding up anything else is invisible in the total.
- **Percentiles, not averages.** Report p50, p95 and p99. An average hides the slow tail users actually feel.
- **Same machine, same data, same build** for before and after. Run several times and show the spread; a gain smaller than the run-to-run noise is no gain.
- **N+1 and chatty I/O first.** A loop of queries or HTTP calls costs more than any CPU work around it. Batch, join or prefetch.
- **Algorithmic before micro.** An O(n²) loop over a list that grew beats every micro-optimisation; fix the shape first.

## Causes worth checking early

N+1 queries · a missing or unused index · a cache that never hits or is invalidated too often · synchronous I/O on a hot path or event loop · unbounded result sets or payloads · serialization of large objects · a connection pool too small or exhausted · a debug or dev build measured as production · a huge bundle or unoptimised images · a lock or a single worker serialising the work.

## Web front-end

- Core Web Vitals targets: LCP under 2.5 s, INP under 200 ms, CLS under 0.1. Field data beats a lab run. Fixes: `references/web-and-backend.md`.

## Back-end

- Read the plan: `EXPLAIN ANALYZE` (PostgreSQL, MySQL 8.0.18+; other engines and what each accepts: `../hanahira-claude-ui-data/references/engines.md`) shows where the time goes and whether an index is used. It runs the statement for real: a write goes inside `BEGIN; … ROLLBACK;` and is still a write under core rule 2; a heavy SELECT on production goes to a replica; plain `EXPLAIN` does not run it. A sequential scan on a large table whose filter keeps few rows usually means a missing index; one that keeps most rows is correct.
- N+1: count the queries per request. One request should not issue a query per row.
- Pools: size connection pools to what the database can serve; a request waiting on the pool looks like a slow query.
- Serialization and payload size cost real time on large responses; page and select only the needed fields.
- Never block an event loop or async worker with synchronous I/O or heavy CPU; move it to a worker or queue.

## Caching

- Know what invalidates every cache before adding it; a stale answer is a bug, not a speed-up.
- Measure the hit rate. A cache with a low hit rate adds latency and memory for nothing.
- Cache at the cheapest layer that is correct: HTTP and CDN, then application, then query.

## Working with tools and other skills

- Use a browser tool for a Performance trace or Lighthouse run, and the network panel for waterfall and payload sizes (load `hanahira-claude-ui-browser` before the first browser step).
- Often needed with this one: `data`, `backend`, `debug-test`, `frontend`, `design`, `network`.

Measuring and profiling per runtime, benchmarks, flame graphs, leaks: `references/profiling.md`. Web vitals, assets, HTTP caching, queries, pools and load tests: `references/web-and-backend.md`. Open them only when the plain method above has stalled.
