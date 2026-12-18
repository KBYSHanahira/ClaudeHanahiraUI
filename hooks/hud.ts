// The band's look, drawn from Claude's own: warm paper and charcoal, one clay accent, a serif for
// names and figures, soft rounded tiles on a hairline edge, and the Claude burst for a mark.
// Pure builders like chat.ts (no engine calls), drawn from its colours so every picture follows
// the app's theme (`themeStyle`).

import { EASE, HUE, INK, labelWidth, MOTION, motionStyle, oneShot, themeStyle } from './chat'
import { iconGroup, type IconName } from './icons'

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/**
 * The band's sans: Anthropic Sans where the machine has it, else the system face, with Thai and
 * Japanese faces ahead of the generic fallback. (The family is Anthropic's own and is not shipped
 * with this plugin: a picture only sees fonts installed on the machine, not the app's web fonts.)
 */
export const SANS = "'Anthropic Sans',anthropicSans,ui-sans-serif,system-ui,'Noto Sans Thai','Noto Sans JP',sans-serif"
/** The band's serif, for the project's name: Anthropic Serif, then Georgia as claude.ai itself falls back. */
export const SERIF = "'Anthropic Serif',anthropicSerif,Georgia,'Times New Roman','Noto Serif Thai','Noto Serif JP',serif"
/** Figures keep a fixed width, so a changing number does not shift its neighbours. */
export const FACE = `font-family="${SANS}" style="font-variant-numeric:tabular-nums lining-nums"`
export const SERIF_FACE = `font-family="${SERIF}" style="font-variant-numeric:tabular-nums lining-nums"`
/** The band's mono, for the small print: versions, the level switch, the skills. */
export const MONO = "ui-monospace,'SF Mono',Menlo,Consolas,'Noto Sans Mono',monospace"

/** The paper-white of the burst on its clay tile, the same in both themes (not an INK colour, so the light swap leaves it). */
const CREAM = '#fffdf8'

/**
 * The Claude bot: the pixel mascot (a clay body with two arms, four legs and two black eyes) drawn on a
 * 12 x 8 grid, in a mood, each a loop in a picture that holds no figure (so it never restarts):
 * - `cast`, while Claude works: the conductor. A baton in the right hand beating a four-count from
 *   the shoulder, the left hand keeping time, and a blink;
 * - `sleep`, idle a while: eyes shut, a slow breath, and a small z rising from beside its head;
 * - `rest`: still.
 * As a turn ends (`end`, the one-shot's age and how it ended) it cheers, arms up twice, when it went
 * well, and winces, eyes squeezed, when it failed. Every motion stays inside its 28 px.
 */
export type Mood = 'rest' | 'cast' | 'sleep'
export const MARK = { size: 28 }
const BOT = { u: 3.5, cols: 12, rows: 8 }
export const markSvg = (mood: Mood = 'rest', end: { age: number | null; as: 'done' | 'error' | 'stopped' } | null = null) => {
  const S = MARK.size
  const u = BOT.u
  const W = BOT.cols * u
  const r = (c: number, y: number, w: number, h: number, fill: string, cls = '') => `<rect${cls ? ` class="${cls}"` : ''} x="${c * u}" y="${y * u}" width="${w * u}" height="${h * u}" fill="${fill}"/>`
  const wrap = (body: string, css: string) =>
    ({ svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${S}" viewBox="0 0 ${W} ${S}" shape-rendering="crispEdges">${body}${css ? motionStyle(css) : ''}${themeStyle(body)}</svg>`, width: W, height: S })
  const blinkCss =
    `@keyframes blink{0%,44%,50%,100%{transform:scale(1,1)}47%{transform:scale(1,.15)}}` +
    `.blink{transform-box:fill-box;transform-origin:center;animation:blink ${MOTION.blinkMs}ms linear infinite}`
  // The bot as it is, with the eyes given: body, both arms out, four legs.
  const plain = (eyes: string, right = r(10, 2, 2, 2, HUE.clay), left = r(0, 2, 2, 2, HUE.clay)) =>
    r(2, 0, 8, 6, HUE.clay) + left + right + eyes + [2, 4, 7, 9].map(c => r(c, 6, 1, 2, HUE.clay)).join('')

  if (mood === 'cast') {
    // While Claude works it conducts: the baton in the right hand beats a four-count, swinging from
    // the shoulder, and the left hand keeps time; it blinks now and then.
    const sx = 10 * u
    const sy = 3 * u
    const baton =
      `<g class="baton">${r(10, 2, 2, 2, HUE.clay)}` +
      `<path d="M${11 * u} ${2 * u}L${11.2 * u} ${0.4 * u}" stroke="${CREAM}" stroke-width="1.3" stroke-linecap="round"/>` +
      `<circle cx="${11.2 * u}" cy="${0.4 * u}" r="0.9" fill="${HUE.sand}"/></g>`
    const keep = `<g class="keep">${r(0, 2, 2, 2, HUE.clay)}</g>`
    const beat = MOTION.conductMs
    const css =
      blinkCss +
      // Down, left, right, up: the four-beat pattern, each beat landing with a small rebound.
      `@keyframes baton{0%{transform:rotate(-14deg)}22%{transform:rotate(16deg)}30%{transform:rotate(12deg)}` +
      `47%{transform:rotate(-4deg)}72%{transform:rotate(10deg)}100%{transform:rotate(-14deg)}}` +
      `.baton{transform-origin:${sx}px ${sy}px;animation:baton ${beat}ms ${EASE.inOut} infinite}` +
      `@keyframes keep{0%,100%{transform:translateY(0)}22%,72%{transform:translateY(1px)}47%{transform:translateY(-1px)}}` +
      `.keep{animation:keep ${beat}ms ${EASE.inOut} infinite}`
    return wrap(plain(r(3, 1, 1, 1, HUE.night, 'blink') + r(8, 1, 1, 1, HUE.night, 'blink'), baton, keep), css)
  }

  const sleep = mood === 'sleep'
  const delay = mood !== 'rest' || !end ? null : oneShot(end.age, MOTION.endMs)
  const cheer = delay !== null && end?.as === 'done'
  const wince = delay !== null && end?.as === 'error'
  // Asleep, the eyes are shut: a thin line low in the eye's square.
  const eye = (c: number) =>
    sleep
      ? `<rect x="${c * u}" y="${1.65 * u}" width="${u}" height="${0.35 * u}" fill="${HUE.night}"/>`
      : r(c, 1, 1, 1, HUE.night, wince ? 'wince' : '')
  const arms = r(0, 2, 2, 2, HUE.clay) + r(10, 2, 2, 2, HUE.clay)
  // A z: three strokes, small, in the free corner over the right arm.
  const zee = sleep ? `<path class="zee" d="M36.5 1.5h3.5l-3.5 3.5h3.5" fill="none" stroke="${INK.label}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>` : ''
  const body =
    (sleep ? '<g class="breathe">' : '') +
    r(2, 0, 8, 6, HUE.clay) + // the body
    (cheer ? `<g class="cheer">${arms}</g>` : arms) +
    eye(3) +
    eye(8) +
    (sleep ? '</g>' : '') +
    [2, 7, 4, 9].map(c => r(c, 6, 1, 2, HUE.clay)).join('') +
    zee
  const css = sleep
    ? `@keyframes breathe{0%,100%{transform:translateY(0)}50%{transform:translateY(1px)}}.breathe{animation:breathe ${MOTION.sleepMs}ms ${EASE.inOut} infinite}` +
      `@keyframes zee{0%{opacity:0;transform:translate(0,4px) scale(.6)}25%{opacity:.9}100%{opacity:0;transform:translate(1.5px,-2px) scale(1)}}` +
      `.zee{transform-box:fill-box;transform-origin:center;animation:zee ${MOTION.sleepMs}ms ${EASE.out} infinite}`
    : cheer
      ? `@keyframes cheer{0%,50%,100%{transform:translateY(0)}20%,70%{transform:translateY(-${2 * u}px)}}` +
        `.cheer{animation:cheer ${MOTION.endMs}ms ${EASE.inOut} ${delay} both}`
      : wince
        ? `@keyframes wince{0%,100%{transform:scale(1,1)}25%,70%{transform:scale(1.2,.2)}}` +
          `.wince{transform-box:fill-box;transform-origin:center;animation:wince ${MOTION.endMs}ms ${EASE.inOut} ${delay} both}`
        : ''
  return wrap(body, css)
}

/**
 * The coding crew in the header's open middle while Claude works: Claude's bots facing out, typing
 * on a laptop with the code mark on its lid, a bit of code popping up off each screen now and then. How many sit down follows the level (OFF one,
 * Lite two, Full four, Ultra six), and who they are follows the skills loaded: each part wears its
 * own hat; the core is the programmer, bare-headed as the mascot is, and so are the helpers in the
 * seats the loaded parts do not fill.
 * A loop with no figure in it: the same picture on every redraw while the crew holds, so it never
 * restarts. Cropped at the right (`slice`) on a narrow pane.
 */
export const CREW = { height: 28, seat: 36, pad: 4 }
export const CREW_SIZE = { off: 1, lite: 2, full: 4, ultra: 6 } as const
type Hat = 'cap' | 'beret' | 'helmet' | 'antenna' | 'phones' | 'band'
/** Each part's hat and its colour; a part not named here gets one picked from its name. */
const HATS: Record<string, readonly [Hat, string]> = {
  design: ['beret', HUE.brick],
  frontend: ['cap', HUE.sky],
  backend: ['helmet', HUE.sand],
  api: ['antenna', HUE.moss],
  mcp: ['antenna', HUE.sky],
  data: ['helmet', HUE.sky],
  security: ['band', HUE.brick],
  'debug-test': ['cap', HUE.brick],
  perf: ['band', HUE.sand],
  devops: ['helmet', HUE.moss],
  remote: ['phones', HUE.sky],
  network: ['antenna', HUE.sand],
  windows: ['cap', HUE.sky],
  automation: ['phones', HUE.moss],
  lang: ['band', HUE.sky],
  ai: ['antenna', HUE.plum],
  mobile: ['cap', HUE.moss],
  browser: ['cap', HUE.sand],
  'claude-remote': ['phones', HUE.plum],
}
/** The colour of a part's hat, as its square in the skills row shows it; clay for the core. */
export const hatTint = (part: string) => (part === 'core' ? HUE.clay : hatOf(part)[1] || HUE.clay)
const hatOf = (part: string): readonly [Hat, string] | readonly [null, string] => {
  if (part === 'core') return [null, '']
  const known = HATS[part]
  if (known) return known
  let n = 0
  for (const ch of part) n = (n * 31 + ch.charCodeAt(0)) >>> 0
  const kinds: Hat[] = ['cap', 'beret', 'helmet', 'antenna', 'phones', 'band']
  const hues = [HUE.sky, HUE.moss, HUE.sand, HUE.brick, HUE.plum]
  return [kinds[n % kinds.length]!, hues[n % hues.length]!]
}
/**
 * Who sits down: as many seats as the level gives, the core first when it is loaded, then the parts
 * loaded most recently; `null` is a bare-headed helper.
 */
export const crewMembers = (level: keyof typeof CREW_SIZE, loaded: readonly string[]): (string | null)[] => {
  const seats = CREW_SIZE[level]
  const parts = level === 'off' ? [] : [...new Set(loaded.length ? loaded : ['core'])]
  const core = parts.includes('core') ? ['core'] : []
  const rest = parts.filter(p => p !== 'core')
  const picked = [...core, ...rest.slice(Math.max(0, rest.length - (seats - core.length)))].slice(0, seats)
  return [...picked, ...Array<null>(seats - picked.length).fill(null)]
}
export const crewSvg = (members: readonly (string | null)[]) => {
  const { height, seat, pad } = CREW
  const width = pad * 2 + members.length * seat
  const r = (x: number, y: number, w: number, h: number, fill: string, cls = '') =>
    `<rect${cls ? ` class="${cls}"` : ''} x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`
  // A hat, drawn for a body 16 wide whose top is at y 6; the seat moves it onto the bot.
  const hat = (kind: Hat, c: string) => {
    switch (kind) {
      case 'cap':
        return r(4, 3, 16, 3, c) + r(16, 5, 8, 1.5, c)
      case 'beret':
        return `<ellipse cx="11" cy="5" rx="9" ry="2.6" fill="${c}"/>` + r(10.5, 1.4, 2, 1.6, c)
      case 'helmet':
        return `<rect x="5" y="1.5" width="14" height="5" rx="3" fill="${c}"/>` + r(2, 5, 20, 1.5, c) + r(11, 1.5, 2, 4, CREAM)
      case 'antenna':
        return r(11.5, 3.5, 1, 2.5, INK.label) + `<circle cx="12" cy="3.8" r="1.8" fill="${c}"/>`
      case 'phones':
        return `<path d="M4 9V6Q12 -2 20 6V9" fill="none" stroke="${c}" stroke-width="1.6"/>` + r(2, 8, 3, 4, c) + r(19, 8, 3, 4, c)
      case 'band':
        return r(4, 6, 16, 1.5, c) + r(20, 6.5, 3, 1, c) + r(21, 8, 3, 1, c)
    }
  }
  let css =
    `@keyframes crewTap{0%,49.9%{transform:translateY(0)}50%,100%{transform:translateY(1px)}}` +
    `@keyframes crewPop{0%{opacity:0;transform:translateY(2px)}20%{opacity:1}100%{opacity:0;transform:translateY(-6px)}}` +
    `@keyframes crewBlink{0%,44%,50%,100%{transform:scale(1,1)}47%{transform:scale(1,.15)}}` +
    `.crewBlink{transform-box:fill-box;transform-origin:center;animation:crewBlink ${MOTION.blinkMs}ms linear infinite}`
  const body = members
    .map((m, i) => {
      const x = pad + i * seat
      const lag = Math.round(((i * 37) % 100) * (MOTION.tapMs / 100))
      css +=
        `.crewHl${i}{animation:crewTap ${MOTION.tapMs}ms linear -${lag}ms infinite}` +
        `.crewHr${i}{animation:crewTap ${MOTION.tapMs}ms linear -${lag + MOTION.tapMs / 2}ms infinite}` +
        `.crewPp${i}{animation:crewPop ${MOTION.codeMs}ms ${EASE.out} -${Math.round(((i * 0.37) % 1) * MOTION.codeMs)}ms infinite}`
      const [kind, color] = m === null ? ([null, ''] as const) : hatOf(m)
      // The bot facing out, at a 2 px unit, eyes down on its work, both hands on the keys.
      const bot =
        r(8, 4, 16, 12, HUE.clay) +
        r(11, 7, 2, 2, HUE.night, 'crewBlink') +
        r(19, 7, 2, 2, HUE.night, 'crewBlink') +
        (kind ? `<g transform="translate(4 -2)">${hat(kind, color)}</g>` : '') +
        `<g class="crewHl${i}">${r(3, 15, 5, 3, HUE.clay)}</g><g class="crewHr${i}">${r(24, 15, 5, 3, HUE.clay)}</g>`
      // The laptop on the desk in front of it, its lid toward us with the code mark on it, and a bit
      // of code popping up off the screen now and then.
      const laptop =
        r(9, 13, 14, 10, INK.line) +
        // The code mark drawn in strokes, not type: a picture sees only the fonts on the machine.
        `<path class="crewMark" d="M13.2 16.2L11.8 18L13.2 19.8M16.8 15.6L15.2 20.4M18.8 16.2L20.2 18L18.8 19.8" fill="none" stroke="${HUE.clay}" stroke-width="1.1" shape-rendering="geometricPrecision"/>` +
        r(4, 23, 24, 1.5, INK.label) +
        r(0, 24.5, seat - 4, 1.5, INK.track)
      // A bit of code: two short lines in the syntax colours, indented like code.
      const [c1, c2] = i % 2 ? [HUE.sky, HUE.sand] : [HUE.sand, HUE.plum]
      const pop = `<g class="crewPp${i}" opacity="0">${r(26, 6, 5, 1.2, c1)}${r(27.5, 8.2, 4, 1.2, c2)}</g>`
      return `<g transform="translate(${x} 0)">${bot}${laptop}${pop}</g>`
    })
    .join('')
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMinYMid slice" shape-rendering="crispEdges">${body}${motionStyle(css)}${themeStyle(body)}</svg>`,
    width,
    height,
  }
}

/**
 * The seam between the header and the figures, 8 px of air: while Claude works a soft light runs
 * along it, one pass and a rest (`working`, a loop); as a turn ends one pass in the end's colour
 * (`end`, its age and colour); else nothing. Very wide and cropped at the right like the cells.
 */
export const SEAM = { wide: 2400, height: 8, light: 320 }
export const seamSvg = (opts: { working?: boolean; end?: { age: number | null; color: string } | null } = {}) => {
  const { wide, height, light } = SEAM
  const endDelay = opts.working || !opts.end ? null : oneShot(opts.end.age, MOTION.endSweepMs)
  const color = opts.working ? HUE.clay : endDelay !== null ? opts.end!.color : null
  const wrap = (inner: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${height}" viewBox="0 0 ${wide} ${height}" preserveAspectRatio="xMinYMid slice">${inner}</svg>`
  if (!color) return { svg: wrap(''), width: wide, height }
  // The light rests out of sight at the left (x < 0), so the still picture shows nothing.
  const body =
    `<defs><linearGradient id="seam" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${color}" stop-opacity="0"/><stop offset=".6" stop-color="${color}" stop-opacity="1"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>` +
    `<rect class="run" x="${-light}" y="${height / 2 - 1.5}" width="${light}" height="3" rx="1.5" fill="url(#seam)"/>`
  const css = opts.working
    ? `@keyframes run{0%{transform:translateX(0)}70%,100%{transform:translateX(${wide + light}px)}}.run{animation:run ${MOTION.sweepMs * 2}ms ${EASE.inOut} infinite}`
    : `@keyframes run{from{transform:translateX(0)}to{transform:translateX(${wide + light}px)}}.run{animation:run ${MOTION.endSweepMs}ms ${EASE.inOut} ${endDelay} both}`
  return { svg: wrap(body + motionStyle(css) + themeStyle(body)), width: wide, height }
}

/**
 * The project and its branch on one line: the project's name in the serif, the branch after it
 * with a branch mark. Sized to its text, left aligned.
 */
export const HEAD = { height: 28, titleFs: 15, branchFs: 12, indent: 4 }
export const headSvg = (title: string, branch: string | null) => {
  const H = HEAD
  const titleW = Math.ceil(labelWidth(title, H.titleFs, true) * 1.08)
  const x0 = H.indent // air between the Claude mark and the name
  const width = Math.ceil(x0 + titleW + (branch ? 14 + 16 + labelWidth(branch, H.branchFs) : 0) + 6)
  const body =
    `<text x="${x0}" y="19" ${SERIF_FACE} font-size="${H.titleFs}" font-weight="600" fill="${INK.value}">${esc(title)}</text>` +
    (branch ? iconGroup('branch', INK.label, x0 + titleW + 14, 8, 12, 2.2, 0) + `<text x="${x0 + titleW + 30}" y="18.5" font-family="${SANS}" font-size="${H.branchFs}" fill="${INK.label}">${esc(branch)}</text>` : '')
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${H.height}" viewBox="0 0 ${width} ${H.height}">${body}${themeStyle(body)}</svg>`, width, height: H.height }
}

/**
 * The instrument strip: one full-width rounded card, a row of equal cells parted by hairlines, a
 * clay mark down the left end. A cell is drawn in two kinds of picture so it can stretch with the
 * pane: `cellSvg`, very wide (CELL.wide) and left aligned, cropped by its box at the right
 * (`slice`), carries the cell's frame and every word; `capSvg` is the right end of the last cell.
 * A cell holds a small spaced caption in capitals, the figure large in the serif, and one dim
 * line; a gauge also has a segmented meter under the figure. A model's own week (`more`) is a
 * second meter under the week's, each row named at its left, so the two read apart.
 */
export const CELL = { bars: 78, flat: 78, pad: 11, radius: 12, capW: 13, inset: 14, wide: 2400, capFs: 9.5, fs: 23, subFs: 10, meterW: 84, ticks: 12 }
const cellH = (_bars: boolean) => CELL.bars
/** How wide a cell wants to be to show its caption, figure, line and meter uncut: the strip shares the
 *  pane's width in proportion to these, so a long figure ("Opus 5.5") or line gets the room it needs. */
export const cellNeed = (label: string, value: string, opts: { sub?: string; bars?: boolean; first?: boolean } = {}) =>
  Math.ceil(
    Math.max(
      labelWidth(label.toUpperCase(), CELL.capFs, true) + label.length * 1.5,
      labelWidth(value, CELL.fs) * 0.98,
      labelWidth(opts.sub ?? '', CELL.subFs),
      opts.bars ? CELL.meterW : 0,
    ) + CELL.pad * 2 + (opts.first ? 4 : 0),
  )

export const cellSvg = (
  label: string,
  value: string,
  opts: { icon?: IconName; sub?: string; percent?: number | null; color?: string; more?: { percent: number | null; color: string; name?: string }[]; first?: boolean; mark?: boolean; bars?: boolean; gap?: number; alert?: number | null } = {},
) => {
  const C = CELL
  const H = cellH(opts.bars === true)
  const r = C.radius
  const sub = opts.sub ?? ''
  const color = opts.color ?? HUE.clay
  const known = (p: number | null | undefined): p is number => typeof p === 'number' && Number.isFinite(p)
  const more = opts.bars && known(opts.percent) ? (opts.more ?? []).slice(0, 1) : []
  // A row named at its left when there are two (ALL, then the model), so each meter says whose it is.
  const nameW = more.length ? Math.ceil(labelWidth(more[0]!.name?.toUpperCase() ?? 'ALL', 7, true) + 6) : 0
  // Segments: the share filled, rounded to a segment, a sliver of use still showing one.
  const ticks = (y: number, h: number, pct: number, fill: string) => {
    const w = C.meterW - nameW
    const step = w / C.ticks
    const lit = pct > 0 ? Math.max(1, Math.round((Math.min(100, pct) * C.ticks) / 100)) : 0
    return Array.from({ length: C.ticks }, (_, k) =>
      `<rect x="${(C.pad + nameW + k * step).toFixed(2)}" y="${y}" width="${(step - 2).toFixed(2)}" height="${h}" rx="1" fill="${k < lit ? fill : INK.track}"/>`,
    ).join('')
  }
  const tag = (y: number, t: string) => (nameW ? `<text x="${C.pad}" y="${y + 4.6}" font-family="${MONO}" font-size="7" font-weight="700" letter-spacing=".6" fill="${INK.detail}">${esc(t)}</text>` : '')
  const meter = opts.bars && known(opts.percent) ? (more.length ? tag(43, 'ALL') + ticks(43, 4, Math.max(0, opts.percent), color) : ticks(45, 6, Math.max(0, opts.percent), color)) : ''
  const second = more.map(m => tag(50, (m.name ?? '').toUpperCase()) + ticks(50, 4, known(m.percent) ? Math.max(0, m.percent) : 0, m.color)).join('')
  // A meter just crossed into warning or danger (`alert`, the one-shot's age): a glow behind it pulses three times.
  const alertDelay = meter ? oneShot(opts.alert, MOTION.alertMs) : null
  const glow = alertDelay ? `<rect class="alert" x="${C.pad - 4}" y="${more.length ? 40 : 41}" width="${C.meterW + 8}" height="${more.length ? 15 : 12}" rx="5" fill="${color}" opacity="0"/>` : ''
  // The frame: the first cell opens the card with its rounded left end and the clay mark; the others start at a hairline.
  const frame = opts.first
    ? `<path d="M${C.wide} 0H${r}A${r} ${r} 0 0 0 0 ${r}V${H - r}A${r} ${r} 0 0 0 ${r} ${H}H${C.wide}Z" fill="${HUE.card}"/>` +
      `<path d="M${C.wide} .5H${r}A${r - 0.5} ${r - 0.5} 0 0 0 .5 ${r}V${H - r}A${r - 0.5} ${r - 0.5} 0 0 0 ${r} ${H - 0.5}H${C.wide}" fill="none" stroke="${INK.line}"/>` +
      (opts.mark === false ? '' : `<rect x="0" y="${C.inset}" width="3" height="${H - C.inset * 2}" rx="1.5" fill="${HUE.clay}"/>`)
    : `<rect width="${C.wide}" height="${H}" fill="${HUE.card}"/>` +
      `<path d="M${C.wide} .5H0M${C.wide} ${H - 0.5}H0" fill="none" stroke="${INK.line}"/>` +
      `<path d="M.5 ${C.inset}V${H - C.inset}" stroke="${INK.line}"/>`
  const x0 = opts.first ? C.pad + 4 : C.pad
  const shift = (s: string) => (x0 === C.pad ? s : `<g transform="translate(4 0)">${s}</g>`)
  const content =
    shift(
      `<text x="${C.pad}" y="17" font-family="${SANS}" font-size="${C.capFs}" font-weight="600" letter-spacing="1.5" fill="${INK.detail}">${esc(label.toUpperCase())}</text>` +
        `<text x="${C.pad}" y="${meter ? 38 : 45}" ${SERIF_FACE} font-size="${C.fs}" font-weight="500" fill="${opts.color ?? INK.value}">${esc(value)}</text>` +
        glow +
        meter +
        second +
        (sub ? `<text x="${C.pad}" y="${H - 9}" font-family="${SANS}" font-size="${C.subFs}" fill="${INK.label}">${esc(sub)}</text>` : ''),
    )
  const body = frame + content
  const style = alertDelay
    ? motionStyle(`@keyframes alert{0%,33%,66%,100%{opacity:0}16%,50%,83%{opacity:.38}}.alert{animation:alert ${MOTION.alertMs}ms ${EASE.inOut} ${alertDelay} both}`)
    : ''
  const HG = H + (opts.gap ?? 0)
  // Split for a band that sizes itself: the frame (card, edges, hairline, clay mark) very wide and cropped,
  // so it always fills the cell; the content as wide as it needs and shrunk whole, never cut, when the
  // cell is narrower (`meet`: the app fits a picture wider than its box to the box).
  const need = cellNeed(label, value, { sub, bars: opts.bars === true && opts.percent !== undefined, first: opts.first })
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${C.wide}" height="${HG}" viewBox="0 0 ${C.wide} ${HG}" preserveAspectRatio="xMinYMid slice">${body}${style}${themeStyle(body)}</svg>`,
    width: C.wide,
    height: HG,
    frame: { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${C.wide}" height="${HG}" viewBox="0 0 ${C.wide} ${HG}" preserveAspectRatio="xMinYMid slice">${frame}${themeStyle(frame)}</svg>`, width: C.wide, height: HG },
    content: { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${need}" height="${HG}" viewBox="0 0 ${need} ${HG}" preserveAspectRatio="xMinYMid meet">${content}${style}${themeStyle(content)}</svg>`, width: need, height: HG },
  }
}
/** The right end of a strip: the last cell's rounded corners, `bars` as tall as its cells. */
/** The card's body with no content: it stretches a cell past what its content needs (very wide, cropped). */
export const fillSvg = (bars: boolean, gap = 0) => {
  const C = CELL
  const H = cellH(bars)
  const body = `<rect width="${C.wide}" height="${H}" fill="${HUE.card}"/><path d="M${C.wide} .5H0M${C.wide} ${H - 0.5}H0" fill="none" stroke="${INK.line}"/>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${C.wide}" height="${H + gap}" viewBox="0 0 ${C.wide} ${H + gap}" preserveAspectRatio="xMinYMid slice">${body}${themeStyle(body)}</svg>`, width: C.wide, height: H + gap }
}

export const capSvg = (bars: boolean, gap = 0) => {
  const C = CELL
  const H = cellH(bars)
  const r = C.radius
  const w = C.capW
  const body =
    `<path d="M0 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${H - r}A${r} ${r} 0 0 1 ${w - r} ${H}H0Z" fill="${HUE.card}"/>` +
    `<path d="M0 .5H${w - r}A${r - 0.5} ${r - 0.5} 0 0 1 ${w - 0.5} ${r}V${H - r}A${r - 0.5} ${r - 0.5} 0 0 1 ${w - r} ${H - 0.5}H0" fill="none" stroke="${INK.line}"/>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${H + gap}" viewBox="0 0 ${w} ${H + gap}">${body}${themeStyle(body)}</svg>`, width: w, height: H + gap }
}

/**
 * The state bar at the left of the header: one rounded capsule with a hairline between its
 * cells, the same height and make as the level switch at the right. Its cells, each a picture:
 * the turn's state (a dot in its colour and the word), the plugin's version, the skills' version
 * with the level in use in clay while the mode is on, and which copy of the skills runs. Text is
 * centred in its cell, so a width estimate that runs over only widens the cell evenly. The dot
 * breathes only while `motion` (Claude works), in the first cell, a picture with no figure that
 * changes in it while it plays.
 */
export const statusBarSvgs = (word: string, color: string, version: string, skills: string, from: string, motion = false, level = '', end: { age: number | null; as: 'done' | 'error' | 'stopped' } | null = null) => {
  const h = CTRL.height
  const fs = 11.5
  const pad = 13
  const SPACING = 0.6
  const W = word.toUpperCase()
  const LV = level.toUpperCase()
  // Capitals set with a little tracking: a text's width is its characters plus the tracking.
  const est = (t: string, bold = false) => labelWidth(t, fs, bold) + Math.ceil(t.length * SPACING)
  const part = (t: string, fill: string, weight = 400, dx = 0) => `<tspan${dx ? ` dx="${dx}"` : ''} font-weight="${weight}" fill="${fill}">${esc(t)}</tspan>`
  const mid = (w: number, ...tspans: string[]) => `<text x="${w / 2 + 2}" y="${h / 2 + 4}" text-anchor="middle" font-family="${MONO}" font-size="${fs - 0.5}">${tspans.join('')}</text>`
  type Cell = { alt: string; width: number; draw: (w: number) => string; loop?: boolean }
  // The turn's end, once: the dot pops with a burst when it went well, the state shakes when it
  // failed, the dot fades in when it was stopped.
  const endDelay = motion || !end ? null : oneShot(end.age, MOTION.endMs)
  const pop = endDelay !== null && end?.as === 'done'
  const shake = endDelay !== null && end?.as === 'error'
  const fade = endDelay !== null && end?.as === 'stopped'
  const dotAt = `transform-box:fill-box;transform-origin:center`
  // PROCESS | VERSION : 1.19.0 | SKILL V37 [ FULL ] | SSH
  const cells: Cell[] = [
    {
      alt: word,
      width: 4 + 14 + est(W, true) + W.length * 1.2 + pad,
      draw: () =>
        (shake ? '<g class="shake">' : '') +
        // The ping: a ring that leaves the dot and fades, at rest unseen (opacity 0).
        (motion || pop ? `<circle cx="${4 + 3.5}" cy="${h / 2}" r="3.5" fill="none" stroke="${color}" stroke-width="1.2" opacity="0" class="${motion ? 'ping' : 'burst'}"/>` : '') +
        `<circle cx="${4 + 3.5}" cy="${h / 2}" r="3.5" fill="${color}"${motion ? ' class="dot"' : pop ? ' class="pop"' : fade ? ' class="fade"' : ''}/>` +
        `<text x="${4 + 14}" y="${h / 2 + 4}" ${FACE} font-size="${fs - 0.5}" font-weight="700" letter-spacing="1.8" fill="${color}">${esc(W)}</text>` +
        (shake ? '</g>' : ''),
      loop: motion,
    },
    {
      alt: `version ${version}`,
      width: Math.ceil((1 + version.length) * 6.8) + 18,
      draw: w => mid(w, part('v', INK.detail, 400), part(version, INK.value, 600)),
    },
    {
      alt: `skill ${skills}${level ? `, ${LV}` : ''}`,
      width: Math.ceil(('skills '.length + skills.length + (LV ? LV.length + 3 : 0)) * 6.8) + 18,
      draw: w => mid(w, part('skills ', INK.detail, 400), part(skills, INK.value, 600), ...(LV ? [part(' [', INK.detail, 400), part(LV, HUE.clay, 700), part(']', INK.detail, 400)] : [])),
    },
    { alt: from, width: Math.ceil(from.length * 6.8) + 18, draw: w => mid(w, part(from.toLowerCase(), INK.label, 500)) },
  ]
  const style = motion
    ? motionStyle(
        `@keyframes dot{50%{opacity:.35}}.dot{animation:dot ${MOTION.haloMs}ms ${EASE.inOut} infinite}` +
          `@keyframes ping{0%{opacity:.6;transform:scale(1)}60%,100%{opacity:0;transform:scale(2.6)}}.ping{${dotAt};animation:ping ${MOTION.haloMs}ms ${EASE.out} infinite}`,
      )
    : pop
      ? motionStyle(
          `@keyframes pop{0%{transform:scale(.3)}55%{transform:scale(1.35)}100%{transform:scale(1)}}.pop{${dotAt};animation:pop ${MOTION.endMs}ms ${EASE.spring} ${endDelay} both}` +
            `@keyframes burst{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(3.2)}}.burst{${dotAt};animation:burst ${MOTION.endMs}ms ${EASE.out} ${endDelay} both}`,
        )
      : shake
        ? motionStyle(`@keyframes shake{0%,100%{transform:translateX(0)}15%,55%{transform:translateX(-2px)}35%,75%{transform:translateX(2px)}}.shake{animation:shake ${MOTION.endMs}ms ${EASE.inOut} ${endDelay} both}`)
        : fade
          ? motionStyle(`@keyframes fade{from{opacity:.15}}.fade{animation:fade ${MOTION.endMs}ms ${EASE.out} ${endDelay} both}`)
          : ''
  return cells.map((c, i) => {
    // No track: the state reads as print on the band, a middle dot before each part after the first.
    const body = (i > 0 ? `<circle cx="2" cy="${h / 2}" r="1.2" fill="${INK.detail}"/>` : '') + c.draw(c.width)
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${h}" viewBox="0 0 ${c.width} ${h}">${body}${i === 0 ? style : ''}${themeStyle(body)}</svg>`, width: c.width, height: h, alt: c.alt, loop: c.loop === true }
  })
}

/**
 * One loaded skill for the band's foot, as print: its name in the mono after a small square in
 * the colour of its bot's hat (clay for the core). The band wraps them.
 */
export const SKILL_CHIP = { height: 20, fs: 11, pad: 9 }
export const skillChipSvg = (name: string, loaded?: number | null) => {
  const P = SKILL_CHIP
  const w = Math.ceil(10 + name.length * 6.6 + 8)
  const h = P.height
  const body =
    `<rect x="1" y="${h / 2 - 2.5}" width="5" height="5" rx="1" fill="${hatTint(name)}"/>` +
    `<text x="10" y="${h / 2 + 4}" font-family="${MONO}" font-size="${P.fs}" fill="${INK.label}">${esc(name)}</text>`
  // A skill just loaded (`loaded`, the one-shot's age): the chip springs in from its middle.
  const pop = oneShot(loaded, MOTION.chipMs)
  const style = pop
    ? motionStyle(`@keyframes chip{from{opacity:0;transform:scale(.6)}}.chip{transform-box:fill-box;transform-origin:center;animation:chip ${MOTION.chipMs}ms ${EASE.spring} ${pop} both}`)
    : ''
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${pop ? `<g class="chip">${body}</g>` : body}${style}${themeStyle(body)}</svg>`, width: w, height: h }
}

/** The height every control on the band shares, and its type. */
export const CTRL = { height: 26, fs: 12.5, key: 22, keyR: 7, edge: 1.5 }

/**
 * One segment of the level switch, a picture of its own so the segments lie edge to edge as one
 * rounded track: the track's ends are on the first and last, and the level in use is a lit pill
 * inset in its segment (clay, or `litColor`), dark ink on it. `pos` says which end it is.
 */
export const segmentSvg = (label: string, opts: { lit?: boolean; litColor?: string; pos: 'first' | 'mid' | 'last' | 'only'; picked?: number | null }) => {
  // The picture is exactly the key: the app draws its hover box on the picture's bounds, so the lit
  // block fills them with the same rounding and hover and lit line up.
  const h = CTRL.key
  const L = label.toUpperCase()
  const w = Math.ceil(L.length * 7.2 + 16)
  // Just picked (`picked`, the one-shot's age): the block springs in from its middle.
  const pick = opts.lit ? oneShot(opts.picked, MOTION.pickMs) : null
  // The switch is framed in clay: every key carries the frame's top and bottom edge, and the lit key
  // fills its whole picture (the frame's colour), the very shape the app's hover box takes.
  const edge = `<rect width="${w}" height="${CTRL.edge}" fill="${HUE.clay}"/><rect y="${h - CTRL.edge}" width="${w}" height="${CTRL.edge}" fill="${HUE.clay}"/>`
  const block = (opts.lit ? `<rect width="${w}" height="${h}" fill="${opts.litColor ?? HUE.clay}"${pick ? ' class="pick"' : ''}/>` : '') + edge
  const text = `<text x="${w / 2}" y="${h / 2 + 4}" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="600" letter-spacing=".4" fill="${opts.lit ? HUE.night : INK.detail}">${esc(L)}</text>`
  const body = block + text
  const style = pick
    ? motionStyle(`@keyframes pick{from{opacity:0;transform:scale(.55,.7)}}.pick{transform-box:fill-box;transform-origin:center;animation:pick ${MOTION.pickMs}ms ${EASE.spring} ${pick} both}`)
    : ''
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${style}${themeStyle(body)}</svg>`, width: w, height: h }
}

/** An end of the level switch's clay frame, rounded; filled when the key beside it is lit, so the lit
 *  end key reads as one rounded block with it. Not a button: the app's hover never reaches it. */
export const switchEndSvg = (side: 'left' | 'right', filled = false, fill: string = HUE.clay) => {
  const h = CTRL.key
  const r = CTRL.keyR
  const e = CTRL.edge
  const m = e / 2
  // The outline runs on the edge's middle line, so its straight parts meet the keys' edges exactly.
  const path = side === 'left'
    ? `M${r} ${m}A${r - m} ${r - m} 0 0 0 ${m} ${r}V${h - r}A${r - m} ${r - m} 0 0 0 ${r} ${h - m}`
    : `M0 ${m}A${r - m} ${r - m} 0 0 1 ${r - m} ${r}V${h - r}A${r - m} ${r - m} 0 0 1 0 ${h - m}`
  // Filled: the colour inside the outline (closed, unstroked), then the outline itself, open at the keys' side.
  const body = (filled ? `<path d="${path}Z" fill="${fill}"/>` : '') + `<path d="${path}" fill="none" stroke="${HUE.clay}" stroke-width="${e}"/>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${r}" height="${h}" viewBox="0 0 ${r} ${h}">${body}${themeStyle(body)}</svg>`, width: r, height: h }
}

/** The Save control: clay mono print to press, or a quiet "saved" once the level is the default. */
export const saveSvg = (saved: boolean) => {
  const h = CTRL.key
  const label = saved ? '✓ SAVED' : '⤓ SAVE'
  const w = Math.ceil(label.length * 7.2 + 18)
  const body = `<text x="${w / 2}" y="${h / 2 + 4}" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="600" letter-spacing=".4" fill="${saved ? INK.detail : HUE.clay}">${label}</text>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${themeStyle(body)}</svg>`, width: w, height: h }
}
