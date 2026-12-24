# The grounds

Read the section that fits. Written in December 2026: check store and registry rules in their own current documents.

## Servers and services

- Old and new run together for a while, always. The new one must read what the old one writes, and the other way round.
- Take a server out of the turn, let it finish what it holds, change it, ask it something real, put it back. Ready means it can do the work, not that the process is up.
- Settings and secrets come from the place it runs in, not from the package. Check at start that all are there, and refuse to start with a clear line if not.
- Keep the last good versions on the machine or in the registry. Point to an exact version or digest, never to "latest".
- A part switched off by a flag can go out early and be turned on later. Write down when the flag is to be removed.
- Browsers and proxies keep old files: give files names that change with their contents, and keep the old ones a while for pages still open.

## A live database

Separate releases, or steps with a pause between: add the new column or table, empty allowed; write to both; fill the old rows in small batches and compare; read from the new; stop writing the old, and in a later release remove it. Before each, ask what it locks and for how long, on a copy as large as the real one. Set a short lock limit, so that a waiting change does not stop everyone behind it.

## Libraries and packages

- Others' code is the old world. Removing or renaming anything public, raising the lowest runtime, or a stricter type is the big number. Announce it one version earlier with a warning that names the replacement.
- Pack it, install that file in an empty project outside the repository, and use it as a stranger would.
- Most registries let nothing be replaced and little be removed. Publish a trial version first where they allow one. A bad version is marked as bad and followed by a new one.
- Publish from the pipeline with short-lived rights rather than from a laptop with a lasting key.

## Plugins, mods and extensions

- There are two old worlds: the user's data, and the host. State the host versions it was tried on, and try the lowest and the highest.
- Never overwrite a settings file people edit. Add what is missing, keep what they wrote, and put a number in the file so the next version knows what it is reading.
- A reload is not a restart: old timers, listeners and classes may still be there.

## Phone and tablet stores

- A review can take days and there is no going back, only forward. Send early, release by hand, spread out by percent, and halt at the first bad sign.
- Old versions live for years. The service behind them keeps serving them, and can tell a very old one to update.
- Build number up on every upload. The signing key is kept in two places: losing it can mean losing the app.
- Permissions, privacy forms and pictures belong to the release.

## Desktop and command-line programs

- Signed and, on macOS, notarised, or people are warned off. Try the download on a machine that has never seen the program, not on the one that built it.
- Update by putting the new file beside the old and swapping it in one move, checked by its signature first. A running program may hold its own file, on Windows above all.
- Settings and data live in the user's own folders, not beside the program. Uninstalling says what it leaves.
- Scripts depend on a command's output, exit codes and flags. Those are public too.

## Games

- Saves are the most precious old data. Number the format, bring old ones up on load, write to a new file and only then replace, and keep the one before.
- Players and server must match: decide who is let in during the change, and warn before a restart. Never in the middle of an event or on a Friday night.

## Devices and firmware

Two slots: write the spare one, check it, start from it, and fall back by itself if it does not report healthy. Battery, power and a lost network are part of the test. A few devices you can touch go first.

## Pipelines

- The same steps on every run: clean checkout, exact dependency versions, test, build once, keep the file, move that same file from place to place.
- Only one release at a time, and two pushes do not cross.
- Code from strangers runs without secrets. Other people's build steps are fixed to an exact revision.
- The way back is a button too, and has been pressed.
