# Thai, Japanese and mixed text

The rules hold everywhere; the property names are CSS. Other toolkits have the same settings under their own names: line height, letter spacing, language of the text, font fallback. Two grounds differ:

- **Terminal:** Thai marks above and below take no column (but `ำ` takes one), Japanese letters take two. Pad by measured width, not by string length, and never cut between a letter and its mark.
- **Games, PDF and drawn text:** the engine must shape the text (HarfBuzz or the system's own), or Thai marks collide and land in the wrong place. The font file must hold every letter used, and Thai lines need a dictionary or hand-placed breaks. Look at `ปั๊ม` and `ที่อยู่` first.

## Thai

- **Height.** Vowels and tone marks stack above and below the letter. Start line height at 1.6 to 1.8 for body text and 1.3 to 1.45 for headings; Latin values cut or collide. In headings from about 36px up, the marks can reach past the line box and touch the text above or below, so give the heading space of its own on both sides. Look at a word that stacks both ways, such as `ที่อยู่`, `ผู้ใหญ่`, `น้ำ` or `ปั๊ม`.
- **Clipping.** `overflow: hidden`, a fixed-height button and `line-clamp` cut the top marks first. Give the box padding above rather than a taller line.
- **Spacing.** Leave `letter-spacing` at 0. Tracking pulls marks and vowels off their letters, and there is no upper case for it to serve. Reset it under `:lang(th)` wherever Latin labels are tracked.
- **Emphasis.** There are no capitals and no native italic: `text-transform` does nothing and a slant is faked. Use weight, size or colour.
- **Breaking.** Words are not separated by spaces; the browser breaks them from a dictionary, so set `lang="th"`. Never use `word-break: break-all`, which splits a word and can strand a vowel. Names and brands the dictionary does not know may split: wrap them in `white-space: nowrap` when short. In a headline, choose the breaks by hand with `<wbr>` or separate spans.
- **Size.** At the same `font-size`, Thai letters often look smaller than Latin ones. Compare the two side by side and raise the Thai, or use `size-adjust` in `@font-face`.
- **Loop or no loop.** Letters with loops (Sarabun, Noto Sans Thai Looped, Noto Serif Thai) read more easily in long text and feel more formal. Loopless ones (Kanit, Prompt, IBM Plex Sans Thai) feel modern and suit headings and interfaces; at small sizes some letters grow alike.
- **Numbers and dates.** Many Thai readers expect the Buddhist year (2026 is 2569). Follow what the product already uses and never mix the two unmarked. `Intl.DateTimeFormat('th-TH')` gives the Buddhist year unless told `th-TH-u-ca-gregory`.

## Japanese

- Set `lang="ja"`. Without it the same characters may be drawn in Chinese shapes.
- Line height 1.6 to 1.9 for body, lines of about 25 to 40 characters.
- `line-break: strict` keeps small kana and closing marks off the start of a line. `word-break: auto-phrase` breaks by phrase in Chromium; elsewhere headings need `<wbr>` or spans.
- Many weights look alike at small sizes, and no native italic exists. Use size, weight and space. For a tight heading, `font-feature-settings: "palt"` closes the gaps around kana and punctuation.
- The fonts are large. Load by `unicode-range` slices or use the system's own.

## Mixed lines

- Name the Latin face first and the Thai or Japanese face after it, so each letter finds its own. Check that the first face does not hold a poor version of the second script.
- Pick partners of like weight and stroke, not of like name. Look at one line holding both scripts and digits.
- The tallest script on the line sets the line height.
- Leave room: a label translated between Thai, Japanese, English or German can change length by half or more. Buttons grow with the words, not the words with the button.
