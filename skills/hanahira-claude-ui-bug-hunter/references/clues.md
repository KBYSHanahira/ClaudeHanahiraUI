# Clues

Open the section that matches what is seen. Each is a list of usual places to look first, not a list of answers.

## Comes and goes

- Two things race: run it a hundred times, under load, with a delay put in at the suspect place. If a delay changes how often it fails, order matters.
- Something is left over: run it alone, then after the others, then in another order. Shared files, ports, globals, caches, a database not cleaned.
- Time decides: midnight, month end, summer time, a token running out, a timeout just too short.
- No order was promised: sets, maps, folders, a query without `ORDER BY`.
- Log a number for each request or run and the time to the millisecond, then wait for it with the net already out.

## Only there, not here

- Compare, do not guess: versions, settings, environment, rights, language, time zone, free disk and memory, screen size.
- Upper and lower case in file names, `/` and `\`, line ends, text encoding.
- A release build drops, renames and reorders. The one that fails may not be the one you are reading: print its version.
- Their data: the oldest account, the largest, the one with an empty field or an emoji.

## Slow, or grows until it dies

- Measure where the time goes before touching anything. It is seldom where one thinks.
- One question asked in a loop, a missing index, a file read whole, work repeated on every draw.
- Growing memory: take two pictures some time apart and compare what there is more of. Listeners, caches without a limit, lists nobody empties.
- Hanging and using no processor: it waits for a lock, a reply without a time limit, or a full pipe. Take a stack dump. Hanging at full speed: a loop whose end never comes.

## Wrong numbers, text or dates

- Money in floating point, rounding each part and not the sum, whole-number division, a number too big for its type.
- Text cut inside a character, compared without the same normal form, sorted or upper-cased by another language's rules.
- A date without its zone, a month counted from 0, "one month later" from the 31st, the Buddhist year.

## By kind of program

- **Web:** the console, the network panel and the real response first. An old answer landing last, a cached file, a state changed in place, a server and browser that draw differently.
- **Phone:** the device's own log. The app closed in the background, a refused permission, the screen turned, an old version still in use.
- **Desktop:** touching the screen from another thread, scaling, a second screen gone, a path with a space or Thai letters.
- **Terminal and scripts:** `set -x`, exit codes, quoting, a variable that is empty, a failure lost in a pipe, another `PATH` under cron.
- **Server and database:** follow one request by its number through every log. Used-up connections, a lock, a half-done migration, a job run twice.
- **Network:** go up a layer at a time: name, address, route, port, certificate, answer. Test from both ends. A stale DNS answer and a packet size too large look like "sometimes".
- **Games:** frame time and fixed step mixed, objects destroyed but still held, the order scripts wake in, a value that only breaks at low or high frame rates.
- **Programs with a model inside:** save the exact input and output. Is it the prompt, the data fetched, a cut-off answer, or the code reading it? Try the same input several times before judging a change.
