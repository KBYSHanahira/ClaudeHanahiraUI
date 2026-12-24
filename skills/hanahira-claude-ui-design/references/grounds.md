# What each ground asks

Read the section for the ground at hand. Where the platform's current guidelines differ, they are right.

## Web

- Check at 360px and 1440px. Body text at least 16px on a phone, inputs too, or iOS zooms the page. Large text, for contrast, starts at 24px, or 18.66px bold.
- Targets 44px for thumbs, never under 24px. Real `button`, `a`, `label` and `input` elements bring focus and keys free.
- `min-width: 0` on flex and grid children that hold text; `font-variant-numeric: tabular-nums` for figures; `prefers-reduced-motion` and `prefers-color-scheme` obeyed.
- Tokens are custom properties: `--ink-quiet`. To see focus in a still picture, call `.focus()`.
- `contrast.js`, run in the page, lists the text it can measure that falls short; its header says what it misses.

## Phone and tablet

- Sizes are points on iOS and dp or sp on Android. Targets 44pt and 48dp. Body text about 17pt and 16sp, following the system's text size: look at it at the largest.
- Keep clear of notches, rounded corners, system bars and the keyboard. What the thumb presses most sits low.
- Use the platform's text styles, colours by role and symbols unless the product has its own. iOS and Android users expect different bars, sheets and back.
- Look at a small phone, a large one, a tablet, dark mode, and turned sideways if it turns.

## Desktop

- People sit close, with a mouse and keys, often all day. Denser is welcome: text of 12 to 14 units, rows of about 24 to 32, much in view at once.
- Take fonts, accent, spacing and light or dark from the system or the toolkit's theme. A web page in a window feels foreign.
- Decide what grows when the window does, and set the smallest window that still works. Look at 100% and 200% scaling, and in high contrast mode.
- Menus, right-click, tooltips with the shortcut, and cursors that change are part of the look.

## Terminal

- The grid is the layout: columns, blank lines, bold and dim. Align by columns, not characters, and keep to 80 wide or read the real width.
- Colour comes from the person's own theme: use the 16 named colours for meaning, and never set text colour without knowing the background. It must read with no colour at all.
- One mark that means something beats a frame. Box lines, symbols and emoji can be missing or double width: have a plain form.
- The theme owns the colours, so contrast cannot be measured: keep what matters in the default ink and let words carry the meaning.
- Look at 40 and 80 columns, very wide, and piped into a file. `tmux capture-pane -p` shows what a terminal really drew. Output that prints and ends has no focus to check.

## Games and screens across the room

- From a sofa, small text is lost: at 1080p start at about 28px and offer larger. Keep what matters inside the middle 90% of a television.
- The world is busy and moving. Text over it needs a plate, an outline or a shadow that holds over the brightest and the darkest scene.
- In play show only what changes the next decision, near where the eyes already are. The rest waits for a pause.
- Focus moves in four directions and is never lost. The look belongs to the game's world, not to a dashboard.

## Slides, print and pictures

- A slide holds one thought, read from the back of the room: 24pt or more, the point as its title.
- Print has no hover and no scroll. Body 9 to 12pt, margins that survive the printer, 3mm bleed if colour reaches the edge, pictures at 300 dpi, and it still works in grey.
- For a picture in fixed sizes, look at it at the size it will be seen, which is often a thumbnail.

## Voice, or no screen

The far look is the first sentence, the near read is its order, the touch is the answer to every word or press. Say the answer first and the choices last. A light or a sound means one thing only.
