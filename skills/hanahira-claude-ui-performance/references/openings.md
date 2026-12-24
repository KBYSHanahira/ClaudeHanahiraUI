# Openings by kind

Usual suspects, to check against the bill and not to apply unseen.

## Screens: web, mobile, desktop

- Slow first view: too much code before anything shows, pictures larger than their place, fonts that block, requests one after another that could go together, a server slow to answer. Load what the first view needs, and give media its size beforehand.
- Slow to react: long work on the thread that draws. Cut it into pieces, move it to a worker, or show the answer first and finish after.
- Jerky lists: drawing thousands of rows (draw those in view), measuring and changing layout in turns, redrawing everything as one value changes. Move with transform and opacity.
- Start of an app: open only what the first screen needs. Read files and settings off the drawing thread.

## Servers and APIs

- One query per row, connections opened each time, a pool too small or far too large, calls to others with no time limit, large answers unpaged or uncompressed, logging everything.
- As a machine nears full use, waiting grows steeply. Ask for the slow end at the load expected, not the speed of one request.
- Things kept for everyone must not be handed to the wrong person: the key holds user, language and rights.

## Databases

- An index for what is filtered, joined and sorted, equality columns first. Every index slows writes and takes room, so after looking at a full business cycle propose dropping the unused ones, never one that keeps values unique.
- A function around a column, a leading `%`, or a differing type hides the index. `OFFSET 100000` reads all it skips: go on from the last key.
- Many writes: one transaction in reasonable batches, or the bulk loader. Long ones hold locks.
- On a live table build indexes the way that does not block (`CONCURRENTLY` in PostgreSQL), and ask first.

## Jobs, scripts and data

- Searching a list in a loop, sorting in a loop, opening the same file or parsing the same date again, text grown piece by piece, a commit for each row, a process started for each item.
- Files too large for memory: read as a stream. Columns and vectors (SQL, pandas, polars, numpy) beat a loop over rows.
- A nightly job: do only what changed since the last run, as long as a full run gives the same.

## Games and live graphics

- The budget is the frame: 16.7 ms at 60 a second, 8.3 at 120, for the slowest frame, not the average. Things made and thrown away each frame cause hitches: reuse them.
- Fewer draw calls (batch, atlas, instances), less overdraw, simpler far things, collisions by grid or tree, work spread over frames.

## Builds, tests and containers

- Is the cache hit, and what breaks it? Copy the list of packages before the source. Run only what the change touches, and the independent parts at once.
- One slow test often sleeps or waits for a time limit.

## Memory

- What grows: caches with no limit, listeners never removed, closures that hold a screen, histories, whole files kept for one line.
- Batteries and small machines: fewer wake-ups, no polling where an event exists.

## Language models in the program

- Fewer and shorter calls: a stable beginning of the prompt so it can be cached, only the tools and text needed, a smaller model where a test shows it does, a limit on output. Stream so that the first words come soon. Independent calls go side by side.
