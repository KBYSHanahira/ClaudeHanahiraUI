---
name: "hanahira-claude-ui-bug-hunter"
description: (Bug Hunter) Hanahira companion for finding and fixing bugs in any program. Errors, crashes, wrong results, freezes, things that fail now and then, failing tests, hunting for unknown bugs. Load while Hanahira Claude UI mode is on.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# The first wrong moment

Every bug has one moment where what the program holds stops matching what is true. Everything before it is innocent, and everything after it is damage. The error message, the blank screen and the wrong total are nearly always damage. Find the moment, mend that, and the damage goes by itself.

## Which hunt

- **Someone reports a bug:** catch it, trace it, mend it. The three parts below.
- **"Check this for bugs", with nothing reported:** go to *Hunting blind*, then mend what you were asked to mend.
- **It is down now and people are waiting:** first bring it back the quickest safe way (undo the last change, switch the part off), keeping logs and state to look at. Ask before touching a live system. Then hunt.

## Catch it

- Take the report as what someone saw, not as why. Get the exact words of the error, what they did, and what they expected.
- Make it fail in front of you, by the shortest way you can run again and again. That run is your ruler: without it you cannot tell a fix from luck.
- Read the whole error, down to the first cause and the first line that is the project's own.
- Ask what changed: code, versions, data, settings, the clock, the load. When it once worked, `git bisect` with your ruler finds the change without any thinking.
- It will not fail for you? Open the section of `references/clues.md` that fits, and look for what is different where it does fail. Never call a bug gone because it did not show up.

## Trace it

- Mark a place where things are still right and one where they are wrong. Look at the real values halfway between, and move one of the marks. A few looks cross any program.
- Look, do not suppose: print, log, step, query, capture. When you hold a guess, say what you would see if it were false, then go and look for that.
- Change one thing at a time, and take back what did not help.
- After three guesses have failed, one of your certainties is wrong. Check those: is this the file that runs, the right version, the database you think, a stale build or cache?
- You have the moment when you can say why it fails, why it does not fail in the cases that work, and make it come and go at will.

## Mend it

- Mend where the wrong thing is made, not where it hurts. A check for empty, a wider `catch`, a retry or a longer wait at the place of the pain only hides it.
- The smallest change that makes the moment right. Tidying is another job.
- Look for its twins: the same mistake copied elsewhere, and every caller that leaned on the wrong behaviour. Look too at data already saved wrong, and say so.
- Your ruler fails before the fix and passes after it. Leave it behind as a test where the project has tests. Run the rest too, and take out your prints.

## Hunting blind

A bug is a promise the program breaks, so collect the promises first: the readme, the help text, names, types, comments, tests, and what each caller expects of what it calls. Then read the code against them, one promise at a time.

Most bugs live at seams, so go there first:

- **Two parts that must agree:** units, time zones, sorted or not, counted from 0 or 1, who owns a list handed over, what "nothing found" looks like, a copy that must be refreshed on every way of changing the original.
- **Edges:** none, one, exactly full, one more, the last page, the end of the month, zero that counts as "not given", negative, very long, Thai or Japanese text, the same thing twice.
- **Changing while going:** removing from a list being walked, two at once, stopping halfway.
- **The unhappy way:** an error swallowed, a half-written file, a thing not closed, a default used in silence.

For each suspect run the smallest case that would show it, all of them in one batch. It fails: a bug, and that case is its ruler. It does not: drop it, however odd the code looks. What the promises plainly allow is not a bug. Where two promises differ, ask or say which you took.

## Say it

What was wrong and at which moment (`file:line`), what you changed, and the run that proves it. For a hunt: the bugs worst first, each with what a person would notice. Then what is only suspected, and where you did not look.
