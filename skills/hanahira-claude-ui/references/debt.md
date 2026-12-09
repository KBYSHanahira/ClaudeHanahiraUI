# Debt

A look-up for one question: what did we knowingly put off, and has any of it come due. Started by `/Hanahira Claude UI debt` (optionally followed by a folder) or the same request in the user's own words. It reads and reports; it edits nothing, and writes a file only if the user asks for one.

Rule 3 lets a shortcut stand when its limit is written next to it: `deferred: <the limit>, <when to revisit>`. A comment like that is only worth anything if somebody reads it again. This job is that reading.

## 1. Collect

- Search the tree for the marker in the project's own comment syntax (`#`, `//`, `/* */`, `--`, `<!-- -->`), skipping `.git` and whatever `.gitignore` excludes (dependencies, build output, caches). Search with a comment prefix, so prose that merely mentions the word is not picked up.
- If the user names another marker (`TODO`, `FIXME`), use that word instead.
- A hit that is not a deliberate deferral (a note about a keyboard shortcut, a variable called `deferred`) is dropped. Say how many were dropped.

## 2. Judge each one

Read the code around the comment, not just the comment. For each row decide:

- **Due**: the limit has been reached by what the code does today (the list it said would stay short is now loaded from a table, the one-host assumption now runs on two).
- **Open**: the limit still holds, and the trigger is something that has not happened.
- **No trigger**: the comment names a limit but no moment to revisit. These are the ones that go stale quietly; they are listed first within their group.

Say what you read to decide. A guess about future load is labelled as a guess.

## 3. The report

In the user's language, grouped by file, worst first (**Due**, **No trigger**, **Open**):

`file:line — what was simplified — limit — trigger — Due / Open / No trigger`

Close with one line of counts (`N markers, D due, T without a trigger`), then `Not checked:` for anything unread. No markers at all: "No deferred markers found", and where the search ran.

Fixing starts only when the user picks rows. A fix keeps rule 3: the narrowest change that lifts the limit, and the comment goes with it.
