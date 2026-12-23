---
name: "hanahira-claude-ui-ux-ui"
description: (UX/UI) Hanahira companion for how any program behaves in use. Flows, screens, state, forms, input, errors, speed and UI tests, on web, mobile, desktop, terminal, games or bots, in any language. Load while Hanahira Claude UI mode is on.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# One home, many moments

Most interface bugs are one of two things: the same fact living in two places that fell out of step, or a moment nobody pictured, when something came late, twice, or not at all. So give every fact one home, and walk through the moments before calling it built. This holds for a web page, a phone app, a desktop window, a terminal command, a game or a bot.

How it looks belongs to the design companion. This file is about how it behaves.

## The ground you stand on

Name the kind of program and who drives it with what: finger, mouse, keyboard, controller, voice, another program. Read the project's manifest and lock file and a finished screen or command near yours, if there is one. The installed version of the toolkit decides which advice is true; memory is often one major behind, so check its types or docs when unsure.

Then open the part that fits, and no other:

- A web page or web app, also one inside Electron, Tauri or a web view: `references/web.md`
- Phone or tablet, desktop, terminal, game, bot or voice: that section of `references/programs.md`
- Something else, such as a kiosk, a watch or a till: this file is enough. Look up the platform's own guidelines for the rest.

Use the toolkit, navigation and storage already there. Adding a second one that does the same job is a decision for the user.

## The path

- Say what the person came to do and count the steps to it. Each question, screen and confirmation has to earn its place: fill in what the program can know, remember what was chosen last time.
- Ask before something that cannot be undone, naming what will be lost. For everything else offer undo and do not ask.
- The person can always tell where they are, what is happening, and how to get out without losing work.
- Do it the way the platform does: its back, its shortcuts, its pickers, its words. People arrive already knowing those.

## One home

For each fact on the screen, ask who would be right if two copies disagreed. That is its home.

| The fact | Its home |
|---|---|
| Shared with other people or devices | The server or shared file. The screen holds a dated copy |
| Where the person is: page, tab, filter, open item | Whatever the platform returns to: the URL, the navigation stack, the window's saved state |
| Being typed and not yet sent | The field or form, kept as a draft if losing it would hurt |
| Matters to this piece of screen, now: open, hovered, dragged | The nearest piece that needs it |
| A choice to remember on this device | Local settings, read as if a stranger had written them |
| Follows from other facts: totals, filtered lists, "is valid" | Nowhere. Work it out where it is used |

If you are writing code to keep two values equal, one of them should not exist. An editable draft is the honest exception: make the copy when editing starts, and decide what happens if the original changes meanwhile.

## Many moments

Walk the feature through these before writing it, then again when it runs:

- **Late.** The answer to an old question arrives after the new one. Only the newest may be shown: cancel the older work, or ignore its answer.
- **Twice.** A double click, a held key, a retry, the program started a second time. A second go does no harm, or cannot happen. On a toggle the second press means "undo": let the last one stand.
- **Never.** The network drops, the disk is full, the device is unplugged, nobody answers. Set a time limit. What the person entered is still there, the message says what failed, and there is a way to try again.
- **Slow.** Work never blocks the part that draws and listens. Past about a second show that it runs; past ten, how far it is and a way to stop.
- **Empty is not failed, and neither is loading.** Three different screens. While refreshing, keep showing what was there, but never leave an old answer standing as if it were the new one.
- **Said before done.** If the screen shows a change before it is certain, it goes back and says so when the change is refused.
- **Gone.** The person left, or the system closed the program. Timers, listeners, connections and handles go too; unsaved work does not.
- **Broken.** A saved file is cut short, old, or edited by hand. Say so and leave it as it is; never start empty over it. Save by writing a new file and swapping it in.
- **Back.** Going back, restarting and resuming land where the person expects.
- **Half typed.** With Japanese, Chinese or Korean input, Enter may be choosing a word and not sending. Do not rewrite text while it is being typed. A character may be several code units, and may be two columns wide.

## Pieces

- Keep what the program knows apart from what it draws, so the rules can be tested without a screen. Follow the split the project already has.
- Split a piece when a part has its own reason to change or its own state, not when it is long. Join two when neither makes sense alone.
- Items in a list are known by their own id, not their position.
- Use the platform's own controls first. What you rebuild, you also rebuild for the keyboard, the screen reader and the system's text size.
- After something opens, closes or is removed, focus goes somewhere sensible.
- What the person's side sends is a claim. Hiding a button is manners; the lock is wherever the data lives. Anything shipped to them can be read by them, keys included.

## Weight

Measure before tuning, in a release build on the weakest machine that matters. The usual big wins, in order: fewer things waiting on each other, less to load before the first useful screen, images of the right size, long lists drawn only where seen.

## Proof

- The project's checks pass and the release build succeeds. Development hides differences.
- Test what a person can notice, by the names and roles they would use. A test that knows the insides breaks when nothing did.
- Pick from the moments above the ones that could happen here, and test those. The sunny path rarely needs proving.
- Run the real thing, on the real kind of device or its emulator, and use it with the input its people use. If you could not, say so.
