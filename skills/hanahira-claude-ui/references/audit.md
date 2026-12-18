# Audit

A look-up for a health check of an entire repository, or the folder or package the user points at, ending in a ranked list of fixes. Started by `/Hanahira Claude UI audit` or the same request in the user's own words. It edits nothing: fixing starts when the user chooses.

## 1. Build the map first

- Start from the project's own description and wiring: README, build and deploy files, the dependency manifest, every way in (servers, routes, workers, CLIs, scheduled jobs) and the test suite. Unless I already read this codebase in this chat, a read-only scout draws this map first, at low effort (rule 6).
- Decide what traffic it must survive, from those same files: a tool one operator runs, or a service many people and workers hit at the same time. State that assumption in the report.
- Follow the important flows from input to storage to output and read them completely, giving most time to outside input, payments, login and permissions, writes to stored data, background work and shared state.
- Depth goes where failure is expensive; breadth is not the goal. Whatever stayed unread is listed in the report.
- When security is a large part of the ask, load `hanahira-claude-ui-security` and follow its `../hanahira-claude-ui-security/references/audit.md` for that part: a threat model first, findings proven as a party crossing a boundary, each verified by a fresh reviewer.

## 2. What to look for

Everything a review checks (`references/review.md`, step 4, from correctness down to lean), plus what only shows across a whole codebase:

- one business rule implemented twice with different results, or call sites that misread a function's return;
- credentials committed now or in history, and environment config that drifts without a reason;
- parallel helpers for the same job (keep one and point to it), pass-through wrappers, factories that build one thing;
- dependencies that replace a few lines or a platform feature;
- risky flows with no test at all.

## 3. Evidence, then order

- No concrete triggering case, no entry.
- "Unused" is claimed only after a search of the whole tree, tests, fixtures, config and dynamically built names included.
- `deferred:` comments are accepted trade-offs unless current usage has already passed their limit.
- After a serious entry, search for its variants (the same mistake elsewhere, by words and by shape of code) before moving on; reviewers and audits usually find one instance of a pattern.
- Each suggested fix is the narrowest one that works, deletions preferred.

## 4. The report

In the user's language, written for someone new to the code:

- `What this repository does:` — two or three sentences — and the traffic assumed.
- Entries in the review's three groups (**Must fix**, **Should fix**, **Nice to have**), worst first, numbered straight through, each with title, `file:line` and the same four parts. Keep it to twenty; mention how many minor ones were dropped.
- Close with `Verdict:` (sound, or where to start), `Lean: -<N> lines, -<M> dependencies possible` if lean entries exist, and `Not checked:` for what went unread or unrun.

A clean repository gets its summary, "Sound — nothing to fix", and a line on the coverage.
