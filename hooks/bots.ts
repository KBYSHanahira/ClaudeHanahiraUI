// The band's characters: the octopus in the header, and the crew it leads while Claude works, one
// for each skill loaded, in the skill's colour and with its tool in hand. Smooth shapes, no gradients:
// the bodies follow the app's theme, the tools keep their own colours in both. They sit on the
// ledger's hairline, which the band draws right under the header (on a narrow pane the controls come between).

import { EASE, HUE, INK, MOTION, motionStyle, oneShot, themeStyle } from './chat'

/** What the tools and faces are made of: the same in both themes, and readable on both grounds. */
const PAINT = {
  paper: '#fffdf8',
  ink: '#1f1e1d',
  casing: '#57544e',
  steel: '#c4bfb0',
  shade: '#8c887c',
  glass: '#d6e6f4',
  blue: '#74a8dc',
  green: '#94bd6c',
  gold: '#edb95e',
  red: '#e8666f',
}

const dot = (x: number, y: number, r: number, fill: string, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${more}/>`
const box = (x: number, y: number, w: number, h: number, r: number, fill: string, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${more}/>`
const shape = (d: string, fill: string, more = '') => `<path fill="${fill}"${more} d="${d}"/>`
const line = (d: string, stroke: string, w: number, more = '') => `<path fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more} d="${d}"/>`

const BLINK =
  `@keyframes blink{0%,44%,50%,100%{transform:scale(1,1)}47%{transform:scale(1,.12)}}` +
  `.blink{transform-box:fill-box;transform-origin:center;animation:blink ${MOTION.blinkMs}ms linear infinite}`

const picture = (width: number, height: number, body: string, css: string) => ({
  svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMinYMid slice">${body}${css ? motionStyle(css) : ''}${themeStyle(body)}</svg>`,
  width,
  height,
})

// The octopus is drawn on a 64 by 44 grid, its arms from the back one forward: where each leaves the head, and its line.
const ARMS = [
  { at: '19px 27px', d: 'M19 27C18 34 13 37 7.5 33' },
  { at: '45px 27px', d: 'M45 27C46 34 51 37 56.5 33' },
  { at: '26px 29px', d: 'M26 29C26 37 22 41 16.5 39.8' },
  { at: '38px 29px', d: 'M38 29C38 37 42 41 47.5 39.8' },
  { at: '32px 29px', d: 'M32 29V40' },
] as const
// The arm that holds a tool, in place of the second.
const HOLDING = 'M45 28C53 32 60 28 58.5 18'

/** The octopus: its arms, then its head and face. `eye` is the class its open eyes move by, null for shut ones. */
const octopus = (skin: string, eye: string | null, isHolding = false) =>
  ARMS.map(({ d }, i) => (isHolding && i === 1 ? '' : `<g class="arm a${i}">${line(d, skin, 5.4)}${line(d, '#000', 5.4, ' stroke-opacity=".12"')}</g>`)).join('') +
  `<g class="head">` +
  shape('M32 2C44 2 50.5 9.5 50.5 19C50.5 25 48.9 27.5 47.3 30.2Q46.2 32 44 32H20Q17.8 32 16.7 30.2C15.1 27.5 13.5 25 13.5 19C13.5 9.5 20 2 32 2Z', skin) +
  shape('M14.4 24C14.9 26.3 15.8 28.6 16.7 30.2Q17.8 32 20 32H44Q46.2 32 47.3 30.2C48.2 28.6 49.1 26.3 49.6 24C44 28.6 20 28.6 14.4 24Z', '#000', ' fill-opacity=".13"') +
  dot(22, 9.4, 2.5, '#fff', ' fill-opacity=".34"') + dot(27, 6, 1.4, '#fff', ' fill-opacity=".34"') +
  dot(18.8, 24.8, 2, '#fff', ' fill-opacity=".4"') + dot(45.2, 24.8, 2, '#fff', ' fill-opacity=".4"') +
  (eye === null
    ? line('M21 20.5Q24.5 23.5 28 20.5M36 20.5Q39.5 23.5 43 20.5', PAINT.ink, 1.9)
    : [24.5, 39.5].map(x => `<g class="${eye}">${dot(x, 20, 3.5, PAINT.ink)}${dot(x + 1.2, 18.7, 1.2, '#fff')}</g>`).join('')) +
  line('M29.3 25Q32 27.5 34.7 25', PAINT.ink, 1.5) +
  '</g>'

// The arms ripple one after the other; `lag` sets an octopus out of step with the others.
const ripple = (ms: number, deg: number, lag = 0) =>
  `@keyframes ripple{0%,100%{transform:rotate(-${deg}deg)}50%{transform:rotate(${deg}deg)}}.arm{animation:ripple ${ms}ms ${EASE.inOut} infinite}` +
  ARMS.map(({ at }, i) => `.a${i}{transform-origin:${at};animation-delay:-${Math.round(lag + ([0, 0.55, 0.2, 0.75, 0.4][i]!) * ms)}ms}`).join('')

/**
 * The octopus in a mood, each a loop in a picture that holds no figure (so it never restarts):
 * - `cast`, while Claude works: its arms ripple, it bobs and blinks, and bubbles rise beside it;
 * - `sleep`, idle a while: eyes shut, ten slow breaths, each with a small z rising from beside its head, then quite still;
 * - `rest`: still.
 * As a turn ends (`end`, the one-shot's age and how it ended) it throws two arms up twice when it went
 * well, wide-eyed, and winces, eyes squeezed, when it failed. Every motion stays inside the picture.
 */
export type Mood = 'rest' | 'cast' | 'sleep'
export const MARK = { width: 48, height: 33 }
export const markSvg = (mood: Mood = 'rest', end: { age: number | null; as: 'done' | 'error' | 'stopped' } | null = null) => {
  const delay = mood !== 'rest' || !end ? null : oneShot(end.age, MOTION.endMs)
  const cheer = delay !== null && end?.as === 'done'
  const wince = delay !== null && end?.as === 'error'
  const body = octopus(HUE.clay, mood === 'sleep' ? null : mood === 'cast' ? 'blink' : cheer ? 'glad' : wince ? 'wince' : 'eye')
  // Unseen at rest.
  const more =
    mood === 'cast'
      ? ([[56, 24, 2.2], [60, 27, 1.4], [7, 24, 1.8]] as const).map(([x, y, r], i) => `<g class="bubble b${i}" opacity="0"><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${HUE.sky}" stroke-width="1.2"/></g>`).join('')
      : mood === 'sleep'
        ? `<g class="zee" opacity="0">${line('M54 6H60L54 12.5H60', INK.label, 1.7)}</g>`
        : ''
  const css =
    mood === 'cast'
      ? BLINK +
        ripple(MOTION.conductMs, 8) +
        `@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.2px)}}.head{animation:bob ${MOTION.conductMs}ms ${EASE.inOut} infinite}` +
        `@keyframes bubble{0%{opacity:0;transform:translateY(4px)}25%,60%{opacity:.9}100%{opacity:0;transform:translateY(-20px)}}.bubble{animation:bubble ${MOTION.conductMs * 2}ms ${EASE.out} infinite}` +
        `.b1{animation-delay:-${Math.round(MOTION.conductMs * 0.7)}ms}.b2{animation-delay:-${Math.round(MOTION.conductMs * 1.3)}ms}`
      : mood === 'sleep'
        ? `@keyframes breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.015,.965)}}.head{transform-origin:32px 32px;animation:breathe ${MOTION.sleepMs}ms ${EASE.inOut} 10}` +
          `@keyframes zee{0%{opacity:0;transform:translateY(5px)}25%{opacity:.9}100%{opacity:0;transform:translateY(-3px)}}.zee{animation:zee ${MOTION.sleepMs}ms ${EASE.out} 10}`
        : cheer
          ? `@keyframes cheer{0%,45%,100%{transform:rotate(0)}22%,70%{transform:rotate(62deg)}}@keyframes cheer2{0%,45%,100%{transform:rotate(0)}22%,70%{transform:rotate(-62deg)}}` +
            `.a0{transform-origin:${ARMS[0].at};animation:cheer ${MOTION.endMs}ms ${EASE.inOut} ${delay} both}.a1{transform-origin:${ARMS[1].at};animation:cheer2 ${MOTION.endMs}ms ${EASE.inOut} ${delay} both}` +
            `@keyframes glad{0%,100%{transform:scale(1,1)}20%,75%{transform:scale(1.18,1.18)}}.glad{transform-box:fill-box;transform-origin:center;animation:glad ${MOTION.endMs}ms ${EASE.inOut} ${delay} both}`
          : wince
            ? `@keyframes wince{0%,100%{transform:scale(1,1)}25%,70%{transform:scale(1.2,.15)}}.wince{transform-box:fill-box;transform-origin:center;animation:wince ${MOTION.endMs}ms ${EASE.inOut} ${delay} both}`
            : ''
  return picture(MARK.width, MARK.height, `<g transform="scale(.75)">${body}${more}</g>`, css)
}

/** The tools of the trades, each round (0, 0) and no more than 7.5 from it. */
export const TOOLS = {
  laptop:
    box(-6, -6.5, 12, 9, 1.6, PAINT.casing) + box(-4.8, -5.3, 9.6, 6.6, 0.8, PAINT.ink) +
    line('M-3.2 -3.4H-.6', PAINT.gold, 1.1) + line('M1.2 -3.4H3.4', PAINT.blue, 1.1) + line('M-3.2 -1H2', PAINT.green, 1.1) +
    box(-7.4, 2.8, 14.8, 2.4, 1.2, PAINT.steel),
  brush: `<g transform="rotate(38)">${box(-1.1, -0.5, 2.2, 7.8, 1.1, PAINT.gold)}${box(-1.8, -2.6, 3.6, 2.6, 0.5, PAINT.steel)}${shape('M-1.8 -2.6C-2.8 -5 -.6 -5.6 0 -7.5C1.2 -5.6 2.8 -5 1.8 -2.6Z', PAINT.red)}</g>`,
  page:
    box(-7, -5.8, 14, 11.6, 1.8, PAINT.paper) + shape('M-7 -2.8V-4A1.8 1.8 0 0 1 -5.2 -5.8H5.2A1.8 1.8 0 0 1 7 -4V-2.8Z', PAINT.blue) +
    dot(-5, -4.3, 0.7, PAINT.paper) + dot(-3, -4.3, 0.7, PAINT.paper) + box(-5, -1, 4, 5, 0.8, PAINT.steel) + line('M1 -.4H5', PAINT.shade, 1) + box(0.6, 1.6, 4.6, 2.4, 1.2, PAINT.green),
  shield: shape('M0 -7L6 -4.8V-.4C6 3.6 3.4 5.8 0 7.2C-3.4 5.8 -6 3.6 -6 -.4V-4.8Z', PAINT.blue) + shape('M0 -7L6 -4.8V-.4C6 3.6 3.4 5.8 0 7.2Z', '#000', ' fill-opacity=".12"') + line('M-2.6 .1L-.6 2.2L2.9 -2.2', PAINT.paper, 1.7),
  lens: line('M2.6 2.6L6.2 6.2', PAINT.casing, 2.6) + dot(-1.4, -1.4, 5, PAINT.glass) + `<circle cx="-1.4" cy="-1.4" r="5" fill="none" stroke="${PAINT.shade}" stroke-width="1.8"/>` + line('M-4 -2.2A3 3 0 0 1 -2 -4.2', PAINT.paper, 1.2),
  nodes: line('M-4.5 3.8L0 -4.4L4.8 3.4L-4.5 3.8', PAINT.shade, 1.4) + dot(0, -4.4, 2.7, PAINT.blue) + dot(-4.5, 3.8, 2.7, PAINT.green) + dot(4.8, 3.4, 2.7, PAINT.gold),
  dial: dot(0, 0, 7, PAINT.casing) + dot(0, 0, 5.4, PAINT.paper) + line('M-3.4 2.4A4.2 4.2 0 0 1 -1.2 -4', PAINT.green, 1.4) + line('M1.2 -4A4.2 4.2 0 0 1 3.9 1', PAINT.red, 1.4) + line('M0 .6L2.3 -2.2', PAINT.ink, 1.4) + dot(0, 0.6, 1.1, PAINT.ink),
  drum:
    shape('M-5.8 -4.4V4.4C-5.8 7.6 5.8 7.6 5.8 4.4V-4.4Z', PAINT.blue) + `<ellipse cy="-4.4" rx="5.8" ry="2.3" fill="${PAINT.glass}"/>` +
    line('M-5.8 -.8C-5.8 1.8 5.8 1.8 5.8 -.8M-5.8 2.6C-5.8 5.2 5.8 5.2 5.8 2.6', PAINT.paper, 1.1),
  crate: shape('M0 -6.8L6.4 -3.6V3.6L0 6.8L-6.4 3.6V-3.6Z', PAINT.gold) + shape('M0 -.4L6.4 -3.6V3.6L0 6.8Z', '#000', ' fill-opacity=".2"') + shape('M0 -6.8L6.4 -3.6L0 -.4L-6.4 -3.6Z', '#fff', ' fill-opacity=".3"') + line('M-3.2 -5.2L3.2 -2V1', PAINT.paper, 1.3),
  // Two halves of a coupling about to meet: pins on the one, sockets in the other.
  plug:
    `<g transform="rotate(-35)">${line('M-7.4 0H-5', PAINT.shade, 1.8)}${box(-5.4, -3.6, 4, 7.2, 1.4, PAINT.green)}${line('M-1.4 -1.7H.7M-1.4 1.7H.7', PAINT.steel, 1.3)}${box(1.6, -3.6, 4, 7.2, 1.4, PAINT.blue)}${line('M5.6 0H7.4', PAINT.shade, 1.8)}</g>`,
  // Two braces round three lines set in steps.
  braces:
    line('M-4.4 -6.4C-6.6 -6.4 -5.6 -1.6 -7.4 0C-5.6 1.6 -6.6 6.4 -4.4 6.4M4.4 -6.4C6.6 -6.4 5.6 -1.6 7.4 0C5.6 1.6 6.6 6.4 4.4 6.4', PAINT.shade, 1.9) +
    line('M-2.9 -3.6H1.2', PAINT.blue, 1.9) + line('M-1.2 0H2.9', PAINT.green, 1.9) + line('M-2.9 3.6H.2', PAINT.red, 1.9),
  globe: dot(0, 0, 6.6, PAINT.blue) + line('M-6 -2H6M-6 2H6M0 -6.2C-3.6 -3 -3.6 3 0 6.2C3.6 3 3.6 -3 0 -6.2', PAINT.paper, 1.1),
  book: shape('M0 -4.2C-2 -5.8 -5 -5.8 -7.4 -5V4.6C-5 3.8 -2 3.8 0 5.4C2 3.8 5 3.8 7.4 4.6V-5C5 -5.8 2 -5.8 0 -4.2Z', PAINT.paper) + line('M0 -4V5M-5.2 -2.6L-2.2 -2.2M-5.2 .2L-2.2 .6M5.2 -2.6L2.2 -2.2M5.2 .2L2.2 .6', PAINT.shade, 1),
} satisfies Record<string, string>
type Tool = keyof typeof TOOLS

/** Each skill's colour and its tool; one not named here gets a colour picked from its name. */
const PARTS: Record<string, readonly [string, Tool]> = {
  core: [HUE.clay, 'laptop'],
  design: [HUE.brick, 'brush'],
  'ux-ui': [HUE.sky, 'page'],
  'cyber-security': [HUE.plum, 'shield'],
  'bug-hunter': [HUE.moss, 'lens'],
  infrastructure: [HUE.sand, 'nodes'],
  performance: [HUE.brick, 'dial'],
  'data-analysis': [HUE.sky, 'drum'],
  release: [HUE.moss, 'crate'],
  integration: [HUE.plum, 'plug'],
  code: [HUE.sand, 'braces'],
}
export const NAMED_PARTS = Object.keys(PARTS)
const hashOf = (name: string) => [...name].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 0)
const partOf = (part: string): readonly [string, Tool] => {
  if (Object.hasOwn(PARTS, part)) return PARTS[part]!
  const hues = [HUE.sky, HUE.moss, HUE.sand, HUE.brick, HUE.plum]
  return [hues[hashOf(part) % hues.length]!, 'laptop']
}
/** The colour of a part's octopus, as its square in the skills row shows it; clay for the core. */
export const partTint = (part: string) => partOf(part)[0]

/** Who works: every part loaded, once, the core first; `null` is the one of the mode OFF. */
export const crewMembers = (on: boolean, loaded: readonly string[]): (string | null)[] => {
  if (!on) return [null]
  const parts = new Set(loaded.length ? loaded : ['core'])
  return [...(parts.delete('core') ? ['core'] : []), ...parts]
}

/**
 * The crew in the header's open middle while Claude works: one octopus for each skill loaded, whatever
 * the level, in its colour and with its tool. One works there while the mode is OFF. A loop with no
 * figure in it, and a picture for each: the same on every redraw, so a skill loading adds one more
 * without starting those before it over. They take only room the header has free: those that do not
 * fit are not shown. Its name sets each out of step with the others, so where it stands never changes
 * its picture.
 */
export const CREW = { height: 33, seat: 41 }
export const crewSvg = (member: string | null) => {
  const name = member ?? 'core'
  const { body, css } = workerArt(name, ...partOf(name))
  return picture(CREW.seat, CREW.height, body, css)
}

/**
 * One octopus at its work, drawn in a seat (CREW): the markup and the motion that goes with it, so
 * the header's crew and an agent's card draw the same character. `seed` sets it out of step with the others.
 */
const workerArt = (seed: string, skin: string, tool: Tool) => {
  const beat = (hashOf(seed) % 97) / 97
  const round = MOTION.codeMs
  const lag = Math.round(beat * round)
  const body =
    `<g transform="translate(-2 7.8) scale(.56)">${octopus(skin, 'blink', true)}<g class="hold">${line(HOLDING, skin, 5.4)}<g transform="translate(57 7) scale(1.7)">${TOOLS[tool]}</g></g></g>`
  const css =
    BLINK.replace(' infinite}', ` -${Math.round(beat * MOTION.blinkMs)}ms infinite}`) +
    ripple(round, 7, lag) +
    `@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.2px)}}.head{animation:bob ${round / 2}ms ${EASE.inOut} -${lag}ms infinite}` +
    `@keyframes hold{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(4deg)}}.hold{transform-origin:45px 28px;animation:hold ${round / 2}ms ${EASE.inOut} -${lag}ms infinite}`
  return { body, css }
}

/** What an agent's type, or the words it was asked in, say of its trade: the first that matches. */
const TRADES: readonly (readonly [RegExp, Tool])[] = [
  [/(?<![a-z])(?:secur|vuln|pentest)|ความปลอดภัย/i, 'shield'],
  [/(?<![a-z])(?:review|verif|check|audit|debug|bugs?\b|tests?\b|tester|testing)|ตรวจ|รีวิว|ทดสอบ|บั๊ก/i, 'lens'],
  [/(?<![a-z])(?:design|ui\b|css\b|layout|style)|ดีไซน์|ออกแบบ/i, 'brush'],
  [/(?<![a-z])(?:data|sql|schema|migrat)|ฐานข้อมูล/i, 'drum'],
  [/(?<![a-z])(?:perf\b|performance|slow|speed|bench)/i, 'dial'],
  [/(?<![a-z])(?:deploy|docker|release|ci\b)/i, 'crate'],
  [/(?<![a-z])(?:explor|search|find|map|scout|fetch|web|research)|ค้น|สำรวจ/i, 'globe'],
  [/(?<![a-z])(?:plan\b|planning|guide|docs?\b|document|writ|read\b|reading)|วางแผน|เขียน|อ่าน/i, 'book'],
]

/**
 * An agent as one of the crew, for its card: in the colour of what it runs on (`skin`), with the tool
 * of its trade, read from its type, then its name; a coder's laptop with no trade to read. A guess,
 * and only a picture: the words on the card are the facts.
 */
export const helperArt = (a: { id: string; type: string; name: string }, skin: string) => {
  const trade = TRADES.find(([re]) => re.test(a.type)) ?? TRADES.find(([re]) => re.test(a.name))
  return workerArt(a.id, skin, trade?.[1] ?? 'laptop')
}

/**
 * A command running in the background, for its card: no octopus but the machine it runs on, a
 * terminal in a crew seat with a title bar in the card's colour. While it runs its output prints line
 * by line and its cursor winks; at rest every line is there.
 */
export const terminalArt = (tint: string) => {
  const print = (n: number, body: string) => `<g class="print p${n}">${body}</g>`
  const body =
    box(17, 25, 7, 6, 0, PAINT.shade) + box(11, 29.5, 19, 3.5, 1.75, PAINT.steel) +
    box(2, 1, 37, 25, 3.5, PAINT.casing) + box(4, 3, 33, 21, 2, PAINT.ink) + shape('M4 8V5A2 2 0 0 1 6 3H35A2 2 0 0 1 37 5V8Z', tint) +
    dot(7, 5.5, 1.1, PAINT.paper) + dot(10.5, 5.5, 1.1, PAINT.paper, ' fill-opacity=".6"') + dot(14, 5.5, 1.1, PAINT.paper, ' fill-opacity=".35"') +
    // The prompt and what was typed, two lines of output, and the cursor waiting on the last.
    line('M7 10.5L8.5 11.7L7 12.9', PAINT.green, 1.1) + line('M12 11.7H22', PAINT.paper, 1.3) + line('M25 11.7H30', PAINT.gold, 1.3) +
    print(0, line('M7.2 15.4H15', PAINT.blue, 1.3) + line('M18 15.4H31', PAINT.shade, 1.3)) +
    print(1, line('M7.2 18.4H22', PAINT.shade, 1.3) + line('M25 18.4H29', PAINT.green, 1.3)) +
    `<g class="cursor">${box(6.6, 20, 2.4, 2.8, 0.5, PAINT.paper)}</g>`
  const css =
    `@keyframes print{0%,19.9%{opacity:0}20%,100%{opacity:1}}.print{animation:print ${MOTION.codeMs}ms linear infinite}.p1{animation-name:print2}` +
    `@keyframes print2{0%,44.9%{opacity:0}45%,100%{opacity:1}}` +
    `@keyframes cursor{0%,49.9%{opacity:1}50%,100%{opacity:0}}.cursor{animation:cursor ${MOTION.codeMs / 3}ms linear infinite}`
  return { body, css }
}
