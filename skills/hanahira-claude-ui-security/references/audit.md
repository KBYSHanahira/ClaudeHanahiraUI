# Security audit

A look-up for a security-focused audit of a repository or service the user runs, on top of the core's `../hanahira-claude-ui/references/audit.md`. It finds and proves weaknesses; it changes nothing until the user picks what to fix. Defensive work on the user's own systems only.

## 1. Know what is being protected

Before reading code for bugs, write down (or read, if the repository already keeps one) a short threat model, a file of its own such as `SECURITY-MODEL.md`:

- **Who touches it**, from least to most trusted: an anonymous visitor, a signed-in user, another tenant, an operator, an internal service, the build system.
- **Facts the code does not show**: is it public or internal only, one tenant or many, behind which proxy or gateway, which data is sensitive, what runs with which identity.
- **Outcomes that matter** to the owners (data of one customer seen by another, money moved, an admin taken over) and the classes they accept and will not fix.
- **Rules that must always hold**, each with a short id (`T1`, `T2` …), written so a reviewer can test them: "a user reads only rows of their own tenant", "every write to billing goes through the ledger service".

Then read the security history: past commits and issues that fixed a security defect. The same cause often survives in a second place.

## 2. Where to look

Follow every way in (routes, handlers, consumers, CLIs, scheduled jobs, webhooks, file uploads, imports) to every place it reaches something worth protecting. Check each area that applies, and mark it in the ledger (section 5):

- **Identity and access**: authentication, sessions and tokens, object-level checks on every read and write, role and plan gates, admin paths.
- **Input that becomes action**: queries, shell commands, file paths, URLs fetched by the server, redirects, templates, deserialisation, archive extraction, regular expressions fed by users.
- **Business logic**: steps of a flow skipped, repeated or reordered; replayed requests; limits and quotas checked in one place and not another; a missing setting that makes a check pass instead of fail; rounding, negative amounts and overflows; deadlines and time boundaries.
- **Tenant isolation and the data lifecycle**: every query scoped to its tenant; export as a way out, import as a way in, search and error messages as a way to learn what exists; deletion that leaves copies in caches, backups and search indexes.
- **Stored grants over time**: sessions, tokens, invite and reset codes, API keys and cached permission decisions followed through revoke, rotate, role change, delete and account merge.
- **Resource exhaustion by an attacker**: unbounded uploads, page sizes, batch sizes, recursion, expensive queries, regular expressions with catastrophic backtracking, work started per request with no limit.
- **Protocols and messages**: RPC handlers, queue consumers and webhooks trusting what a message claims; signatures not checked; messages replayed or reordered.
- **Client side**: injection into the page, unsafe HTML sinks, postMessage without an origin check, tokens in storage a script can read, clickjacking, open redirects.
- **Local and device surfaces**: local servers and sockets other programs on the machine can reach, files with loose permissions, deep links and intents that trigger actions, data left on the device.
- **Memory and binary input** (native code, parsers of file formats): lengths taken from the input, integer overflow in size math, use after free in hand-managed memory.
- **AI features**: content the model reads (pages, files, tickets, tool output) steering it into a tool call, a leak or an action the user did not ask for; tool permissions wider than the feature needs.
- **Supply chain and release**: lock files and their integrity, install scripts, CI secrets reachable from pull requests, who can publish, unsigned artefacts.
- **Cloud and deployment**: roles wider than the service needs, public buckets, metadata endpoints reachable through the server's own fetches, secrets in images and environment dumps.
- **Framework defaults**: debug modes, permissive CORS, disabled CSRF protection, verbose errors, default credentials, sample routes left on.

For each check, look at the **sibling paths** too: the legacy endpoint, the batch job, the retry, the cancel, the migration script and the error path must enforce what the main path enforces. And look at the **seams**: what one component guarantees must be what the next one assumes, with the same parsing, encoding and units on both sides.

## 3. Dependencies

List known advisories for the locked versions with the ecosystem's own tool. For each, decide whether this code reaches the affected function, with which input; a reachable one with outside input is a finding, an unreachable one is a note. Look hardest at dependencies that parse what outsiders send (images, documents, archives, markup, serialised data).

## 4. Turning a lead into a finding

A finding is written only when its case is complete:

- **Who** (which party from the model) **starts with what** (their access), **sends what**, **past which control** that should have stopped it, **to what harm**, and which rule (`T…`) it breaks.
- A bug with no lower-trust party crossing a boundary is a correctness entry for the general audit, not a security finding.

Then, for every serious one:

- **Search for its variants**: the same mistake in other files, by the same words, the same shape of code, the same missing check.
- **Keep the small ones**: a weakness harmless alone (an id that can be guessed, a verbose error, a missing rate limit) is listed, then tested in combination with the others; two small ones often make one real attack.
- **Verify independently**: a fresh reviewer, given the code and the claimed case but not my reasoning, tries to show it is a false positive or overrated (the core's `../hanahira-claude-ui/references/agents.md`). What survives is reported; what does not is dropped or downgraded.
- **Prove without harm**: show the case with a test, a local run or a read of the code. Never against a live system or someone else's data without the user's explicit yes for that exact step.

## 5. Coverage and stopping

Keep a ledger of the areas from section 2: each one **covered** (checked, nothing found), **finding** (written up), **blocked** (needs access or facts I do not have, named) or **not checked**. An area is closed when its rules are settled one way or the other, not when time runs out. The ledger goes at the end of the report, so the reader knows what a clean result covers.

## 6. The report

The core audit's format, with for each finding: the case from section 4, its severity by the outcome it allows (not by how clever it is), the narrowest fix, and a test that would have caught it. Findings that break a stated rule name its id. Secrets found are named by place and kind, never by value (`KEY=****`), and rotation comes before any other fix.
