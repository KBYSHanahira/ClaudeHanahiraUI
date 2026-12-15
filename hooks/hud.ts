// The band's look, drawn from Claude's own: warm paper and charcoal, one clay accent, a serif for
// names and figures, soft rounded tiles on a hairline edge, and the Claude burst for a mark.
// Pure builders like chat.ts (no engine calls), drawn from its colours so every picture follows
// the app's theme (`themeStyle`).

import { EASE, HUE, INK, labelWidth, MOTION, motionStyle, themeStyle } from './chat'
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

/** The paper-white of the burst on its clay tile, the same in both themes (not an INK colour, so the light swap leaves it). */
const CREAM = '#fffdf8'

/**
 * The Claude bot: the pixel mascot (a clay body with two arms, four legs and two black eyes) drawn on a
 * 12 x 8 grid. While Claude works (`spin`) it blinks now and then. The picture holds no figure, so a loop in
 * it never restarts.
 */
export const MARK = { size: 28 }
const BOT = { u: 3.5, cols: 12, rows: 8 }
export const markSvg = (spin = false) => {
  const S = MARK.size
  const u = BOT.u
  const BW = BOT.cols * u
  const W = BW
  const r = (c: number, y: number, w: number, h: number, fill: string, cls = '') => `<rect${cls ? ` class="${cls}"` : ''} x="${c * u}" y="${y * u}" width="${w * u}" height="${h * u}" fill="${fill}"/>`
  const eye = (c: number) => r(c, 1, 1, 1, HUE.night, spin ? 'blink' : '')
  const bot =
    r(2, 0, 8, 6, HUE.clay) + // the body
    r(0, 2, 2, 2, HUE.clay) + r(10, 2, 2, 2, HUE.clay) + // the arms
    [2, 4, 7, 9].map(c => r(c, 6, 1, 2, HUE.clay)).join('') + // the legs
    eye(3) +
    eye(8)
  const body = bot
  const style = spin
    ? motionStyle(
        `@keyframes blink{0%,44%,50%,100%{transform:scale(1,1)}47%{transform:scale(1,.15)}}` +
          `.blink{transform-box:fill-box;transform-origin:center;animation:blink ${MOTION.blinkMs}ms linear infinite}`
      )
    : ''
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${S}" viewBox="0 0 ${W} ${S}" shape-rendering="crispEdges">${body}${style}${themeStyle(body)}</svg>`, width: W, height: S }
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
 * The stat strips: two full-width rounded cards, each a row of equal cells parted by hairlines.
 * A cell is drawn in two kinds of picture so it can stretch with the pane: `cellSvg`, very wide
 * (CELL.wide) and left aligned, cropped by its box at the right (`slice`), carries the cell's
 * frame and every word; `capSvg` is the right end of the last cell. A cell holds a caption beside
 * a small icon, the figure large, and one dim line; a gauge cell (`bars`) also has a thin rounded
 * meter under the figure (a model's own week a thinner one under it) and is taller.
 */
export const CELL = { bars: 72, flat: 62, pad: 14, radius: 12, capW: 13, inset: 12, wide: 2400, capFs: 11.5, fs: 19, subFs: 10.5, meterW: 100, iconSize: 12 }
const cellH = (bars: boolean) => (bars ? CELL.bars : CELL.flat)
export const cellSvg = (
  label: string,
  value: string,
  opts: { icon?: IconName; sub?: string; percent?: number | null; color?: string; more?: { percent: number | null; color: string }[]; first?: boolean; bars?: boolean; gap?: number } = {},
) => {
  const C = CELL
  const H = cellH(opts.bars === true)
  const r = C.radius
  const sub = opts.sub ?? ''
  const color = opts.color ?? HUE.clay
  const bar = (y: number, h: number, pct: number, fill: string) =>
    `<rect x="${C.pad}" y="${y}" width="${C.meterW}" height="${h}" rx="${h / 2}" fill="${INK.track}"/>` +
    (pct > 0 ? `<rect x="${C.pad}" y="${y}" width="${Math.max(h, +((C.meterW * Math.min(100, pct)) / 100).toFixed(1))}" height="${h}" rx="${h / 2}" fill="${fill}"/>` : '')
  const meter = opts.bars && typeof opts.percent === 'number' && Number.isFinite(opts.percent) ? bar(46, 3, Math.max(0, opts.percent), color) : ''
  const more = opts.bars
    ? (opts.more ?? [])
        .slice(0, 1)
        .map(m => bar(51, 2, typeof m.percent === 'number' && Number.isFinite(m.percent) ? Math.max(0, m.percent) : 0, m.color))
        .join('')
    : ''
  // The frame: the first cell opens the card with its rounded left end; the others start at a hairline.
  const frame = opts.first
    ? `<path d="M${C.wide} 0H${r}A${r} ${r} 0 0 0 0 ${r}V${H - r}A${r} ${r} 0 0 0 ${r} ${H}H${C.wide}Z" fill="${HUE.card}"/>` +
      `<path d="M${C.wide} .5H${r}A${r - 0.5} ${r - 0.5} 0 0 0 .5 ${r}V${H - r}A${r - 0.5} ${r - 0.5} 0 0 0 ${r} ${H - 0.5}H${C.wide}" fill="none" stroke="${INK.line}"/>`
    : `<rect width="${C.wide}" height="${H}" fill="${HUE.card}"/>` +
      `<path d="M${C.wide} .5H0M${C.wide} ${H - 0.5}H0" fill="none" stroke="${INK.line}"/>` +
      `<path d="M.5 ${C.inset}V${H - C.inset}" stroke="${INK.line}"/>`
  const capX = opts.icon ? C.pad + C.iconSize + 6 : C.pad
  const body =
    frame +
    (opts.icon ? iconGroup(opts.icon, INK.detail, C.pad, 5.5, C.iconSize, 2.2, 0) : '') +
    `<text x="${capX}" y="15.5" font-family="${SANS}" font-size="${C.capFs}" fill="${INK.label}">${esc(label)}</text>` +
    `<text x="${C.pad}" y="38" ${FACE} font-size="${C.fs}" font-weight="600" fill="${opts.color ?? INK.value}">${esc(value)}</text>` +
    meter +
    more +
    (sub ? `<text x="${C.pad}" y="${opts.bars ? 65 : 54}" font-family="${SANS}" font-size="${C.subFs}" fill="${INK.label}">${esc(sub)}</text>` : '')
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${C.wide}" height="${H + (opts.gap ?? 0)}" viewBox="0 0 ${C.wide} ${H + (opts.gap ?? 0)}" preserveAspectRatio="xMinYMid slice">${body}${themeStyle(body)}</svg>`, width: C.wide, height: H + (opts.gap ?? 0) }
}
/** The right end of a strip: the last cell's rounded corners, `bars` as tall as its cells. */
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

/** The track of the level switch and the state bar: one rounded capsule cut into pictures, its ends on the first and last. */
const trackRect = (w: number, pos: 'first' | 'mid' | 'last' | 'only') => {
  const h = CTRL.height
  const left = pos === 'first' || pos === 'only'
  const right = pos === 'last' || pos === 'only'
  // A rounded rect wider than the picture: the end that is not an end of the track runs off its edge.
  const x = left ? 0.5 : -20
  return `<rect x="${x}" y="0.5" width="${w - 0.5 - x + (right ? 0 : 20)}" height="${h - 1}" rx="${(h - 1) / 2}" fill="${HUE.card}" stroke="${INK.line}"/>`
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
export const statusBarSvgs = (word: string, color: string, version: string, skills: string, from: string, motion = false, level = '') => {
  const h = CTRL.height
  const fs = 11.5
  const pad = 13
  const SPACING = 0.6
  const W = word.toUpperCase()
  const LV = level.toUpperCase()
  // Capitals set with a little tracking: a text's width is its characters plus the tracking.
  const est = (t: string, bold = false) => labelWidth(t, fs, bold) + Math.ceil(t.length * SPACING)
  const part = (t: string, fill: string, weight = 400, dx = 0) => `<tspan${dx ? ` dx="${dx}"` : ''} font-weight="${weight}" fill="${fill}">${esc(t)}</tspan>`
  const mid = (w: number, ...tspans: string[]) => `<text x="${w / 2}" y="${h / 2 + 4}" text-anchor="middle" ${FACE} font-size="${fs}" letter-spacing="${SPACING}">${tspans.join('')}</text>`
  type Cell = { alt: string; width: number; draw: (w: number) => string; loop?: boolean }
  // PROCESS | VERSION : 1.17.0 | SKILL V36 [ FULL ] | SSH
  const cells: Cell[] = [
    {
      alt: word,
      width: pad + 14 + est(W, true) + pad,
      draw: () =>
        `<circle cx="${pad + 3.5}" cy="${h / 2}" r="3.5" fill="${color}"${motion ? ' class="dot"' : ''}/>` +
        `<text x="${pad + 14}" y="${h / 2 + 4}" ${FACE} font-size="${fs}" font-weight="600" letter-spacing="${SPACING}" fill="${INK.value}">${esc(W)}</text>`,
      loop: motion,
    },
    {
      alt: `version ${version}`,
      width: est('VERSION') + 4 + est(':') + 4 + est(version, true) + pad * 2,
      draw: w => mid(w, part('VERSION', INK.detail, 500), part(':', INK.detail, 400, 4), part(version, INK.value, 600, 4)),
    },
    {
      alt: `skill ${skills}${level ? `, ${LV}` : ''}`,
      width: est('SKILL') + 5 + est(skills, true) + (LV ? 4 + est('[') + 4 + est(LV, true) + 4 + est(']') : 0) + pad * 2,
      draw: w => mid(w, part('SKILL', INK.detail, 500), part(skills, INK.value, 600, 5), ...(LV ? [part('[', INK.detail, 400, 4), part(LV, HUE.clay, 700, 4), part(']', INK.detail, 400, 4)] : [])),
    },
    { alt: from, width: est(from.toUpperCase(), true) + pad * 2, draw: w => mid(w, part(from.toUpperCase(), INK.label, 600)) },
  ]
  const style = motion ? motionStyle(`@keyframes dot{50%{opacity:.35}}.dot{animation:dot ${MOTION.haloMs}ms ${EASE.inOut} infinite}`) : ''
  return cells.map((c, i) => {
    const pos = i === 0 ? 'first' : i === cells.length - 1 ? 'last' : 'mid'
    const body = trackRect(c.width, pos) + (i > 0 ? `<path d="M.5 7V${h - 7}" stroke="${INK.line}"/>` : '') + c.draw(c.width)
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${h}" viewBox="0 0 ${c.width} ${h}">${body}${i === 0 ? style : ''}${themeStyle(body)}</svg>`, width: c.width, height: h, alt: c.alt, loop: c.loop === true }
  })
}

/**
 * One loaded skill as a small chip for the band's foot: a clay dot and its name on a quiet track.
 * The band wraps them.
 */
export const SKILL_CHIP = { height: 20, fs: 11, pad: 9 }
export const skillChipSvg = (name: string) => {
  const P = SKILL_CHIP
  const w = Math.ceil(P.pad + 12 + labelWidth(name, P.fs) + P.pad)
  const h = P.height
  const body =
    `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${(h - 1) / 2}" fill="${HUE.card}" stroke="${INK.line}"/>` +
    `<circle cx="${P.pad + 2.5}" cy="${h / 2}" r="2.5" fill="${HUE.clay}"/>` +
    `<text x="${P.pad + 12}" y="${h / 2 + 4}" font-family="${SANS}" font-size="${P.fs}" fill="${INK.label}">${esc(name)}</text>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${themeStyle(body)}</svg>`, width: w, height: h }
}

/** The height every control on the band shares, and its type. */
export const CTRL = { height: 26, fs: 12.5 }

/**
 * One segment of the level switch, a picture of its own so the segments lie edge to edge as one
 * rounded track: the track's ends are on the first and last, and the level in use is a lit pill
 * inset in its segment (clay, or `litColor`), dark ink on it. `pos` says which end it is.
 */
export const segmentSvg = (label: string, opts: { lit?: boolean; litColor?: string; pos: 'first' | 'mid' | 'last' | 'only' }) => {
  const h = CTRL.height
  const w = Math.max(46, Math.ceil(labelWidth(label, CTRL.fs, true) + 24))
  const track = trackRect(w, opts.pos)
  const pill = opts.lit ? `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="${(h - 6) / 2}" fill="${opts.litColor ?? HUE.clay}"/>` : ''
  const text = `<text x="${w / 2}" y="${h / 2 + 4.6}" text-anchor="middle" font-family="${SANS}" font-size="${CTRL.fs}" font-weight="${opts.lit ? 600 : 500}" fill="${opts.lit ? HUE.night : INK.label}">${esc(label)}</text>`
  const body = track + pill + text
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${themeStyle(body)}</svg>`, width: w, height: h }
}

/** The Save control: an outlined pill to press, or a quiet "Saved" once the level is the default. */
export const saveSvg = (saved: boolean) => {
  const h = CTRL.height
  const label = saved ? '✓ Saved' : 'Save as default'
  const w = Math.ceil(labelWidth(label, CTRL.fs, true) + 24)
  const body = saved
    ? `<text x="${w / 2}" y="${h / 2 + 4.6}" text-anchor="middle" font-family="${SANS}" font-size="${CTRL.fs}" fill="${INK.detail}">${label}</text>`
    : `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${(h - 1) / 2}" fill="none" stroke="${HUE.clay}" stroke-opacity="0.7"/>` +
      `<text x="${w / 2}" y="${h / 2 + 4.6}" text-anchor="middle" font-family="${SANS}" font-size="${CTRL.fs}" font-weight="600" fill="${HUE.clay}">${label}</text>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${themeStyle(body)}</svg>`, width: w, height: h }
}
