# Security audit

For a repository or service the user runs; defensive work only. It adds to the core's `../hanahira-claude-ui/references/audit.md`, reports, and changes nothing until the user picks what to fix.

## 1. The door sheet

A door is any place where something from outside starts code: a route, a socket message, a queue consumer, a webhook, an upload, a scheduled job that reads a file, an admin page, a CI workflow a pull request can start, text an AI feature reads. Find them in the router, the consumers, the schedules and the deploy files, not from memory of what such a system usually has. One row each:

| Door | Weakest party who can open it | Reaches | Guard | Seen at |
|---|---|---|---|---|
| `POST /invoices/:id` | a signed-in customer | any customer's invoice | owner check in the query | `invoices.ts:88` |
| nightly import of `uploads/` | whoever can upload | a shell, through `convert` | none found | `import.py:41` |

The weakest party comes from the real deployment (proxy, firewall, who may register), not from what the code hopes. A guard counts only with the line where I saw it.

## 2. Work the sheet

**Sort by what is reached.** Rows that reach the same data should carry the same guard; the row that differs is the first lead. Then take the rows by harm, weakest party first, and ask of each:

1. Does the guard sit on this door, or only on the screen that leads to it?
2. Does the input become something that runs, is fetched or is opened: a query, a command, a path, an address, a template, an object, a page?
3. What if it is opened twice, by two at once, or after the right to open it was taken away?
4. What does one cheap request cost us in time, memory, storage or money, and where is the cap?
5. What does the answer tell a stranger: an error, a difference in timing, an id that can be counted up?
6. For text an AI feature reads: which tools could it make the model call?
7. Does the guard still say no when its setting, its service or its input is missing? What if a step is skipped or taken out of order, or an amount is negative, zero or huge?

Then what has no door: secrets in the tree and in history (`git log --all --oneline --name-only -S'<prefix>'` names the commit and the file without printing the value; or `gitleaks` with `--redact` where installed); the account the service runs as and what it may touch; settings left at their defaults (debug, CORS, sample accounts); published ports. For dependencies run the ecosystem's audit command, and keep the entries whose affected code this project calls with outside input; the rest is a count.

Settings to compare against: `auth.md`, `hardening.md`, `connections.md`.

## 3. From lead to finding

A lead is a finding when this sentence can be written with no blank:

> *Party* sends *input* to *door*; *guard* does not stop it because *reason, `file:line`*; they get *harm*.

A blank makes it an open question in the report. A bug that hurts only the person who triggers it belongs in the ordinary audit.

- Show it with a test or a local run on made-up data. A live system or someone else's data needs the user's explicit yes for that exact step.
- A finding with serious harm goes to a fresh reviewer who gets the sentence and the files and is asked to break it (the core's `../hanahira-claude-ui/references/agents.md`).

## 4. The report

The core audit's form, with the sentence above as "what goes wrong". The level follows the harm and how easily the door opens. Attach the sheet with one more column, *Result*: `held`, the finding's number, or `not read`; it shows what a clean result covers. A secret is named by its place and kind, never its value; replacing it is the first fix the report recommends, and it waits for the user's yes like the rest.
