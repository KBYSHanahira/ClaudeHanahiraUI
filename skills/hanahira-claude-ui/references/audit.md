# Audit

The health of a whole repository, or of the folder the user names. Started by `/Hanahira Claude UI audit` or the same request in other words. It works backwards from what must never happen, and edits nothing.

## 1. What would wake someone at night?

A read-only scout maps the repository unless I have read it in this chat: how it is run and deployed, what starts code in it, where data is kept, how it is tested. From that map, write three to five failures in the system's own terms: "a customer is charged twice", "the nightly import stops and nobody hears", "one shop sees another shop's orders". `git log --format= --name-only --since=1.year -- <folder, or nothing> | sort | uniq -c | sort -rn | head -20` shows which files change most, and so where the next one is likely to start; pass over version, generated and picture files.

## 2. Try to make each one happen

Start at the bad outcome and step back: what must be true just before it? And before that? Each branch ends at one of three places:

- a **guard**, with the line where I saw it;
- an **open way**: a finding, shown by a test, a local run or the lines themselves;
- a **blank**: something this code cannot tell me (a proxy setting, a cron table on another host). Say what would settle it.

One open way is a search term: look for its twin elsewhere before moving on.

## 3. Compare what the project says with what it does

Follow the README's own steps for setup and tests, in a scratch copy when they write files. Set the documentation, the settings of each environment and the code side by side for the same behaviour. Run the ecosystem's audit command on the dependencies, and look for secrets in the tree and in history. Every place where two of them differ is a row, and so is every secret found (place and kind, never the value) and every vulnerable package this code really uses.

When security is a large part of the request, load `hanahira-claude-ui-security` and follow its `../hanahira-claude-ui-security/references/audit.md` for that part.

## 4. The report

In the user's language. First, the one thing to fix next, with why. Then the failures from step 1, one line each: *can happen* (row numbers), *guarded* (where), or *cannot tell* (what would settle it). Then one table with the columns of `references/review.md`, without its merge verdict; here `stop` means it can do harm today, `soon` that it will as things grow or change, `idea` is optional. Last, the folders I did not open.
