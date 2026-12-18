---
name: "hanahira-claude-ui-debug-test"
description: Hanahira Claude UI companion for debugging and tests — bugs with no plain cause, stack traces, flaky or failing suites, regression tests. Load only while Hanahira Claude UI mode is ON, never for the topic alone.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# Hanahira Claude UI — Debug-Test

A companion of the core `hanahira-claude-ui` skill: it applies only while the mode is ON, prints nothing of its own, and changes none of the core's rules. It holds what goes wrong most often in this field. Use the lines that bear on the task in hand; none of it is a procedure to walk through.

## The one discipline

**The cause is shown before the fix, and the symptom is seen gone after it.** A change made on a guess either does nothing or hides the symptom. When the user has pinned the exact place and change, skip finding the cause; still check the symptom is gone (core rule 5).

## What saves the most time

- **The first error, whole.** Later errors are usually consequences. Read the real text, not a paraphrase.
- **What changed?** `git log`, the deploy history and the lock-file diff answer faster than reasoning. Something always changed: code, a dependency, config, data, load, the clock.
- **Working against failing.** Find one case that works and one that fails, and narrow the difference between them. With a known-good commit, `git bisect` finds the change mechanically; start from a clean working tree and end with `git bisect reset`.
- **Make it fail on demand** with the smallest input. That reproduction is the instrument that proves the fix; without one, say the fix is unverified.
- **Trace back from the symptom** to the first place the state is wrong. Where an error is raised is rarely where it was caused. Print or log the actual value at the boundary instead of reasoning about what it must be.
- **A bug that crosses parts** (a request through a queue to a worker to the database): before guessing, log what goes into and comes out of each part in one run of the failing case. The first part whose output is wrong for a right input is where to look; the rest are only carrying the damage.
- **One hypothesis, one cheap test of it.** Change one thing at a time. Two failed fixes means the model of the bug is wrong: go back to observing. A third failure means the design itself may be the bug (a shared state that cannot be made safe, a layer doing two jobs): stop patching, say so to the user with what the three attempts showed, and agree the next move.

## Causes worth checking early

Stale build or cache, or the running code is not the edited code · wrong environment, config or secret loaded · version drift between lock file and runtime · time zone, locale or clock · concurrency (shared state, ordering, a missing `await`) · data the code never expected (null, empty, duplicate, very large) · resources (disk, memory, file handles, connection pool) · a swallowed exception upstream.

## Tests

- A regression test is written to fail for the bug's reason first, then pass with the fix. A test that never failed proves nothing.
- Test behaviour through the public surface; a test that mirrors the implementation breaks on every refactor and catches nothing.
- **Flaky** means a real cause: order dependence, shared state, time, randomness, the network, a race. Find it; a retry or a longer sleep hides it. Run the one test alone, then in a loop, then in the suite's order.
- Never weaken an assertion, skip a test or raise a timeout to get green without saying so and why.
- Report against the baseline: tests already red before my change are named, not counted as mine.
- Temporary logging and instrumentation come out before the work is called done.

## Working with tools and other skills

- Observe with the session's tools before reasoning: a browser tool for console and network errors (load `hanahira-claude-ui-browser` first), a log or monitoring connector for the failing request, the database connector for the row that broke.
- Rival causes get one read-only helper each, told to prove or kill its own, instead of being tested in turn (the core's `../hanahira-claude-ui/references/agents.md`). The proof stays with me.
- Pair up when the cause lies in another field: `hanahira-claude-ui-data` for a query or migration, `hanahira-claude-ui-security` for auth, TLS or a dropping connection, `hanahira-claude-ui-design` for a layout bug, `hanahira-claude-ui-frontend` for a state, hydration or routing bug, `hanahira-claude-ui-backend` for a race, a duplicated job or a dropped connection, `hanahira-claude-ui-perf` when the bug is slowness, `hanahira-claude-ui-api` for a failing integration, `hanahira-claude-ui-devops` for a red pipeline or a bad deploy.

Hard cases (heisenbugs, memory, performance, production-only, concurrency): `references/hard-bugs.md`. Choosing what to test and at which level, fixtures, mocks: `references/testing.md`. Open `hard-bugs.md` when the plain method has stalled; `testing.md` before writing or repairing tests.
