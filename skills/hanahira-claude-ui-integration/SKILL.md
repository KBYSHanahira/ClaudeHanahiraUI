---
name: "hanahira-claude-ui-integration"
description: (Integration) Hanahira companion for making any program work with outside services. APIs, webhooks, payments, sign-in with others, queues, timed jobs, syncing, retries, duplicates. Load while Hanahira Claude UI mode is on.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# Yes, no, or nobody knows

Ask another program to do something and there are three answers: yes, it is done; no, it is not; and silence, where nobody knows. Most code is written for the first two. The third is where people are charged twice, orders vanish and two systems quietly disagree. So at every place where your program talks to one you do not control, ask: *what do we do when we do not know?*

## Read the other side first

Work from its own current documents and a real answer from its test system, not from memory. Names, fields and limits that you could not check are called guesses, in the reply and at the place in the code.

Find out before writing: how it knows you; what it calls success and what each refusal means; its limits on rate and size; how a long list is cut into pages; whether the same request twice is safe, and by which key; how you can ask later what became of a request; which version you are tied to; what a call costs.

Then settle with yourself: for each fact both sides hold, which side is right when they differ? How late may the other learn of a change?

## Going out: five questions for each call

1. **How long do we wait?** Always a limit, shorter than the patience of whoever waits for us.
2. **Which answers are worth trying again?** Silence, "busy" and "my fault" are. "Your request is wrong" never is. Wait longer each time, unevenly, as long as they tell you to, and stop at a set count.
3. **What if it arrives twice?** Make a key for the *intention*, not for the attempt. Save it before the first try, and send the same one every time, after a crash too, while the other side still remembers it; after that, ask first. If the other side takes no key, ask it what it has before sending again.
4. **What if we never learn?** Keep it as "unknown", never as "failed". Something later asks the other side and settles it.
5. **What does the person see meanwhile?** "On its way" is honest. A second button press is not a second order.

A change on your side and a message to the other cannot be one step. Save the change and the intention to send together, in one write; let a worker send it, and mark it only when the yes has come.

## Coming in

- Prove who sent it before believing it: the signature, over the bytes exactly as they came, compared in constant time, and not too old.
- Save it, say "got it", then do the work. A slow answer makes them send again.
- Expect it twice, late, in the wrong order, or never. Remember the ids already handled, in the same write as their effect. Take the message as a hint and fetch the present state when the order matters. Now and then ask for what you missed.

## At the door

- Turn their words into yours in one place: their names, codes and odd shapes go no further. When they change, one file changes.
- Read strictly what you need and let the rest pass. A new field breaks nothing. A new kind or state is kept aside and shouted about, not guessed.
- Ids are text. Money has a currency and an exact unit: ask whether 100 is one or a hundred. Times have a zone.
- Keys for test and live are kept apart, each with the least rights that do, out of code and logs. The log holds both sides' ids for each exchange, so that a person can follow one from end to end.

## When they are down

They will be. Decide for each: do without, use the last known answer and say its age, or keep it for later. A slow neighbour is worse than a dead one: cap how many calls may wait at once, and stop asking for a while when most fail. What gives up for good lands where a person sees it and can send it again.

Payments, sign-in, webhooks, queues, timed jobs, mail, files, devices, bots, AI models, or offering an interface yourself: `references/kinds.md`, the section that fits.

## Prove it

Write a small stand-in for the other side and make it behave badly: slow, "busy", refusing, talking nonsense, sending twice, and the one that matters most, **doing the work and then losing the answer**. After each, count on both sides: exactly one effect. Kill your own program between two steps, start it again, and count again.

Real money, real messages to people and live accounts are asked for first.

## Say it

What talks to what, and which side is right about each fact. What happens on silence, on a refusal, and twice. What was run against a stand-in, what against their test system, and what never against the real one. Then what the user has to set up: keys, addresses to register, limits to ask for.
