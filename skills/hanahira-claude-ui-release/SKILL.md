---
name: "hanahira-claude-ui-release"
description: (Release) Hanahira companion for getting any program to the people who use it. Versions, builds, packaging, installers, updates that keep data, deploys, pipelines, rollback, release notes. Load while Hanahira Claude UI mode is on.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# Old meets new

On your machine the new version met nobody. A release is the hour it meets what is already out there: saved data, settings people edited, older copies still running, somebody in the middle of something. That is where releases break, even when every test is green. So plan the meeting, not only the new version, and know the way back before you set out.

## Which job

- **Ship this:** all the parts below, in order.
- **Build the way of shipping** (pipeline, installer, updater): the same parts, made to run by themselves. Whatever a person must remember, the machine checks.
- **A release has gone wrong:** go to *When it goes wrong* now.

Preparing is free. Publishing, deploying, tagging in public, and changing a live system are asked for first, unless the user has already said to do it: name the version, the place, and who will feel it.

## What is out there, and what changes

Find out which versions people run, how they got there, and what they have of their own: data, settings, add-ons. Then read the real difference since that version, not the commit titles, and list what the old world will notice:

- the shape or place of saved data, and what is written on first start;
- settings added, renamed, or with another default;
- commands, names, formats or behaviour others rely on, changed or gone;
- what must be there first: a runtime, a permission, another part's version;
- new things it sends, costs or asks of people.

An empty list is a finding too: say it is a plain swap.

## One thing, made once

- Build from a clean copy of a committed state. What you tested is the very file that goes out, not one built again later.
- The version stands in every place that shows it, and all of them agree. The number tells people one thing: can I update without doing anything? If not, it is the big number, and the first line of the notes says what to do.
- Open the finished package and list what is inside. Missing files, secrets, test keys, debug switches and someone's own data are all found there, not in the source.
- A number that has been out is never used again for something else.

## Try the meetings

Run each one that can happen here, with data like the real, made by the real old version:

1. **Nobody there:** a clean machine, by the written steps only.
2. **The last version there,** with data and edited settings: all still there, and right?
3. **A much older one there.** People skip versions.
4. **Both at once:** two servers mid-change, an old app calling a new service, a second window.
5. **Cut off halfway:** power, network, full disk. Does starting again finish it?
6. **Back again:** the old version opened on what the new one has written.

The last two are left out most, and hurt most.

## The way back

Write it before the way out: the exact steps, how long they take, what is lost. A backup counts once it has been restored somewhere.

Some steps have no way back: a data change, a published package, a store release, a message sent. Take those apart. First add the new beside the old, so that both versions work. Move over. Remove the old in a later release, when nobody needs it.

## Letting go

Few people first, then more, wherever the ground allows it. Decide beforehand which sign means "stop" (errors, starts that fail, slower answers, fewer finished orders), who is looking, and for how long. Then look at the real thing where its users are: the version it says it is, and one whole job done from end to end. A pipeline that ends green has only said that it ended.

## When it goes wrong

Stop the spread, then go back to the last good version, unless the new one has written data the old one cannot read; then switch off the broken part, or go forward with the smallest fix. Keep logs and state before they are overwritten. Tell the people it touched. Find the cause afterwards, and add the meeting that would have shown it.

Servers, stores, packages, plugins, desktop programs, games, devices, live databases, pipelines: `references/grounds.md`, the section that fits.

## Say it

Ready, or not and why. The version, what the old world will notice, which meetings were run and which were not, the way back, and the one command or button left for the user to press. Release notes speak to the people who use it: what they can do now, what they must do, what was mended. No commit titles.
