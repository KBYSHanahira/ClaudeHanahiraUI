---
name: "hanahira-claude-ui-design"
description: (Design) Hanahira companion for how any program looks, on web, mobile, desktop, terminal, games or print. Layout, colour, type (Thai and Japanese too), motion, states, accessibility, restyling. Load while Hanahira Claude UI mode is on.
license: "Hanahira Claude UI License 1.0 — Copyright (c) 2026 Hanahira. No modified or rebranded copies. See LICENSE.txt"
---

# Three distances

People meet a screen from three distances. From across the room it is a shape and a mood. At reading distance it is words and order. Under the hand it is something that answers, or does not. Design each distance on purpose, in that order, and look at the result from each before handing it over.

For a design, the promise names the person, the moment and the one thing they came for: "a nurse on a night shift finds the next bed in one look".

## Before drawing

- **Know the ground.** Name what it runs on, how far the eyes are, and what does the pressing. `references/grounds.md` holds the sizes, limits and ways to look for web, phone, desktop, terminal, games, and slides or print: open it and read that one section.
- **Something is already there.** Read its tokens, components and two or three finished screens. New work speaks that language, even where you would have chosen another. A new look is only for when the user asks for one.
- **Nothing is there.** Take the look from the subject. Write down a few real things from its world: materials, tools, places, printed matter, the light people work in. Let one of them decide the colours, one the type, one the shapes and lines. Say the direction in a sentence before building.
- **The words come first.** Use the real text, numbers and names, or believable ones in the right language and length. A layout made around filler breaks when the truth arrives. Mark invented facts so nobody publishes them.

**The stranger test.** Put another company's name on it. If nothing feels wrong, the design is about nothing yet. The usual signs are whatever your hand does unasked: cream paper with a serif and a terracotta accent, near-black with one neon, a violet gradient, a row of three equal cards with an icon on each, a small spaced-out label over every heading, a card with a coloured stripe down its left side, everything rounded, everything centred. Each can be right when the subject calls for it. None is right for being first to mind.

## The carrier

A screen people remember has one element that could belong to nothing else, and that element does the work: it carries the very information they came for. A theatre plan with the free seats lit tells you where you can sit; the same theatre as a photograph tells you nothing. Find it before the layout:

- Ask what the subject itself uses to show this: its ticket, dial, map, shelf, score, seam.
- Put it in the first view on the smallest screen, together with the answer they came for. If it only fits further down, it is not the carrier yet.
- One is enough. Everything around it stays plain so that it can be heard.
- A tool used all day may need none: there, the carrier is the data itself, set so well that it reads at a glance.

## Far: the glance

- One thing wins. Decide what the eye lands on first, second and third, and make the steps between them large enough to see with your eyes half shut.
- Space groups things before lines and boxes do. Things that belong together sit closer to each other than to anything else. Add a box only when space has failed.
- Give colours jobs, not places: a ground, an ink, a quiet ink, one voice for "act here", and the states (good, careful, wrong). A colour with no job leaves. The voice colour stays rare, or it stops speaking.

## Near: the read

- Few sizes, clearly apart. If two sizes look nearly the same, one of them goes. Weight and tone do as much as size.
- Body text is the platform's own body size or larger, with lines of about 45 to 75 Latin letters. Figures that are compared line up: digits of equal width, aligned to the end.
- Contrast is measured, not judged: 4.5:1 for text, 3:1 for large text and for the edges and icons a person needs to see. Check the quiet ink and text over pictures first; they fail most.
- Labels say what happens: "Save address", not "Submit". An error says what is wrong and how to get out.
- Thai, Japanese or mixed text on the screen: open `references/scripts.md` before choosing fonts, sizes or line heights.

## Touch: the hand

- Everything that can be pressed or picked looks so, and answers at once: focus you can see, pressed, busy, disabled with a reason, and hover where there is a pointer. The platform's own controls bring most of this free.
- Targets fit what aims at them: a thumb needs far more room than a mouse, and a controller or a keyboard needs a clear next stop.
- Never by colour alone, never by hover alone. Every action works from the keyboard, in the order the eye reads.
- Motion explains where something came from or that something happened. It is short, it never holds the user up, and it goes when the system asks for less motion.

## The bad days

The screen in the picture has five tidy rows. Design the others too, those that can happen here: nothing yet, still loading, one item, a thousand, a name four times too long, a missing picture, failed, not allowed. An empty screen says what will be here and how to start.

## Every size and light

- Start from the smallest size it will meet, then let content decide where the layout changes. A large one is composed again, not stretched: use the room to put side by side what the small one had to stack, and let the carrier grow. Nothing is cut off or runs off the side, except something meant to scroll inside its own frame.
- A dark theme is a second painting, not the first one inverted: softer ink than pure white, layers told apart by lightness, accents tuned again, contrast measured again.
- Keep values in tokens named by job ("quiet ink", not "grey 500"), so a theme is one block and not a search.

## Look at it

Code that reads well can look wrong, so render it and look at the picture itself: the smallest and the largest size, each theme, with the longest real text and one bad day. For each picture ask:

1. **Far:** shrink it to a thumbnail. Is the first thing first?
2. **Near:** is anything clipped, colliding, orphaned, almost aligned, too faint?
3. **Touch:** walk through it with the keys or the controller. Can you always tell where you are? With only still pictures, render two or three controls in focus.

Then cover each line, border, icon and label in turn. If nobody would ask where it went, delete it. Fix, and look again until a look finds nothing. If no renderer is at hand, say in the receipt that it was never seen.
