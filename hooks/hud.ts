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

/** The paper-white of the burst on its clay tile, the same in both themes (not an INK colour, so the light swap leaves it). */
const CREAM = '#fffdf8'

/**
 * The Claude bot: the pixel mascot (a clay body with two arms, four legs and two black eyes) drawn on a
 * 12 x 8 grid, in a mood, each a loop in a picture that holds no figure (so it never restarts):
 * - `walk`, while Claude works: it walks on the spot, legs stepping in turn, body bobbing a pixel, and blinks;
 * - `think`, while a tool runs long: it stands and looks about, eyes to one side, then the other;
 * - `sleep`, idle a while: eyes shut, a slow breath, and a small z rising from beside its head;
 * - `rest`: still.
 * As a turn ends (`end`, the one-shot's age and how it ended) it cheers, arms up twice, when it went
 * well, and winces, eyes squeezed, when it failed. Every motion stays inside its 28 px.
 */
export type Mood = 'rest' | 'walk' | 'think' | 'sleep'
export const MARK = { size: 28 }
const BOT = { u: 3.5, cols: 12, rows: 8 }
export const markSvg = (mood: Mood = 'rest', end: { age: number | null; as: 'done' | 'error' | 'stopped' } | null = null) => {
  const S = MARK.size
  const u = BOT.u
  const W = BOT.cols * u
  const r = (c: number, y: number, w: number, h: number, fill: string, cls = '') => `<rect${cls ? ` class="${cls}"` : ''} x="${c * u}" y="${y * u}" width="${w * u}" height="${h * u}" fill="${fill}"/>`
  const walk = mood === 'walk'
  const think = mood === 'think'
  const sleep = mood === 'sleep'
  const delay = mood !== 'rest' || !end ? null : oneShot(end.age, MOTION.endMs)
  const cheer = delay !== null && end?.as === 'done'
  const wince = delay !== null && end?.as === 'error'
  // Asleep, the eyes are shut: a thin line low in the eye's square.
  const eye = (c: number) =>
    sleep
      ? `<rect x="${c * u}" y="${1.65 * u}" width="${u}" height="${0.35 * u}" fill="${HUE.night}"/>`
      : r(c, 1, 1, 1, HUE.night, walk ? 'blink' : wince ? 'wince' : '')
  const eyes = think ? `<g class="look">${eye(3)}${eye(8)}</g>` : eye(3) + eye(8)
  const arms = r(0, 2, 2, 2, HUE.clay) + r(10, 2, 2, 2, HUE.clay)
  const legs = (cols: number[], cls: string) => cols.map(c => r(c, 6, 1, 2, HUE.clay, walk ? cls : '')).join('')
  // A z: three strokes, small, in the free corner over the right arm.
  const zee = sleep ? `<path class="zee" d="M36.5 1.5h3.5l-3.5 3.5h3.5" fill="none" stroke="${INK.label}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>` : ''
  const body =
    (walk ? '<g class="bob">' : sleep ? '<g class="breathe">' : '') +
    r(2, 0, 8, 6, HUE.clay) + // the body
    (cheer ? `<g class="cheer">${arms}</g>` : arms) +
    eyes +
    (walk || sleep ? '</g>' : '') +
    legs([2, 7], 'leg-a') +
    legs([4, 9], 'leg-b') +
    zee
  const half = Math.round(MOTION.stepMs / 2)
  const css = walk
    ? `@keyframes blink{0%,44%,50%,100%{transform:scale(1,1)}47%{transform:scale(1,.15)}}` +
      `.blink{transform-box:fill-box;transform-origin:center;animation:blink ${MOTION.blinkMs}ms linear infinite}` +
      // A step: one pair of legs up half a pixel-unit while the other stands; the body dips as each lands.
      `@keyframes step{0%,49.9%{transform:translateY(0)}50%,100%{transform:translateY(-${u / 2}px)}}` +
      `.leg-a{animation:step ${MOTION.stepMs}ms steps(1,end) infinite}` +
      `.leg-b{animation:step ${MOTION.stepMs}ms steps(1,end) -${half}ms infinite}` +
      `@keyframes bob{0%,49.9%{transform:translateY(0)}50%,100%{transform:translateY(1px)}}` +
      `.bob{animation:bob ${half}ms steps(1,end) infinite}`
    : think
      ? // Eyes to the right, back, to the left, back: whole pixels, a pause at each.
        `@keyframes look{0%,20%{transform:translateX(0)}25%,45%{transform:translateX(${u / 2}px)}50%,70%{transform:translateX(0)}75%,95%{transform:translateX(-${u / 2}px)}100%{transform:translateX(0)}}` +
        `.look{animation:look ${MOTION.thinkMs}ms steps(1,end) infinite}`
      : sleep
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
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${S}" viewBox="0 0 ${W} ${S}" shape-rendering="crispEdges">${body}${css ? motionStyle(css) : ''}${themeStyle(body)}</svg>`, width: W, height: S }
}

/**
 * Sakura petals drifting through the header's open middle while Claude works: one very wide
 * picture, cropped by its box at the right (`slice`), so the petals fill however wide the pane is.
 * A loop with no figure in it; each petal keeps its own pace and place, so the drift never syncs.
 */
export const PETALS = { wide: 2400, height: 28, count: 26 }
export const petalsSvg = () => {
  const { wide, height, count } = PETALS
  // Fixed, not random: the same picture on every redraw, so the loop runs on.
  const petals = Array.from({ length: count }, (_, i) => {
    const x = Math.round((i * 1777) % 1500) + ((i * 37) % 60)
    const y = 5 + ((i * 11) % 15)
    const s = (1.4 + ((i * 7) % 5) * 0.15).toFixed(2)
    const dur = MOTION.petalMs + ((i * 613) % 3400)
    const lag = (i * 977) % dur
    const kind = i % 3
    // Clay and the palette's pink, as sakura: soft, never as strong as a figure.
    const tone = i % 4 === 0 ? 0.8 : 0.6
    const fill = i % 3 === 1 ? HUE.brick : HUE.clay
    return (
      `<g transform="translate(${x} ${y}) scale(${s})">` +
      `<path class="p${kind}" style="animation-duration:${dur}ms;animation-delay:-${lag}ms" d="M0-3.2C1.9-3.2 3.1-1.2 0 3.2C-3.1-1.2-1.9-3.2 0-3.2Z" fill="${fill}" fill-opacity="${tone}" opacity="0"/>` +
      `</g>`
    )
  }).join('')
  // Three drifts: each petal floats right and a little down, turning over, in and out of sight.
  const drift = (n: number, dx: number, dy: number, turn: number) =>
    `@keyframes d${n}{0%{opacity:0;transform:translate(0,0) rotate(0deg)}18%{opacity:1}50%{transform:translate(${dx / 2}px,${dy}px) rotate(${turn / 2}deg)}82%{opacity:1}100%{opacity:0;transform:translate(${dx}px,${dy / 2}px) rotate(${turn}deg)}}` +
    `.p${n}{transform-box:fill-box;transform-origin:center;animation-name:d${n};animation-timing-function:${EASE.inOut};animation-iteration-count:infinite}`
  const body = petals
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${height}" viewBox="0 0 ${wide} ${height}" preserveAspectRatio="xMinYMid slice">${body}${motionStyle(drift(0, 150, 5, 220) + drift(1, 120, -4, -260) + drift(2, 180, 3, 320))}${themeStyle(body)}</svg>`,
    width: wide,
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
  opts: { icon?: IconName; sub?: string; percent?: number | null; color?: string; more?: { percent: number | null; color: string }[]; first?: boolean; bars?: boolean; gap?: number; alert?: number | null } = {},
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
  // A meter just crossed into warning or danger (`alert`, the one-shot's age): a glow behind it pulses three times.
  const alertDelay = meter ? oneShot(opts.alert, MOTION.alertMs) : null
  const glow = alertDelay
    ? `<rect class="alert" x="${C.pad - 4}" y="42.5" width="${C.meterW + 8}" height="10" rx="5" fill="${color}" opacity="0"/>`
    : ''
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
    glow +
    meter +
    more +
    (sub ? `<text x="${C.pad}" y="${opts.bars ? 65 : 54}" font-family="${SANS}" font-size="${C.subFs}" fill="${INK.label}">${esc(sub)}</text>` : '')
  const style = alertDelay
    ? motionStyle(`@keyframes alert{0%,33%,66%,100%{opacity:0}16%,50%,83%{opacity:.38}}.alert{animation:alert ${MOTION.alertMs}ms ${EASE.inOut} ${alertDelay} both}`)
    : ''
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${C.wide}" height="${H + (opts.gap ?? 0)}" viewBox="0 0 ${C.wide} ${H + (opts.gap ?? 0)}" preserveAspectRatio="xMinYMid slice">${body}${style}${themeStyle(body)}</svg>`, width: C.wide, height: H + (opts.gap ?? 0) }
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
  const mid = (w: number, ...tspans: string[]) => `<text x="${w / 2}" y="${h / 2 + 4}" text-anchor="middle" ${FACE} font-size="${fs}" letter-spacing="${SPACING}">${tspans.join('')}</text>`
  type Cell = { alt: string; width: number; draw: (w: number) => string; loop?: boolean }
  // The turn's end, once: the dot pops with a burst when it went well, the state shakes when it
  // failed, the dot fades in when it was stopped.
  const endDelay = motion || !end ? null : oneShot(end.age, MOTION.endMs)
  const pop = endDelay !== null && end?.as === 'done'
  const shake = endDelay !== null && end?.as === 'error'
  const fade = endDelay !== null && end?.as === 'stopped'
  const dotAt = `transform-box:fill-box;transform-origin:center`
  // PROCESS | VERSION : 1.18.3 | SKILL V36 [ FULL ] | SSH
  const cells: Cell[] = [
    {
      alt: word,
      width: pad + 14 + est(W, true) + pad,
      draw: () =>
        (shake ? '<g class="shake">' : '') +
        // The ping: a ring that leaves the dot and fades, at rest unseen (opacity 0).
        (motion || pop ? `<circle cx="${pad + 3.5}" cy="${h / 2}" r="3.5" fill="none" stroke="${color}" stroke-width="1.2" opacity="0" class="${motion ? 'ping' : 'burst'}"/>` : '') +
        `<circle cx="${pad + 3.5}" cy="${h / 2}" r="3.5" fill="${color}"${motion ? ' class="dot"' : pop ? ' class="pop"' : fade ? ' class="fade"' : ''}/>` +
        `<text x="${pad + 14}" y="${h / 2 + 4}" ${FACE} font-size="${fs}" font-weight="600" letter-spacing="${SPACING}" fill="${INK.value}">${esc(W)}</text>` +
        (shake ? '</g>' : ''),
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
export const skillChipSvg = (name: string, loaded?: number | null) => {
  const P = SKILL_CHIP
  const w = Math.ceil(P.pad + 12 + labelWidth(name, P.fs) + P.pad)
  const h = P.height
  const body =
    `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${(h - 1) / 2}" fill="${HUE.card}" stroke="${INK.line}"/>` +
    `<circle cx="${P.pad + 2.5}" cy="${h / 2}" r="2.5" fill="${HUE.clay}"/>` +
    `<text x="${P.pad + 12}" y="${h / 2 + 4}" font-family="${SANS}" font-size="${P.fs}" fill="${INK.label}">${esc(name)}</text>`
  // A skill just loaded (`loaded`, the one-shot's age): the chip springs in from its middle.
  const pop = oneShot(loaded, MOTION.chipMs)
  const style = pop
    ? motionStyle(`@keyframes chip{from{opacity:0;transform:scale(.6)}}.chip{transform-box:fill-box;transform-origin:center;animation:chip ${MOTION.chipMs}ms ${EASE.spring} ${pop} both}`)
    : ''
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${pop ? `<g class="chip">${body}</g>` : body}${style}${themeStyle(body)}</svg>`, width: w, height: h }
}

/** The height every control on the band shares, and its type. */
export const CTRL = { height: 26, fs: 12.5 }

/**
 * One segment of the level switch, a picture of its own so the segments lie edge to edge as one
 * rounded track: the track's ends are on the first and last, and the level in use is a lit pill
 * inset in its segment (clay, or `litColor`), dark ink on it. `pos` says which end it is.
 */
export const segmentSvg = (label: string, opts: { lit?: boolean; litColor?: string; pos: 'first' | 'mid' | 'last' | 'only'; picked?: number | null }) => {
  const h = CTRL.height
  const w = Math.max(46, Math.ceil(labelWidth(label, CTRL.fs, true) + 24))
  const track = trackRect(w, opts.pos)
  // Just picked (`picked`, the one-shot's age): the pill springs in from its middle.
  const pick = opts.lit ? oneShot(opts.picked, MOTION.pickMs) : null
  const pill = opts.lit ? `<rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="${(h - 6) / 2}" fill="${opts.litColor ?? HUE.clay}"${pick ? ' class="pick"' : ''}/>` : ''
  const text = `<text x="${w / 2}" y="${h / 2 + 4.6}" text-anchor="middle" font-family="${SANS}" font-size="${CTRL.fs}" font-weight="${opts.lit ? 600 : 500}" fill="${opts.lit ? HUE.night : INK.label}">${esc(label)}</text>`
  const body = track + pill + text
  const style = pick
    ? motionStyle(`@keyframes pick{from{opacity:0;transform:scale(.55,.7)}}.pick{transform-box:fill-box;transform-origin:center;animation:pick ${MOTION.pickMs}ms ${EASE.spring} ${pick} both}`)
    : ''
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${style}${themeStyle(body)}</svg>`, width: w, height: h }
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
