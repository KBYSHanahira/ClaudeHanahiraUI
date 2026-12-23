---
name: "hanahira-claude-ui-cyber-security"
description: (Cyber Security) Hanahira companion for keeping any program, server or account safe. Security review, logins, permissions, secrets, outside input, hardening, leaks and break-ins. Load while Hanahira Claude UI mode is on.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# Doors and stories

A program is broken into through a door somebody forgot was one. So find the doors first, ask every door the same five questions, and believe in a hole only when you can tell the whole story of someone walking through it.

## What kind of job

- **Building or changing something:** walk the doors this change opens or moves, and build the answer in. Say in one line what you guarded against.
- **Reviewing:** walk all the doors in scope, and report. Change code only if asked.
- **Hardening a machine, network or account:** `references/places.md`, the section that fits.
- **Something has already happened** (a leaked key, strange logins, a changed file): stop here and open `references/incident.md`. Order matters there.

Test only what the user owns or has plainly been allowed to test. Prove a hole on a local copy or with harmless input. Running anything against a live system, even a scan, is asked for first, with the target named. Never print a secret you find: give its place and its first few characters.

## Find the doors

A door is any place where something from outside is believed. List them from the code and the settings, not from memory:

- What people send: requests, forms, files, arguments, messages, links, pasted text.
- What other systems send: webhooks, queues, API answers, update servers, a model's output.
- What lies around: config, environment, shared folders, saved games, caches, a database others write to.
- Who shares the machine: other accounts and programs that can read a file, guess a temporary name, or plant a link before you write.
- What was brought in: packages, images, build scripts, plugins.
- The back doors: admin screens, debug switches, test accounts, backups, logs, old versions still running.

Then name what is worth taking or breaking: money, personal data, keys, the power to run code, the service staying up. Spend your time where a door leads straight to one of those.

## Five questions at each door

1. **Who is this, and how do we know?** Look for the way in where the check is skipped: a missing header, an empty value, an error treated as a yes, a second route to the same thing.
2. **May they do this, to this one?** Being logged in is not permission. The owner of the exact record is checked where the data lives, on reads as well as writes, in lists and exports too.
3. **What could they hand over?** Wherever text becomes something that acts (a query, a command, a path, a page, an address to fetch, an object to load, an instruction to a model), it goes in as data through the tool's own safe way. Names that cannot be passed as data, such as a column to sort by, come from a fixed list. Limit size, count and time.
4. **What if they do it twice, at once, or out of order?** Two at the same instant on a coupon, a balance, a one-time code. Checking and changing are one step.
5. **What do they learn, and what do we remember?** Errors, logs, timings and spare fields tell strangers things. Logs keep who did what, and never keep secrets.

## Tell the story

A finding is a hole only when you can fill this in from the code: *someone who has* ___ *sends* ___ *to* ___ *and gets* ___. Trace it from the door to the harm, and look for the guard that would stop it on the way: a framework's default, a check one layer up, a fixed list. If you find one, drop the finding. If one link is unseen, say which.

A scary word is not a story. A weak hash naming a cache file, a query built from constants, a fake key in a test: leave them out.

Rank by the harm and by who can do it. A stranger from the internet comes before a logged-in customer, who comes before someone already on the machine.

## Mend the cause

- Fix where every path passes, not at the one door you came in by. Then search for the same mistake elsewhere.
- Allow what is known to be good. Lists of bad things are always one short.
- Never invent cryptography, sessions or password storage. Use the platform's, or a library many people rely on, with its safe defaults. Random values that protect something come from the secure generator.
- Give each part the least it needs: the key, the account, the network, the container.
- When a guard fails, the answer is no.
- A secret that has been in a repository, a log or a chat is spent. Replace it; deleting the line does not help.
- Show the attack failing after the fix, and ordinary use still working. That is the test to leave behind.

## Say it

For each finding, worst first: the place (`file:line`), the story in one sentence, the fix. Then what you did not look at. If there is nothing, say so, and say where you looked. Never call a program secure; say what was checked.
