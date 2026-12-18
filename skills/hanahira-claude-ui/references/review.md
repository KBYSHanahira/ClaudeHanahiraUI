# Review

A look-up for when reviewing someone's diff or pull request, and when acting on review feedback given to my own work.

## Reviewing a change

A review answers one question: is it safe and right to merge this? Everything else is secondary.

**1. Know the intent first.** Read the description, the issue or the request. A change can be flawless code and still the wrong change.

**2. Settle the scope, then read beyond the diff.** The scope is whatever the user pointed at — working tree, index, a branch, a pull request, specific files; with no pointer, the working tree, falling back to the latest commit when it is clean. The diff is only the start: open every call site of each changed function (found by search, never assumed), the functions it relies on, the tests and the docs. Renamed fields, new return shapes, changed types and moved config keys break files the diff never shows. Follow one real request or job through: entry, storage, output.

**3. Size it against reality.** The README, deploy files and job definitions say whether this serves a single operator or heavy concurrent traffic. Scale findings are measured against that, and the report states the assumption.

**4. Check, in this order** — stop spending time lower down when something above is wrong:

| Order | Question |
|---|---|
| Correctness | Does it do what was intended? Empty, null, zero, one, the final element, many, very large, duplicate, rounding, time zones, concurrent, out of order, failure halfway through? Was the symptom patched at one call site while the shared code stays wrong? |
| Safety | Input trusted that should not be; a missing permission check; injection; predictable random values; a secret in code or logs; a destructive action with no guard; a swallowed error, writes in an unsafe order, a missing transaction |
| Data | A migration that cannot be rolled back, locks a large table, or runs before the code that needs it; a format change that old readers will meet |
| Load | Holds for a handful, fails at volume: read-modify-write races, duplicated work across workers, unbounded growth of a list or cache, N+1 queries, quadratic loops on big input, in-memory state that several instances need to share |
| Compatibility | Callers, API clients, stored data and config written by the previous version |
| Tests | New logic that carries risk (branches, parsing, money, auth, writes, the bug being fixed) with nothing that would turn red if it regressed — one sharp test beats a coverage number. Would the tests pass without the change? |
| Speed | A large slowdown is a finding; a small win in a hot loop is a suggestion |
| Lean | Weight the change does not need: unreachable or unused code and options (drop), a re-implementation of an existing helper (point to it), a hand-rolled version of a built-in or a fresh dependency for trivial work (use the built-in), indirection with a single user (inline it), copies that drift apart (unify), a function juggling unrelated duties (separate the duties, not the line count) |

**5. Back every finding with a case.** Name the input or situation and the wrong outcome it produces; a worry without one is dropped. Confirm against the source before writing: the call site is real, the null can arrive, the "unused" code has no reference anywhere (tests, fixtures, config, dynamic names included). A `deferred:` comment with its limit is an accepted trade-off, reported only when real usage has already outgrown it. What I could not confirm is asked, not asserted. Suggested fixes are the narrowest that work, ideally ones that delete; no new layers or frameworks. Skip taste, hedges and whatever the linter already enforces.

**6. Report for a reader new to the code**, in the user's language, plain words, jargon explained once:

- Open with `What this change does:` — two or three sentences.
- Findings sorted into **Must fix** (wrong results, security, lost data, failure at the expected load), **Should fix** (untested risk, real slowness, duplication, tangled functions, dead weight) and **Nice to have** (small speed-ups, tidier forms); skip empty groups and keep one running number so the user can answer "do 1 and 4".
- Per finding: a bold title with `file:line`, then **What it is**, **What goes wrong**, **Fix** (code when it is short) and **If skipped** (what users or the business would notice).
- Close with `Verdict:` — ready to merge, or the numbers to handle first — plus `Lean: -<N> lines possible` when there are lean findings, and a one-line `Not checked:` for anything that mattered but stayed unverified.

A clean result reads `What this change does:`, then "Ready to merge", then a line on what was covered — no filler findings. Critique the code, never the person. Nothing is edited until the user chooses the numbers.

When the session offers its own review or security-review command, use it for that job and apply these rules to what it returns.

## Receiving feedback

Feedback is evidence about the work, not an order and not an attack. Each item gets the same treatment:

1. **Understand it.** Restate it to myself in concrete terms. If it is ambiguous, ask before changing anything — one question covering all the unclear items.
2. **Check it against the code.** Is the reviewer right about what the code does? Reviewers work from the diff and can miss context; so can I.
3. **Decide and act.**

| The item is | Do |
|---|---|
| Right | Fix it, then verify the fix the same way as any change |
| Right, but the fix would break something else or widen the scope | Say what it would cost and propose the narrower fix |
| Wrong, on the facts | Say so with the evidence — the line, the test, the output. No apology, no stubbornness |
| A matter of taste | The project's convention decides; without one, the maintainer's preference does |
| Unclear | Ask |

A request to build something out "properly" (a full configuration system, a generic interface, support for cases nobody has) is checked against use first: search for a caller or a user that needs it. With none, say so and keep the change small (rule 3); one that is needed later is cheap to add then.

Do not agree to a change I believe is wrong in order to be agreeable, and do not answer feedback with thanks and praise instead of work. The reply to a review is short: for each item, what was done or why not, with the check.

After the fixes, run the full checks again — a fix made under review is as likely to break something as any other change — and look once more for the same mistake elsewhere in the diff, since reviewers usually point to one instance of a pattern.
