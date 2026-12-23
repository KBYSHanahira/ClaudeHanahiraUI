---
name: "hanahira-claude-ui-performance"
description: (Performance) Hanahira companion for making any program faster and lighter. Slow starts, screens, queries, jobs and builds, high CPU, memory growth, stutter, load, cost, profiling. Load while Hanahira Claude UI mode is on.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# Where the time goes

Time is spent like money: in a few large sums and many small coins. Get the bill first. People, and models too, guess the large sums wrong, and an hour spent making a coin smaller changes nothing anyone can feel.

## Name the wait

Say who waits, for what, and how long would be fine: "opening the list takes 4 s on a cheap phone, under 1 s would do". Pick the one number that shows it: time to finish, the slowest one in twenty, frames missed, memory at the end of the day, money a month. Without a goal, take the wait people meet most often.

Then make it repeatable: one command, real sizes of data, the kind of machine that suffers. Keep the output of the slow version too, whole and saved: it is how you prove later that nothing but the time has changed.

## Get the bill

- First split: is it **working** (processor busy) or **waiting** (disk, network, database, a lock, a timer)? Comparing processor time with clock time tells you. A faster loop never helped a program that waits.
- Then a profiler, a trace or a query plan, whichever shows this kind. `references/bill.md` has the tool for each platform. No tool at hand: timestamps around the big steps, then inside the largest.
- Run it at two sizes, one double the other. Time that doubles is honest work; time that grows fourfold is a loop inside a loop, and it will be the whole bill one day whatever its share is now.
- Write the bill down: each part and its share. The most you can win from a part is its share. Leave alone what is under a twentieth, however ugly.

## Pay less

Take the largest item and go down this list. The first ones win the most and cost the least.

1. **Not at all.** Is the result used? By everyone, now, all of it?
2. **Once.** The same question asked again in a loop: move it out, or look it up in a map made beforehand.
3. **Together.** A thousand small trips to a database, disk or network become one or a few.
4. **Less of it.** Only the columns, rows, pixels and bytes needed. An index, a page, a smaller picture.
5. **A better way.** Another structure or algorithm, or the platform's own routine for this.
6. **Earlier or later.** Prepared beforehand, or after the person has their answer.
7. **Side by side.** Only for parts that do not need each other, with a limit on how many at once.
8. **Kept.** A cache comes late, as it adds a way to be wrong: say what makes an entry stale, who clears it, and how large it may grow.
9. **A tighter loop, or a bigger machine.** Last.

Large items that the bill shows plainly and that do not touch each other can be mended in one go. Where you are unsure, or the win is small, change one thing, measure, keep it or take it back: a change that wins nothing you can measure goes back, however clever. Then get a new bill, as the shares have moved. Stop at the goal.

Openings by kind of program (screens, servers, databases, games, jobs, builds, memory): `references/openings.md`, the section that fits.

## The same, only faster

A quick wrong answer is a new bug. Before swapping one way for another, read what the old one quietly promised, and keep it: which of two equals wins, first or last; the order of results; how nothing, empty and duplicates are treated; which bad input was passed over in silence; rounding; what is already saved when it stops halfway; who may see what. Compare the output with the saved one, on more than one set of data, with the odd cases in it.

Do not trade away safety for speed without asking: checks on input, durable writes, encryption, permissions, accessibility.

## Measure honestly

- Warm up, then run several times. Give the middle value and the spread. A gain smaller than the spread is not a gain.
- Before and after on the same machine, the same data, the release build, nothing else running, one after the other.
- An average hides the people who wait longest. Look at the slow end.
- Heavy load against something live is asked for first, with its size and length. Use a copy.

## Say it

Before and after for the number that was named, and how it was measured. Then each change with what it won, worst item first, and where the time goes now. If something got larger in exchange (memory, code, stale data), say so. What was not measured is called a guess.
