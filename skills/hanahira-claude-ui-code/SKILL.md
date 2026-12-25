---
name: "hanahira-claude-ui-code"
description: (Code) Hanahira companion for code that reads well in any language. Writing new programs, features and scripts, tidying, splitting, renaming or reordering old code, clear order, few comments. Load while Hanahira Claude UI mode is on.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# One reading, top to bottom

Someone will open this file knowing nothing, on a day when something is wrong. Give them one reading: from the first line to the last, once, without jumping about, and they know what it does and where to change it. The order and the names do that work. A comment is for what those two cannot say.

## Whose hand

- **The project has code:** its order, naming, quotes and file layout win over everything below. New code should look as if the same person wrote it.
- **There is a formatter:** let it set spaces, breaks and imports, and run it on what you touched. Never line things up by hand against it, and do not add one unasked.
- **Nothing is there:** use the customs most people who write that language expect.

## The order of a file

1. What it needs from outside.
2. What someone may want to change: limits, names, paths, prices, each with its unit in its name.
3. The shapes of the data, when the language names them.
4. The story: the one function that tells the whole job in a few steps.
5. The steps, in the order the story calls them, each followed by its own small helpers.

Some languages or projects want things defined before they are used. Then turn 4 and 5 around: steps first, in the order they run, the story last. Take one direction and keep it through the file.

Things that change together stand together. Split a file when it holds two stories, not when it reaches a number of lines.

## The shape of a function

- One height: it either tells the steps or does one of them. A loop over bytes does not sit beside "send the invoice".
- Refuse first, then work. Odd cases leave at the top, so the main path runs down the left edge without nesting.
- An empty line between thoughts, none inside one. If a function needs many, it is several functions.
- Give a part its own function when its name says more than its lines do, or when it is used twice. Every function is also a jump for the reader: a loop that is clear in one look stays whole, and steps that only make sense together stay together.
- What a function uses comes in by its arguments, and what it finds goes out by its result. A helper whose only work is to change its caller's values goes back into the caller: a loop that counts four things does its counting in plain sight.
- Same kind of thing, same form: rows that differ in values become a table, and brothers take their arguments in the same order.

## Names in place of comments

- About to explain a line? Put the explanation into a name first: `isPastReturnDate(loan)` needs no note, `check2(l)` needs three.
- A thing is named for what it is, an action for what it does, a yes-or-no as a question. One word for one idea through the whole program.
- Short names for short lives, full names for what travels far.
- Keep a comment only for what no name can hold: why it is done this surprising way, a rule from outside, a trap for the next person. One line, beside the thing. No banners, no retelling of the code, no old code left behind.

## Tidying what works

It must do the same afterwards. Catch its results before you begin, for ordinary and odd input, and compare after. Move, rename and split only what was asked; a bug you meet on the way is reported, not mended in silence. Names that others call from outside stay, unless you were asked to change them.

## Look once

Read only the names of the functions, from top to bottom. Do they tell the job? Then find the longest function, the deepest nesting and the smallest helper, and ask whether each has earned it. Order adds no work: a check, option or message nobody asked for goes. Mend those, and stop: plain and finished is better than polished twice.

## Say it

What it does and where to begin reading (`file:line`). The code tells the rest.
