// The band's look, drawn from Claude's own: a quiet ledger. Serif figures in ink on shared baselines
// under one hairline, a sans for every other word, and clay kept for what is live: the bot, the
// meters and the level in use.
// Pure builders like chat.ts (no engine calls), drawn from its colours so every picture follows
// the app's theme (`themeStyle`).

import { EASE, HUE, INK, labelWidth, MOTION, motionStyle, oneShot, themeStyle } from './chat'
import { hatTint } from './bots'
import { iconGroup } from './icons'

// A picture is XML, which has no way to write a control character or half of a surrogate pair: one
// of them in an agent's name would leave the whole picture undrawn. They show nothing, so they go.
const NOT_XML = /[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu
export const esc = (s: string) => s.replace(NOT_XML, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/**
 * The band's sans: Anthropic Sans where the machine has it, else the system face, with Thai and
 * Japanese faces ahead of the generic fallback. (The family is Anthropic's own and is not shipped
 * with this plugin: a picture only sees fonts installed on the machine, not the app's web fonts.)
 */
export const SANS = "'Anthropic Sans',anthropicSans,ui-sans-serif,system-ui,'Noto Sans Thai','Noto Sans JP',sans-serif"
/** The band's serif, for the project's name, the ledger's figures and the names on the cards: Anthropic Serif, then Georgia as claude.ai itself falls back. */
export const SERIF = "'Anthropic Serif',anthropicSerif,Georgia,'Times New Roman','Noto Serif Thai','Noto Serif JP',serif"
/** Figures keep a fixed width, so a changing number does not shift its neighbours. */
export const FACE = `font-family="${SANS}" style="font-variant-numeric:tabular-nums lining-nums"`
export const SERIF_FACE = `font-family="${SERIF}" style="font-variant-numeric:tabular-nums lining-nums"`

/**
 * The seam: a soft light over the ledger's first hairline, taking no room of its own. While Claude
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
 * The project and its branch on one line: the project's name in the serif, the branch after it
 * with a branch mark, both on one baseline. Sized to its text, left aligned.
 */
export const HEAD = { height: 28, titleFs: 17, branchFs: 12, indent: 4 }
export const headSvg = (title: string, branch: string | null) => {
  const H = HEAD
  const titleW = Math.ceil(labelWidth(title, H.titleFs, true) * 1.08)
  const x0 = H.indent // air between the Claude mark and the name
  const width = Math.ceil(x0 + titleW + (branch ? 12 + 16 + labelWidth(branch, H.branchFs) * 1.1 : 0) + 6)
  const body =
    `<text x="${x0}" y="20" ${SERIF_FACE} font-size="${H.titleFs}" font-weight="600" fill="${INK.value}">${esc(title)}</text>` +
    (branch ? iconGroup('branch', INK.detail, x0 + titleW + 12, 9.5, 12, 2, 0) + `<text x="${x0 + titleW + 28}" y="20" font-family="${SANS}" font-size="${H.branchFs}" fill="${INK.label}">${esc(branch)}</text>` : '')
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${H.height}" viewBox="0 0 ${width} ${H.height}">${body}${themeStyle(body)}</svg>`, width, height: H.height }
}

/**
 * The ledger: the figures in columns under one hairline, straight on the band (the app frames the
 * band already, so no card inside it). Every column sets its caption, figure and line on the same
 * three baselines; a gauge adds a meter on a fourth row, as wide as the column's words. Figures are
 * ink: a colour on one means its meter has reached careful or danger. The context leads, set larger.
 * A model's own week (`more`) is a second meter under the week's, its name in the line after a dot
 * of that meter's colour. A column is pictures side by side so it can stretch with the pane: `dividerSvg`,
 * the small line before it, `cellSvg`, as wide as it needs, and `fillSvg`, the hairline alone, over
 * what is left.
 */
export const CELL = { height: 90, gutter: 10, wide: 2400, capFs: 11.5, capY: 19, fs: 23, leadFs: 30, figY: 49, subFs: 10.5, subY: 65, meterW: 80, leadW: 108, meterY: 74, meterH: 4 }
type CellMore = { percent: number | null; color: string; name?: string }
type CellOpts = { sub?: string; percent?: number | null; color?: string; more?: CellMore[]; bars?: boolean; lead?: boolean }
const known = (p: number | null | undefined): p is number => typeof p === 'number' && Number.isFinite(p)
/** The second meter a gauge shows, if any: the most used of the models' own weeks. The words that name
 *  it in the line go on with every other model's, so none is left out. */
const secondOf = (o: CellOpts) => {
  if (!o.bars || !o.more?.length) return null
  const [m, ...rest] = [...o.more].sort((x, y) => (known(y.percent) ? y.percent : -1) - (known(x.percent) ? x.percent : -1))
  const words = ({ name = 'model', percent }: CellMore) => `${name.charAt(0).toUpperCase()}${name.slice(1)} ${known(percent) ? `${Math.round(percent)}%` : '—'}`
  return { ...m!, words: [m!, ...rest].map(words).join(' · ') }
}
/** Where the second meter's dot stands in the line: after the first words. */
const keyX = (sub: string) => (sub ? labelWidth(sub, CELL.subFs) + 8 : 0)
/** How wide a column's words are: its meter is drawn to this. */
const cellInner = (label: string, value: string, opts: CellOpts) => {
  const second = secondOf(opts)
  const sub = opts.sub ?? ''
  return Math.ceil(
    Math.max(
      labelWidth(label, CELL.capFs),
      labelWidth(value, opts.lead ? CELL.leadFs : CELL.fs),
      second ? keyX(sub) + 9 + labelWidth(second.words, CELL.subFs) : labelWidth(sub, CELL.subFs),
      opts.bars ? (opts.lead ? CELL.leadW : CELL.meterW) : 0,
    ),
  )
}
/** How wide a column wants to be, the gutter after it included: the ledger shares the pane's width in proportion to these. */
export const cellNeed = (label: string, value: string, opts: CellOpts = {}) => cellInner(label, value, opts) + CELL.gutter

const rule = (w: number) => `<rect width="${w}" height="1" fill="${INK.line}"/>`
export const cellSvg = (label: string, value: string, opts: CellOpts & { alert?: number | null } = {}) => {
  const C = CELL
  const H = C.height
  const sub = opts.sub ?? ''
  const color = opts.color ?? HUE.clay
  const second = secondOf(opts)
  const inner = cellInner(label, value, opts)
  const width = inner + C.gutter
  // A meter: the track, and the share used over it, a sliver of use still showing a dot.
  const bar = (y: number, h: number, pct: number, fill: string) =>
    `<rect x="0" y="${y}" width="${inner}" height="${h}" rx="${h / 2}" fill="${INK.track}"/>` +
    (pct > 0 ? `<rect x="0" y="${y}" width="${Math.max(h, (inner * Math.min(100, pct)) / 100).toFixed(1)}" height="${h}" rx="${h / 2}" fill="${fill}"/>` : '')
  // Not known yet: the track alone, so the column keeps its shape, and a quiet dash over it.
  const gauge = opts.bars === true
  const used = known(opts.percent) ? opts.percent : 0
  const meter = !gauge ? '' : second
    ? bar(C.meterY - 1, 3, used, color) + bar(C.meterY + 4, 3, known(second.percent) ? second.percent : 0, second.color)
    : bar(C.meterY, C.meterH, used, color)
  // A meter just crossed into warning or danger (`alert`, the one-shot's age): a glow behind it pulses three times.
  const alertDelay = gauge ? oneShot(opts.alert, MOTION.alertMs) : null
  const glow = alertDelay ? `<rect class="alert" x="0" y="${C.meterY - 3}" width="${inner}" height="${C.meterH + 6}" rx="5" fill="${color}" opacity="0"/>` : ''
  // Ink, unless the gauge has something to say: at rest the clay stays in the meter.
  const figure = color === HUE.sand || color === HUE.brick ? color : value === '—' ? INK.detail : INK.value
  const line = (x: number, t: string) => `<text x="${x}" y="${C.subY}" ${FACE} font-size="${C.subFs}" fill="${INK.detail}">${esc(t)}</text>`
  const body =
    rule(width) +
    `<text x="0" y="${C.capY}" font-family="${SANS}" font-size="${C.capFs}" font-weight="500" fill="${INK.label}">${esc(label)}</text>` +
    `<text x="${opts.lead ? -1 : 0}" y="${C.figY}" ${SERIF_FACE} font-size="${opts.lead ? C.leadFs : C.fs}" font-weight="500" fill="${figure}">${esc(value)}</text>` +
    (sub ? line(0, sub) : '') +
    (second ? `<circle cx="${keyX(sub) + 2.5}" cy="${C.subY - 3.5}" r="2.5" fill="${second.color}"/>` + line(keyX(sub) + 9, second.words) : '') +
    glow +
    meter
  const style = alertDelay
    ? motionStyle(`@keyframes alert{0%,33%,66%,100%{opacity:0}16%,50%,83%{opacity:.38}}.alert{animation:alert ${MOTION.alertMs}ms ${EASE.inOut} ${alertDelay} both}`)
    : ''
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${H}" viewBox="0 0 ${width} ${H}">${body}${style}${themeStyle(body)}</svg>`, width, height: H }
}
/** The hairline alone, as tall as a column: it carries the rule over what a column's words leave free (very wide, cropped). */
export const fillSvg = () => {
  const { wide, height } = CELL
  const body = rule(wide)
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${height}" viewBox="0 0 ${wide} ${height}" preserveAspectRatio="xMinYMid slice">${body}${themeStyle(body)}</svg>`, width: wide, height }
}

/** The small line before a column, at the left of a picture its box crops to one cell of air; the hairline runs on over it. */
export const dividerSvg = () => {
  const { capY, subY, height } = CELL
  const w = 40
  const body = rule(w) + `<rect y="${capY - 8}" width="1" height="${subY - capY + 10}" fill="${INK.line}"/>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${height}" viewBox="0 0 ${w} ${height}" preserveAspectRatio="xMinYMid slice">${body}${themeStyle(body)}</svg>`, width: w, height }
}

/**
 * How the turn stands, beside the level switch: a dot in the state's colour and the word. The dot
 * breathes only while `motion` (Claude works); as a turn ends, once, it pops with a burst when it
 * went well, the state shakes when it failed, and the dot fades in when it was stopped.
 */
export const stateSvg = (word: string, color: string, motion = false, end: { age: number | null; as: 'done' | 'error' | 'stopped' } | null = null) => {
  const h = CTRL.key
  const fs = 12.5
  const cx = 8 // room at the left for the ping to leave the dot uncut
  const width = Math.ceil(cx + 10 + labelWidth(word, fs, true) * 1.12 + 2) // room for a face wider than the estimate
  const endDelay = motion || !end ? null : oneShot(end.age, MOTION.endMs)
  const pop = endDelay !== null && end?.as === 'done'
  const shake = endDelay !== null && end?.as === 'error'
  const fade = endDelay !== null && end?.as === 'stopped'
  const dotAt = `transform-box:fill-box;transform-origin:center`
  const body =
    (shake ? '<g class="shake">' : '') +
    // The ping: a ring that leaves the dot and fades, at rest unseen (opacity 0).
    (motion || pop ? `<circle cx="${cx}" cy="${h / 2}" r="3" fill="none" stroke="${color}" stroke-width="1.2" opacity="0" class="${motion ? 'ping' : 'burst'}"/>` : '') +
    `<circle cx="${cx}" cy="${h / 2}" r="3.5" fill="${color}"${motion ? ' class="dot"' : pop ? ' class="pop"' : fade ? ' class="fade"' : ''}/>` +
    `<text x="${cx + 10}" y="${h / 2 + 4.5}" ${FACE} font-size="${fs}" font-weight="600" fill="${color}">${esc(word)}</text>` +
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

/** The band's foot: what is loaded at the left, what it runs on at the right, all in the small sans. */
export const FOOT = { height: 20, fs: 11 }
const footText = (x: number, t: string, fill: string) => `<text x="${x}" y="${FOOT.height / 2 + 4}" ${FACE} font-size="${FOOT.fs}" fill="${fill}">${esc(t)}</text>`
/** The colophon: the plugin's version, the skills' version and which copy of the skills runs. */
export const metaSvg = (version: string, skills: string, from: string) => {
  const t = `v${version} · Skills ${skills} · ${from}`
  const w = Math.ceil(labelWidth(t, FOOT.fs) * 1.12)
  const value = (v: string) => `<tspan fill="${INK.label}">${esc(v)}</tspan>`
  // Set from its right end, so it closes on the band's edge whatever face the machine has.
  const body = `<text x="${w}" y="${FOOT.height / 2 + 4}" text-anchor="end" ${FACE} font-size="${FOOT.fs}" fill="${INK.detail}">v${value(version)} · Skills ${value(skills)} · ${value(from)}</text>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${FOOT.height}" viewBox="0 0 ${w} ${FOOT.height}">${body}${themeStyle(body)}</svg>`, width: w, height: FOOT.height, alt: t }
}
/** The word that opens the row of skills. */
export const skillsLabelSvg = () => {
  const w = labelWidth('Skills', FOOT.fs) + 4
  const body = footText(0, 'Skills', INK.detail)
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${FOOT.height}" viewBox="0 0 ${w} ${FOOT.height}">${body}${themeStyle(body)}</svg>`, width: w, height: FOOT.height }
}
/** One loaded skill: its name after a small square in the colour of its bot's hat (clay for the core). The band wraps them. */
export const skillChipSvg = (name: string, loaded?: number | null) => {
  const h = FOOT.height
  const w = Math.ceil(11 + labelWidth(name, FOOT.fs) * 1.1 + 3)
  const body = `<rect x="1" y="${h / 2 - 2.5}" width="5" height="5" rx="1" fill="${hatTint(name)}"/>` + footText(11, name, INK.label)
  // A skill just loaded (`loaded`, the one-shot's age): the chip springs in from its middle.
  const pop = oneShot(loaded, MOTION.chipMs)
  const style = pop
    ? motionStyle(`@keyframes chip{from{opacity:0;transform:scale(.6)}}.chip{transform-box:fill-box;transform-origin:center;animation:chip ${MOTION.chipMs}ms ${EASE.spring} ${pop} both}`)
    : ''
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${pop ? `<g class="chip">${body}</g>` : body}${style}${themeStyle(body)}</svg>`, width: w, height: h }
}

/** The controls: a key's height and type, and the level switch's frame round its keys (`seat` a key's room in it, `inset` the air between frame and key). */
export const CTRL = { key: 24, fs: 12, keyR: 5, seat: 50, inset: 2 }

/**
 * The level switch, as a toggle on a web page: one rounded frame, a thin line between the levels,
 * the level in use a filled key (clay, or `litColor`) floating in its seat, every seat as wide.
 * It is drawn whole and cut in pieces that lie edge to edge: a strip above, the seats (each under
 * a Button of its own), a strip below. A seat is as tall as the app's hover box, which the band
 * centres in it, so the hover floats in the seat where the lit key does.
 */
export const switchSvgs = (labels: readonly string[], lit: number, opts: { litColor?: string; picked?: number | null } = {}) => {
  const { key: h, seat, inset, keyR: r, fs } = CTRL
  const W = seat * labels.length
  const H = h + inset * 2
  const piece = (x: number, y: number, w: number, height: number, inner = '', style = '') => {
    const body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="${r + inset - 0.5}" fill="${HUE.card}" stroke="${INK.line}"/>${inner}`
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${height}" viewBox="${x} ${y} ${w} ${height}">${body}${style}${themeStyle(body)}</svg>`, width: w, height }
  }
  // Just picked (`picked`, the one-shot's age): the key springs in from its middle.
  const pick = oneShot(opts.picked, MOTION.pickMs)
  const style = pick
    ? motionStyle(`@keyframes pick{from{opacity:0;transform:scale(.55,.7)}}.pick{transform-box:fill-box;transform-origin:center;animation:pick ${MOTION.pickMs}ms ${EASE.spring} ${pick} both}`)
    : ''
  const seats = labels.map((label, i) => {
    const x = i * seat
    const on = i === lit
    const line = i > 0 ? `<rect x="${x}" y="${H / 2 - 6}" width="1" height="12" fill="${INK.detail}" fill-opacity=".45"/>` : ''
    const key = on ? `<rect x="${x + inset}" y="${inset}" width="${seat - inset * 2}" height="${h}" rx="${r}" fill="${opts.litColor ?? HUE.clay}"${pick ? ' class="pick"' : ''}/>` : ''
    const word = `<text x="${x + seat / 2}" y="${H / 2 + 4.3}" text-anchor="middle" font-family="${SANS}" font-size="${fs}" font-weight="${on ? 600 : 500}" fill="${on ? HUE.night : INK.label}">${esc(label)}</text>`
    return piece(x, inset, seat, h, line + key + word, on ? style : '')
  })
  return { top: piece(0, 0, W, inset), seats, bottom: piece(0, H - inset, W, inset) }
}

/** The Save control: clay print to press, or a quiet "Saved" once the level is the default. Its marks
 *  are strokes, not type: a picture sees only the fonts on the machine. */
export const saveSvg = (saved: boolean) => {
  const h = CTRL.key
  const label = saved ? 'Saved' : 'Save'
  const color = saved ? INK.detail : HUE.clay
  const w = 20 + labelWidth(label, CTRL.fs, true) + 6
  const mark = saved ? 'M6 12.5l2.8 2.8L14.5 9' : 'M10.5 7v7M7.5 11.2l3 3 3-3M6.5 17h8'
  const body =
    `<path d="${mark}" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<text x="20" y="${h / 2 + 4}" font-family="${SANS}" font-size="${CTRL.fs}" font-weight="600" fill="${color}">${label}</text>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${themeStyle(body)}</svg>`, width: w, height: h }
}
