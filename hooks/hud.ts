// The band's look: beads on a string. Round, upright letters straight on the scene behind the chat,
// ten beads to a gauge, one hairline under the header and nothing between the columns; clay kept for
// what is live: the octopus, the beads and the level in use.
// Pure builders like chat.ts (no engine calls), drawn from its colours so every picture follows
// the app's theme (`themeStyle`).

import { EASE, HUE, INK, labelWidth, MOTION, motionStyle, oneShot, themeStyle } from './chat'
import { partTint } from './bots'
import { iconGroup } from './icons'

// A picture is XML, which has no way to write a control character or half of a surrogate pair: one
// of them in an agent's name would leave the whole picture undrawn. They show nothing, so they go.
const NOT_XML = /[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu
export const esc = (s: string) => s.replace(NOT_XML, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/**
 * The sans of the cards' small print and the settings page's charts: Anthropic Sans where the machine has it, else the system face, with Thai and
 * Japanese faces ahead of the generic fallback. (The family is Anthropic's own and is not shipped
 * with this plugin: a picture only sees fonts installed on the machine, not the app's web fonts.)
 */
export const SANS = "'Anthropic Sans',anthropicSans,ui-sans-serif,system-ui,'Noto Sans Thai','Noto Sans JP',sans-serif"
/** The band's round face, and the names on the cards: Century Gothic or its kin where the machine has one, else the system's own. */
export const ROUND = "'Century Gothic','Avenir Next','URW Gothic','Segoe UI Variable Display','Segoe UI',system-ui,'Noto Sans Thai','Noto Sans JP',sans-serif"
/** The round letters run wider than the ones `labelWidth` was measured from. */
const roundWidth = (text: string, fs: number, bold = false) => Math.ceil(labelWidth(text, fs, bold) * (bold ? 1.03 : 1.05))
/** Figures keep a fixed width, so a changing number does not shift its neighbours. */
export const FACE = `font-family="${SANS}" style="font-variant-numeric:tabular-nums lining-nums"`
export const ROUND_FACE = `font-family="${ROUND}" style="font-variant-numeric:tabular-nums lining-nums"`

/**
 * The seam: a soft light over the ledger's first rule, taking no room of its own. While Claude
 * works it runs along the line, one pass and a rest (`working`, a loop); as a turn ends one pass in
 * the end's colour (`end`, its age and colour); else nothing. Very wide and cropped at the right.
 */
export const SEAM = { wide: 2400, height: 3, light: 320 }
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
    `<rect class="run" x="${-light}" y="0" width="${light}" height="${height}" rx="1.5" fill="url(#seam)"/>`
  const css = opts.working
    ? `@keyframes run{0%{transform:translateX(0)}70%,100%{transform:translateX(${wide + light}px)}}.run{animation:run ${MOTION.sweepMs * 2}ms ${EASE.inOut} infinite}`
    : `@keyframes run{from{transform:translateX(0)}to{transform:translateX(${wide + light}px)}}.run{animation:run ${MOTION.endSweepMs}ms ${EASE.inOut} ${endDelay} both}`
  return { svg: wrap(body + motionStyle(css) + themeStyle(body)), width: wide, height }
}

/**
 * The project and its branch on one line: the project's name bold, the branch after it
 * with a branch mark, both on one baseline. Sized to its text, left aligned.
 */
export const HEAD = { height: 28, titleFs: 19, branchFs: 13, indent: 4 }
export const headSvg = (title: string, branch: string | null) => {
  const H = HEAD
  const titleW = Math.ceil(roundWidth(title, H.titleFs, true))
  const x0 = H.indent // air between the Claude mark and the name
  const width = Math.ceil(x0 + titleW + (branch ? 12 + 16 + roundWidth(branch, H.branchFs) : 0) + 6)
  const body =
    `<text x="${x0}" y="20" ${ROUND_FACE} font-size="${H.titleFs}" font-weight="600" fill="${INK.value}">${esc(title)}</text>` +
    (branch ? iconGroup('branch', INK.detail, x0 + titleW + 12, 9.5, 12, 2, 0) + `<text x="${x0 + titleW + 28}" y="20" font-family="${ROUND}" font-size="${H.branchFs}" fill="${INK.label}">${esc(branch)}</text>` : '')
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${H.height}" viewBox="0 0 ${width} ${H.height}">${body}${themeStyle(body)}</svg>`, width, height: H.height }
}

/**
 * The ledger: the figures in columns under one hairline, straight on the band (the app frames the
 * band already, so no card inside it). Every column sets its caption, figure and line on the same
 * three baselines; a gauge adds ten beads on a fourth row, a tenth of the limit each. Figures are
 * ink: a colour on one means its gauge has reached careful or danger.
 * A model's own week (`more`) is a second row of beads under the week's, its name in the line after a
 * dot of that row's colour. A column is pictures side by side so it can stretch with the pane:
 * `cellSvg`, as wide as it needs, and `fillSvg`, the hairline alone, before it and over what is left.
 */
export const CELL = { height: 90, gutter: 5, wide: 2400, capFs: 12.5, capY: 20, fs: 24, figY: 47, subFs: 11, subY: 63, beads: 10, pitch: 9, beadR: 3, beadY: 75, rowGap: 9.4 }
/** How wide a string of beads is. */
export const STRING_W = CELL.pitch * (CELL.beads - 1) + CELL.beadR * 2 + 1
type CellMore = { percent: number | null; color: string; name?: string }
type CellOpts = { sub?: string; percent?: number | null; color?: string; more?: CellMore[]; bars?: boolean }
const known = (p: number | null | undefined): p is number => typeof p === 'number' && Number.isFinite(p)
/** The second row a gauge shows, if any: the most used of the models' own weeks. The words that name
 *  it in the line go on with every other model's, so none is left out. */
const secondOf = (o: CellOpts) => {
  if (!o.bars || !o.more?.length) return null
  const [m, ...rest] = [...o.more].sort((x, y) => (known(y.percent) ? y.percent : -1) - (known(x.percent) ? x.percent : -1))
  const words = ({ name = 'model', percent }: CellMore) => `${name.charAt(0).toUpperCase()}${name.slice(1)} ${known(percent) ? `${Math.round(percent)}%` : '—'}`
  return { ...m!, words: [m!, ...rest].map(words).join(' · ') }
}
/** Where the second row's dot stands in the line: after the first words. */
const keyX = (sub: string) => (sub ? roundWidth(sub, CELL.subFs) + 8 : 0)
/** How wide a column's words, and a gauge's beads, are. */
const cellInner = (label: string, value: string, opts: CellOpts) => {
  const second = secondOf(opts)
  const sub = opts.sub ?? ''
  return Math.ceil(
    Math.max(
      roundWidth(label, CELL.capFs),
      roundWidth(value, CELL.fs, true),
      second ? keyX(sub) + 9 + roundWidth(second.words, CELL.subFs) : roundWidth(sub, CELL.subFs),
      opts.bars ? STRING_W : 0,
    ),
  )
}
/** How wide a column wants to be, the gutter after it included: the ledger shares the pane's width in proportion to these. */
export const cellNeed = (label: string, value: string, opts: CellOpts = {}) => cellInner(label, value, opts) + CELL.gutter

const rule = (w: number) => `<rect width="${w}" height="1" fill="${INK.line}"/>`
/** A string of beads: each a ring, filled from the left up to the share used, so the last may be part full; a sliver of use still shows. */
const beads = (y: number, pct: number, fill: string) => {
  const { beads: n, pitch, beadR: R } = CELL
  const used = (Math.min(100, pct) / 100) * n
  return Array.from({ length: n }, (_, i) => {
    const cx = i * pitch + R + 0.5
    const share = pct > 0 ? Math.min(1, i === 0 ? Math.max(0.35, used) : used - i) : 0
    const edge = (2 * share - 1) * R
    const half = Math.sqrt(Math.max(0, R * R - edge * edge))
    const inside =
      share >= 1 ? `<circle class="full" cx="${cx.toFixed(1)}" cy="${y}" r="${R}" fill="${fill}"/>`
      : share > 0.05 ? `<path class="part" d="M${(cx + edge).toFixed(2)} ${(y - half).toFixed(2)}A${R} ${R} 0 ${share > 0.5 ? 1 : 0} 0 ${(cx + edge).toFixed(2)} ${(y + half).toFixed(2)}z" fill="${fill}"/>`
      : ''
    return `<circle cx="${cx.toFixed(1)}" cy="${y}" r="${R}" fill="none" stroke="${share > 0.05 ? fill : INK.detail}" stroke-width="1"/>${inside}`
  }).join('')
}
export const cellSvg = (label: string, value: string, opts: CellOpts & { alert?: number | null } = {}) => {
  const C = CELL
  const H = C.height
  const sub = opts.sub ?? ''
  const color = opts.color ?? HUE.clay
  const second = secondOf(opts)
  const inner = cellInner(label, value, opts)
  const width = inner + C.gutter
  // Not known yet: empty beads, so the column keeps its shape, and a quiet dash over it.
  const gauge = opts.bars === true
  const used = known(opts.percent) ? opts.percent : 0
  const meter = !gauge ? '' : second
    ? beads(C.beadY - 2, used, color) + beads(C.beadY - 2 + C.rowGap, known(second.percent) ? second.percent : 0, second.color)
    : beads(C.beadY, used, color)
  // A meter just crossed into warning or danger (`alert`, the one-shot's age): a glow behind it pulses three times.
  const alertDelay = gauge ? oneShot(opts.alert, MOTION.alertMs) : null
  const glow = alertDelay ? `<rect class="alert" x="0" y="${C.beadY - C.beadR - 3}" width="${STRING_W}" height="${C.beadR * 2 + 6}" rx="6" fill="${color}" opacity="0"/>` : ''
  // Ink, unless the gauge has something to say: at rest the clay stays in the beads.
  const figure = color === HUE.sand || color === HUE.brick ? color : value === '—' ? INK.detail : INK.value
  const line = (x: number, t: string) => `<text x="${x}" y="${C.subY}" ${ROUND_FACE} font-size="${C.subFs}" fill="${INK.detail}">${esc(t)}</text>`
  const body =
    rule(width) +
    `<text x="0" y="${C.capY}" font-family="${ROUND}" font-size="${C.capFs}" fill="${INK.label}">${esc(label)}</text>` +
    `<text x="0" y="${C.figY}" ${ROUND_FACE} font-size="${C.fs}" font-weight="600" fill="${figure}">${esc(value)}</text>` +
    (sub ? line(0, sub) : '') +
    (second ? `<circle cx="${keyX(sub) + 2.5}" cy="${C.subY - 3.5}" r="2.5" fill="${second.color}"/>` + line(keyX(sub) + 9, second.words) : '') +
    glow +
    meter
  const style = alertDelay
    ? motionStyle(`@keyframes alert{0%,33%,66%,100%{opacity:0}16%,50%,83%{opacity:.38}}.alert{animation:alert ${MOTION.alertMs}ms ${EASE.inOut} ${alertDelay} both}`)
    : ''
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${H}" viewBox="0 0 ${width} ${H}">${body}${style}${themeStyle(body)}</svg>`, width, height: H }
}
/** The hairline alone, as tall as a column: it carries the rule over the air before a column and what its words leave free (very wide, cropped). */
export const fillSvg = () => {
  const { wide, height } = CELL
  const body = rule(wide)
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${height}" viewBox="0 0 ${wide} ${height}" preserveAspectRatio="xMinYMid slice">${body}${themeStyle(body)}</svg>`, width: wide, height }
}

/** The frame round a control or the turn's state, all as tall as the level switch. */
const frame = (w: number, color: string = INK.detail) =>
  `<rect x=".5" y=".5" width="${w - 1}" height="${CTRL.key + CTRL.inset * 2 - 1}" rx="8" fill="none" stroke="${color}" stroke-opacity=".5"/>`

/**
 * How the turn stands, beside the level switch: a small diamond in the state's colour and the word. It
 * breathes only while `motion` (Claude works); as a turn ends, once, it pops with a burst when it
 * went well, the state shakes when it failed, and the diamond fades in when it was stopped.
 */
export const stateSvg = (word: string, color: string, motion = false, end: { age: number | null; as: 'done' | 'error' | 'stopped' } | null = null) => {
  const h = CTRL.key + CTRL.inset * 2
  const fs = 13
  const cx = 14 // room at the left for the ping to leave the dot uncut
  const width = Math.ceil(cx + 10 + roundWidth(word, fs, true) + 9)
  const endDelay = motion || !end ? null : oneShot(end.age, MOTION.endMs)
  const pop = endDelay !== null && end?.as === 'done'
  const shake = endDelay !== null && end?.as === 'error'
  const fade = endDelay !== null && end?.as === 'stopped'
  const dotAt = `transform-box:fill-box;transform-origin:center`
  const body =
    frame(width, color) +
    (shake ? '<g class="shake">' : '') +
    // The ping: a ring that leaves the dot and fades, at rest unseen (opacity 0).
    (motion || pop ? `<circle cx="${cx}" cy="${h / 2}" r="3" fill="none" stroke="${color}" stroke-width="1.2" opacity="0" class="${motion ? 'ping' : 'burst'}"/>` : '') +
    diamond(cx, h / 2, 4.5, color, motion ? ' class="dot"' : pop ? ' class="pop"' : fade ? ' class="fade"' : '') +
    `<text x="${cx + 10}" y="${h / 2 + 4.3}" ${ROUND_FACE} font-size="${fs}" font-weight="600" fill="${color}">${esc(word)}</text>` +
    (shake ? '</g>' : '')
  const style = motion
    ? motionStyle(
        `@keyframes dot{50%{opacity:.35}}.dot{animation:dot ${MOTION.haloMs}ms ${EASE.inOut} infinite}` +
          `@keyframes ping{0%{opacity:.6;transform:scale(1)}60%,100%{opacity:0;transform:scale(2.4)}}.ping{${dotAt};animation:ping ${MOTION.haloMs}ms ${EASE.out} infinite}`,
      )
    : pop
      ? motionStyle(
          `@keyframes pop{0%{transform:scale(.3)}55%{transform:scale(1.35)}100%{transform:scale(1)}}.pop{${dotAt};animation:pop ${MOTION.endMs}ms ${EASE.spring} ${endDelay} both}` +
            `@keyframes burst{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(2.4)}}.burst{${dotAt};animation:burst ${MOTION.endMs}ms ${EASE.out} ${endDelay} both}`,
        )
      : shake
        ? motionStyle(`@keyframes shake{0%,100%{transform:translateX(0)}15%,55%{transform:translateX(-2px)}35%,75%{transform:translateX(2px)}}.shake{animation:shake ${MOTION.endMs}ms ${EASE.inOut} ${endDelay} both}`)
        : fade
          ? motionStyle(`@keyframes fade{from{opacity:.15}}.fade{animation:fade ${MOTION.endMs}ms ${EASE.out} ${endDelay} both}`)
          : ''
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}" viewBox="0 0 ${width} ${h}">${body}${style}${themeStyle(body)}</svg>`, width, height: h }
}

/** A small diamond, the band's mark before a word. */
const diamond = (x: number, y: number, r: number, fill: string, more = '') => `<path d="M${x} ${y - r}l${r} ${r}l${-r} ${r}l${-r} ${-r}z" fill="${fill}"${more}/>`

/** The band's foot: what is loaded at the left, what it runs on at the right, all in small print. */
export const FOOT = { height: 20, fs: 12 }
const footText = (x: number, t: string, fill: string) => `<text x="${x}" y="${FOOT.height / 2 + 4}" ${ROUND_FACE} font-size="${FOOT.fs}" fill="${fill}">${esc(t)}</text>`
/** The colophon: the plugin's version, the skills' version and which copy of the skills runs. */
export const metaSvg = (version: string, skills: string, from: string) => {
  const t = `v${version} · Skills ${skills} · ${from}`
  const w = Math.ceil(roundWidth(t, FOOT.fs))
  const value = (v: string) => `<tspan fill="${INK.label}">${esc(v)}</tspan>`
  // Set from its right end, so it closes on the band's edge whatever face the machine has.
  const body = `<text x="${w}" y="${FOOT.height / 2 + 4}" text-anchor="end" ${ROUND_FACE} font-size="${FOOT.fs}" fill="${INK.detail}">v${value(version)} · Skills ${value(skills)} · ${value(from)}</text>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${FOOT.height}" viewBox="0 0 ${w} ${FOOT.height}">${body}${themeStyle(body)}</svg>`, width: w, height: FOOT.height, alt: t }
}
/** The word that opens the row of skills. */
export const skillsLabelSvg = () => {
  const w = roundWidth('Skills', FOOT.fs) + 4
  const body = footText(0, 'Skills', INK.detail)
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${FOOT.height}" viewBox="0 0 ${w} ${FOOT.height}">${body}${themeStyle(body)}</svg>`, width: w, height: FOOT.height }
}
/** A skill's name as the band writes it: a skill's own name can hold no slash. */
export const skillWord = (name: string) => ({ 'ux-ui': 'UX/UI', 'cyber-security': 'Cyber Security', 'bug-hunter': 'Bug Hunter', infrastructure: 'Infrastructure', performance: 'Performance', 'data-analysis': 'Data Analysis', release: 'Release', integration: 'Integration', code: 'Code' })[name] ?? name
/** One loaded skill: its name after a small diamond in the colour of its octopus (clay for the core). The band wraps them. */
export const skillChipSvg = (name: string, loaded?: number | null) => {
  const h = FOOT.height
  const w = Math.ceil(11 + roundWidth(skillWord(name), FOOT.fs) + 3)
  const body = diamond(4, h / 2, 3.5, partTint(name)) + footText(11, skillWord(name), INK.label)
  // A skill just loaded (`loaded`, the one-shot's age): the chip springs in from its middle.
  const pop = oneShot(loaded, MOTION.chipMs)
  const style = pop
    ? motionStyle(`@keyframes chip{from{opacity:0;transform:scale(.6)}}.chip{transform-box:fill-box;transform-origin:center;animation:chip ${MOTION.chipMs}ms ${EASE.spring} ${pop} both}`)
    : ''
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${pop ? `<g class="chip">${body}</g>` : body}${style}${themeStyle(body)}</svg>`, width: w, height: h }
}

/** The controls: a key's height and type, and the level switch's seats (`seat` a word's room, `inset` the air above and below). */
export const CTRL = { key: 24, fs: 13, seat: 56, inset: 2 }

/**
 * The level switch: the levels in a row, the one in use bold, in clay (or `litColor`), after a bead
 * of its colour; every seat as wide, all in one frame with a line between them. It is cut in pieces that lie edge to edge:
 * a strip above, the seats (each under a Button of its own), a strip below. A seat is as tall as the
 * app's hover box, which the band centres in it.
 */
export const switchSvgs = (labels: readonly string[], lit: number, opts: { litColor?: string; picked?: number | null; seat?: number } = {}) => {
  const { key: h, inset, fs } = CTRL
  const seat = opts.seat ?? CTRL.seat
  const W = seat * labels.length
  const H = h + inset * 2
  // A line between two seats: the frame's own, from its top edge to its foot without crossing either. Each
  // is the first whole pixel of the seat at its right, so no cut runs through it and it stays sharp.
  const rules = labels.slice(1).map((_, i) => `<path d="M${(i + 1) * seat + 0.5} 1V${H - 1}" stroke="${INK.detail}" stroke-opacity=".5"/>`).join('')
  // Every piece holds the whole frame and its lines, and shows its own part of them.
  const piece = (x: number, y: number, w: number, height: number, word = '', style = '') => {
    const inner = frame(W) + rules + word
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${height}" viewBox="${x} ${y} ${w} ${height}">${inner}${style}${themeStyle(inner)}</svg>`, width: w, height }
  }
  // Just picked (`picked`, the one-shot's age): the bead before it springs out from its middle.
  const pick = oneShot(opts.picked, MOTION.pickMs)
  const style = pick
    ? motionStyle(`@keyframes pick{from{opacity:0;transform:scale(.2)}}.pick{transform-box:fill-box;transform-origin:center;animation:pick ${MOTION.pickMs}ms ${EASE.spring} ${pick} both}`)
    : ''
  const seats = labels.map((label, i) => {
    const x = i * seat
    const on = i === lit
    const color = on ? (opts.litColor ?? HUE.clay) : INK.label
    // The bead and the word are centred together.
    const half = roundWidth(label, fs, true) / 2
    const line = on ? `<circle cx="${(x + seat / 2 - half - 0.5).toFixed(1)}" cy="${H / 2}" r="3" fill="${color}"${pick ? ' class="pick"' : ''}/>` : ''
    const word = `<text x="${x + seat / 2 + (on ? 6.5 : 0.5)}" y="${H / 2 + 4.3}" text-anchor="middle" font-family="${ROUND}" font-size="${fs}"${on ? ' font-weight="700"' : ''} fill="${color}">${esc(label)}</text>`
    return piece(x, inset, seat, h, line + word, on ? style : '')
  })
  return { top: piece(0, 0, W, inset), seats, bottom: piece(0, H - inset, W, inset) }
}

/** The Save control: clay print to press, or a quiet "Saved" once the level is the default. Its marks
 *  are strokes, not type: a picture sees only the fonts on the machine. */
export const saveSvg = (saved: boolean) => {
  const h = CTRL.key + CTRL.inset * 2
  const label = saved ? 'Saved' : 'Save'
  const color = saved ? INK.detail : HUE.clay
  const w = 20 + roundWidth(label, CTRL.fs, true) + 14
  const mark = saved ? 'M6 12.5l2.8 2.8L14.5 9' : 'M10.5 7v7M7.5 11.2l3 3 3-3M6.5 17h8'
  const body =
    frame(w) +
    `<g transform="translate(4 2)">` +
    `<path d="${mark}" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<text x="20" y="${CTRL.key / 2 + 4.3}" font-family="${ROUND}" font-size="${CTRL.fs}" font-weight="600" fill="${color}">${label}</text>` +
    '</g>'
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${themeStyle(body)}</svg>`, width: w, height: h }
}

/** The way to the settings page: two sliders and the word, quiet beside the switch. */
export const settingsSvg = () => {
  const h = CTRL.key + CTRL.inset * 2
  const w = 21 + roundWidth('Settings', CTRL.fs, true) + 14
  const body =
    frame(w) +
    `<g transform="translate(4 2)">` +
    `<path d="M5 8.5h4M13 8.5h3M5 14.5h2M11 14.5h5" fill="none" stroke="${INK.label}" stroke-width="1.4" stroke-linecap="round"/><circle cx="11" cy="8.5" r="1.8" fill="none" stroke="${INK.label}" stroke-width="1.4"/><circle cx="9" cy="14.5" r="1.8" fill="none" stroke="${INK.label}" stroke-width="1.4"/>` +
    `<text x="21" y="${CTRL.key / 2 + 4.3}" font-family="${ROUND}" font-size="${CTRL.fs}" font-weight="600" fill="${INK.label}">Settings</text>` +
    '</g>'
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${themeStyle(body)}</svg>`, width: w, height: h }
}
