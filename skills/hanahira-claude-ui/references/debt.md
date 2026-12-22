# Postponed limits

Started by `/Hanahira Claude UI debt`, alone or with a folder, or by the same request in other words. One question: **which limits did we accept on purpose, and which of them hurt us now?** It reports and edits nothing.

## How a limit is written

Rule 3 puts it beside the code it limits, with the event that ends the deal in brackets:

```
# DEFERRED(a second server): the lock lives in this process's memory
```

The event is something that can be observed: a count, a size, a date, a new kind of user. That is what makes this job possible. Code written before V38 says `deferred: <limit>, <when>`; read it the same way.

## The job

1. **Collect.** `git grep --untracked -nIiE 'deferred[(:]' -- ':/'` covers the whole repository from any folder in it; a folder the user names goes in place of `':/'`. Outside git: `grep -rnIiE --exclude-dir=node_modules --exclude-dir=dist 'deferred[(:]' <folder>`. Keep the hits that sit in code comments, not prose about the marker.
2. **Measure.** For each limit, find today's value of its event: the row count, the number of callers, the replicas in the deploy file, the date. Write the number and where it came from. What cannot be measured from here says so.
3. **Sort** into `overdue` (the event has happened), `open-ended` (no event was written; propose one from what the code does), `waiting` (measured, not yet due) and `unknown` (the event could not be measured from here).

## The report

In the user's language. First line: how many are overdue and which one I would lift first, with the reason. Then:

| State | Where | Limit | Due when | Today |
|---|---|---|---|---|
| overdue | `jobs/lock.ts:12` | lock in memory | a second server | 2 replicas (`deploy.yaml:9`) |

Overdue rows first, the most harmful on top. End with what could not be measured and which folders were searched; with no hits at all, that line is the report. When the user picks a row, the fix lifts that limit and removes its comment.
