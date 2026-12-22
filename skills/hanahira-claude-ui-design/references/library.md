# Design library

A look-up of ready starting points: a direction to borrow when the subject gives none, a palette to adjust, a type pairing, the checks each platform expects, and which chart fits which question. Every entry is a start, not a finish: take one, then bend it toward the product with `direction.md`. Never apply two directions at once.

## Directions

Each line: what it feels like, where it fits, its type, its colour, its shape. Pick by the product and its audience, not by taste.

| Direction | Fits | Type | Colour | Shape and depth |
|---|---|---|---|---|
| **Instrument** | dashboards, monitoring, developer tools, finance back offices | a grotesque for labels, tabular figures, a mono for values | charcoal or paper neutrals, one signal accent, status hues only for state | hairline rules, square cells, no shadows, dense |
| **Editorial** | publishing, reports, portfolios, long reading | a serif display over a quiet sans text | ink on warm off-white, one deep accent | wide margins, a strong grid, large numerals, no cards |
| **Warm utility** | everyday apps, booking, local services | a rounded or humanist sans | cream base, one friendly mid-tone accent, soft secondary | medium radius, soft single shadow, generous touch targets |
| **Quiet premium** | luxury, hospitality, high-end retail | a light high-contrast serif, spaced capitals for labels | near-black and bone, a metallic or deep jewel accent used rarely | lots of space, thin lines, slow motion, few elements |
| **Bold block** | consumer launches, events, campaigns, youth products | a heavy condensed or geometric display | two or three saturated flats in large fields | hard edges or full pills, no gradients, big type |
| **Soft play** | children, learning, games, community | a round sans with friendly numerals | bright but not neon, pastel surfaces, one strong outline colour | large radius, thick outlines, a mascot or illustration doing the talking |
| **Clinical clear** | health, insurance, government, forms | a highly legible sans with large x-height | white and cool greys, one calm blue or green, strong state colours | plain fields, clear focus rings, high contrast, no decoration |
| **Night console** | developer products, security, AI tooling | a mono for headings and data, a plain sans for prose | deep blue-grey or warm-black surfaces, one luminous accent | thin borders, glow kept to focus only, grid lines |
| **Natural craft** | food, wellness, sustainability, makers | a characterful serif or a hand-drawn display, a soft sans text | earthy neutrals, leaf or clay accents, paper texture | uneven organic shapes used once, photography led |
| **Retro print** | music, culture, merch, nostalgia brands | a period display (slab, grotesk, script) | a limited ink set on tinted paper, misregistration used sparingly | halftone or grain, thick rules, stamped labels |

Directions to treat with care: glass and blur (fails contrast over busy backgrounds and costs performance), heavy neumorphism (controls lose their edges), and gradient meshes (date fast and read as a template). Use them only for one element, never as the whole language.

## Picking by product

- **Something people use all day** (an admin, an editor, a dashboard): Instrument or Clinical clear. Density and speed matter more than charm.
- **Something people read** (articles, documentation, reports): Editorial. The text column and its type are the design.
- **Something people buy** (a store, a pricing page): the brand's own direction; if none, Warm utility for everyday goods, Quiet premium for expensive ones. Product images lead, prices are tabular, the buy action is the only accent.
- **Something people trust with data or money** (banking, health, legal): Clinical clear, with Instrument for figures. Nothing playful near a number that matters.
- **Something people come back to for fun** (games, communities, learning): Soft play or Bold block, with a character or mascot carrying the voice.
- **Something technical sold to developers**: Night console or Instrument, with real code and real output in place of illustrations.

## Palettes

Starting values for light themes, each with its dark counterpart. Adjust hue toward the brand; keep the lightness steps. Every accent and muted value here passes 4.5:1 on its own surface; check again after any change.

| Palette | Base | Surface | Text | Muted | Accent | Dark base / surface / text / accent |
|---|---|---|---|---|---|---|
| **Paper and clay** | `#faf8f3` | `#f1ede4` | `#1f1d1a` | `#6d6860` | `#a14b2b` | `#1c1b19` / `#262522` / `#ece8df` / `#e08a63` |
| **Ink and signal** | `#f7f8fa` | `#eceff3` | `#14171c` | `#5e6672` | `#2860c2` | `#121418` / `#1b1e24` / `#e3e6eb` / `#6f9ff0` |
| **Forest ledger** | `#f6f7f2` | `#e9ece2` | `#1a1f1a` | `#5f675d` | `#276b43` | `#141814` / `#1d221d` / `#e2e7df` / `#6cc08f` |
| **Plum night** | `#f8f6fa` | `#eee9f2` | `#1d1822` | `#675f6e` | `#7a4fb8` | `#17141b` / `#211c26` / `#e8e2ee` / `#b496e6` |
| **Harbour** | `#f5f8f9` | `#e6eef0` | `#122025` | `#56676d` | `#0b6a76` | `#0f1a1d` / `#172427` / `#dde9ec` / `#4fc0cf` |
| **Sun market** | `#fffaf0` | `#fbefd8` | `#24190b` | `#74664f` | `#985c00` | `#1d170e` / `#282013` / `#f2e8d6` / `#f0b44c` |
| **Graphite mono** | `#f7f7f7` | `#ececec` | `#161616` | `#626262` | `#161616` | `#121212` / `#1c1c1c` / `#ececec` / `#f2f2f2` |

State colours, tuned to sit with any of them (light / dark): success `#287246` / `#5cc38a`, warning `#8f5a00` / `#e8b04a`, danger `#b3372f` / `#f07a70`, info `#2a66ab` / `#78a9e6`. State colour never carries meaning alone: pair it with an icon or a word.

Proportion: about 70% base and surface, 20% text and muted, 10% accent and state at most. An accent that appears everywhere stops pointing at anything.

## Type pairings

Open-licence families that ship on the web and in apps. Pick one row; check weights and scripts before committing.

| Pairing | Display | Text | Mono | Feels |
|---|---|---|---|---|
| Quiet tool | Inter | Inter | JetBrains Mono | neutral, precise |
| Editorial | Fraunces or Source Serif | Source Sans | IBM Plex Mono | literate, warm |
| Humanist | Nunito Sans | Nunito Sans | Fira Code | friendly, open |
| Technical | Space Grotesk | IBM Plex Sans | IBM Plex Mono | engineered |
| Premium | Cormorant | Lato | — | refined, light |
| Bold | Archivo Black | Archivo | — | loud, confident |
| Round play | Baloo 2 | Nunito | — | soft, young |

Thai companions: **Sarabun** (looped; body, formal documents), **Noto Sans Thai Looped** and **IBM Plex Sans Thai Looped** (body), **IBM Plex Sans Thai**, **Anuphan** and **Noto Sans Thai** (loopless; labels and headings), **Noto Serif Thai** (looped; serif body and headings), **Prompt** and **Kanit** (loud headings), **Chakra Petch** (technical display). Name the Thai face right after the Latin one in the stack; sizes and line height: `typography.md`.

## Platform checks

Before calling a screen done on each platform:

**Web**
- Works from 320px to wide desktop with no sideways scroll; zoom to 200% still works.
- Every control reachable and visible by keyboard; focus ring never removed without a replacement.
- Links look like links; buttons are `<button>`; inputs have labels, not placeholder-only.
- Respects `prefers-reduced-motion` and `prefers-color-scheme` when both themes exist.
- Images have sizes set (no layout jump) and real `alt` text; decorative ones `alt=""`.

**iOS**
- Touch targets at least 44×44pt; content inside the safe area, not under the notch or the home indicator.
- Dynamic Type: text grows with the system setting and layouts reflow instead of truncating.
- Native navigation patterns (back swipe, tab bar at the bottom); sheets dismiss as users expect.
- Dark mode and increased-contrast settings respected; VoiceOver labels on every icon button.

**Android**
- Touch targets at least 48×48dp; system back always does something sensible.
- Edge-to-edge drawing handles the status and navigation bars and the keyboard inset.
- Font scale up to 200% does not break layouts; TalkBack reads every control.
- Material motion and ripple feedback on touch, or a deliberate equivalent.

**Desktop apps**
- Keyboard shortcuts for frequent actions, shown in menus and tooltips; hover states on everything clickable.
- Resizes cleanly from a small window to a full screen; remembers its size and panes.
- Follows the system's light/dark and accent where users expect it to.

**Terminal and text interfaces**
- Works in 80 columns; meaning never carried by colour alone (a symbol or a word too).
- Readable on both light and dark terminal themes; no hard-coded black or white text.
- Long output paged or truncated with a way to see the rest.

## Interaction and motion

- Every action answers within 100ms: a pressed state, a spinner, or optimistic content. Beyond a second, show progress; beyond ten, let the user leave and come back.
- Motion explains a change (where something came from, where it went) and lasts 150–300ms; anything longer must be skippable. Ease out when things arrive, ease in when they leave.
- Hover may enrich, never hide the only way to an action: touch has no hover.
- An action that can be undone runs at once and offers undo; one that cannot asks once and names what will be lost.
- Empty states say what goes here and offer the first action; error states say what happened and what to do next, in plain words.

## Charts

Pick by the question the reader is asking. When one number answers it, show the number, not a chart.

| The question | Chart | Avoid |
|---|---|---|
| How does it change over time? | line (area if the total matters) | pie, 3D anything |
| Which is biggest? Ranking | horizontal bar, sorted | radar, unsorted bars |
| What makes up the whole? | stacked bar or a single 100% bar | pie with more than 4 slices |
| How do two measures relate? | scatter, with a trend line if one exists | dual-axis line |
| How is a value distributed? | histogram or box plot | averages alone |
| Where is it high or low? | heatmap or a map with a sequential scale | rainbow colour scales |
| How far toward a goal? | a bar against a target mark, or a plain figure | gauges and dials |
| Many series over time | small multiples, one per series | one chart with 8 lines |

Rules that hold for every chart: start bar axes at zero; label directly where possible instead of a legend; one accent for the series that matters, grey for the rest; units in the label; a table view for anyone who cannot see the chart.

## Before handing it over

- One direction, written in a few lines, and every screen follows it.
- Contrast checked in both themes; focus visible; targets large enough on touch.
- Real content tried: the longest name, the empty list, the error, the slow network.
- Rendered and looked at, at a phone width and a desktop width.
