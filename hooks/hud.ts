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
 * - `cast`, while Claude works: the wizard. A pointed hat on, a wand raised in the right hand, its
 *   orb pulsing and sparks flying off it to the right, the arm thrusting in time, and a blink;
 * - `think`, while a tool runs long: hat on, it stands and looks about, eyes to one side, then the other;
 * - `sleep`, idle a while: eyes shut, a slow breath, and a small z rising from beside its head;
 * - `rest`: still.
 * As a turn ends (`end`, the one-shot's age and how it ended) it cheers, arms up twice, when it went
 * well, and winces, eyes squeezed, when it failed. Every motion stays inside its 28 px.
 */
export type Mood = 'rest' | 'cast' | 'think' | 'sleep'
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
  // The wizard's hat, in half pixels so it can come to a point in three rows: a plum cone leaning
  // right, widening a half pixel each row, a sand band round its foot and a brim wider than the body.
  const h = u / 2
  const half = (c0: number, c1: number, row: number, fill: string) => `<rect x="${c0 * h}" y="${row * h}" width="${(c1 - c0) * h}" height="${h}" fill="${fill}"/>`
  const hat =
    half(15, 17, 0, HUE.plum) + half(13, 17, 1, HUE.plum) + half(11, 18, 2, HUE.plum) + half(9, 19, 3, HUE.sand) + half(2, 22, 4, HUE.plum) + half(3, 21, 5, HUE.plum)
  // Under the hat the body is three rows: the eyes in the middle one, the legs below.
  const wizard = (eyes: string, rightArm: string) =>
    hat + r(2, 3, 8, 3, HUE.clay) + r(0, 4, 2, 2, HUE.clay) + rightArm + eyes + [2, 4, 7, 9].map(c => r(c, 6, 1, 2, HUE.clay)).join('')

  if (mood === 'cast') {
    // The right arm raised with the wand, its orb at the top right corner.
    const ox = 11.5 * u
    const oy = 0.6 * u
    const sparks = [0, 1, 2]
      .map(i => `<rect class="spark s${i}" x="${ox - 1}" y="${oy - 1}" width="2" height="2" fill="${HUE.sand}" opacity="0"/>`)
      .join('')
    const arm =
      `<g class="thrust">${r(10, 3, 2, 1, HUE.clay)}${r(11, 1, 1, 2, HUE.sand)}` +
      `<circle class="halo" cx="${ox}" cy="${oy}" r="4.5" fill="${CREAM}" fill-opacity=".28"/>` +
      `<circle class="orb" cx="${ox}" cy="${oy}" r="2" fill="${CREAM}"/></g>`
    const body = wizard(r(3, 4, 1, 1, HUE.night, 'blink') + r(8, 4, 1, 1, HUE.night, 'blink'), arm) + sparks
    const beat = MOTION.castMs
    const css =
      blinkCss +
      `@keyframes thrust{0%,60%,100%{transform:translateY(0)}20%{transform:translateY(-1px)}}.thrust{animation:thrust ${beat}ms ${EASE.out} infinite}` +
      `@keyframes halo{0%,100%{transform:scale(.7);opacity:.5}30%{transform:scale(1.25);opacity:1}}.halo{transform-box:fill-box;transform-origin:center;animation:halo ${beat}ms ${EASE.out} infinite}` +
      `@keyframes orb{0%,100%{transform:scale(.85)}30%{transform:scale(1.2)}}.orb{transform-box:fill-box;transform-origin:center;animation:orb ${beat}ms ${EASE.out} infinite}` +
      // Sparks fly off the orb, right and a little up or down, fading out.
      ([[6, -3], [7, 2], [5, 5]] as const)
        .map(([dx, dy], i) =>
          `@keyframes s${i}{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(${dx}px,${dy}px)}}` +
          `.s${i}{animation:s${i} ${beat}ms ${EASE.out} ${-Math.round((beat / 3) * i)}ms infinite}`,
        )
        .join('')
    return wrap(body, css)
  }

  const think = mood === 'think'
  const sleep = mood === 'sleep'
  const delay = mood !== 'rest' || !end ? null : oneShot(end.age, MOTION.endMs)
  const cheer = delay !== null && end?.as === 'done'
  const wince = delay !== null && end?.as === 'error'
  if (think) {
    // Still in the hat while a tool runs: the wand down, the eyes looking about.
    const look = `<g class="look">${r(3, 4, 1, 1, HUE.night)}${r(8, 4, 1, 1, HUE.night)}</g>`
    const css =
      `@keyframes look{0%,20%{transform:translateX(0)}25%,45%{transform:translateX(${u / 2}px)}50%,70%{transform:translateX(0)}75%,95%{transform:translateX(-${u / 2}px)}100%{transform:translateX(0)}}` +
      `.look{animation:look ${MOTION.thinkMs}ms steps(1,end) infinite}`
    return wrap(wizard(look, r(10, 4, 2, 2, HUE.clay)), css)
  }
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
 * Context beams through the header's open middle while Claude works: streams of Japanese characters
 * fired to the right in three lanes, each a bright head with a fading trail and a thin light under
 * it, like the conversation's context being sent on. One very wide picture, cropped at the right
 * (`slice`), so the beams cross however wide the pane is. A loop with no figure in it: the
 * characters are fixed, the same on every redraw, so it never restarts; each beam rests left of
 * the picture (out of sight) and is seen only while it flies. Every place in a beam holds two
 * characters that take turns, in three groups that flip at their own pace, so the words keep
 * changing as they fly.
 */
export const BEAMS = { wide: 2400, height: 28, lanes: [10, 17, 24], perLane: 12, fs: 7, step: 7.6 }
const BEAM_HEAD = '#f4a37f'
const KANA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン文字雨光流送記憶会話'
export const beamsSvg = () => {
  const { wide, height, lanes, perLane, fs, step } = BEAMS
  const font = `font-family="'Yu Gothic','Meiryo','Hiragino Sans','Noto Sans CJK JP','Noto Sans JP',monospace" font-size="${fs}" font-weight="600"`
  let css = ''
  const beams = lanes
    .map((y, l) =>
      Array.from({ length: perLane }, (_, b) => {
        const n = 9 + ((l * 5 + b * 7) % 8) // characters in the beam
        const len = n * step
        const dur = MOTION.beamMs + l * 430 + ((b * 290) % 700)
        // Even spacing along the lane, offset per lane, so a beam is always somewhere in sight.
        const lag = Math.round(((b / perLane) + l * 0.17) * dur) % dur
        // Each place: one character, and the one that takes its turn; split into three flip groups.
        const groups = [0, 1, 2].map(() => ({ a: '', b: '' }))
        for (let i = 0; i < n; i++) {
          const pick = (k: number) => KANA.charAt((Math.imul(l * 97 + b * 31 + i * 7 + k * 13 + 1, 2654435761) >>> 0) % KANA.length)
          const head = i === n - 1
          // The trail fades toward its tail; the head is the brightest, in a light clay that reads on both themes.
          const op = head ? 1 : (0.12 + (0.68 * (i + 1)) / n).toFixed(2)
          const glyph = (ch: string) => `<text x="${(i * step).toFixed(1)}" y="${y}" fill="${head ? BEAM_HEAD : HUE.clay}" fill-opacity="${op}">${ch}</text>`
          const g = groups[(i * 7 + b) % 3]!
          g.a += glyph(pick(0))
          g.b += glyph(pick(1))
        }
        const chars = groups
          .map((g, k) => (g.a ? `<g class="fa f${k}">${g.a}</g><g class="fb f${k}" opacity="0">${g.b}</g>` : ''))
          .join('')
        // A soft streak behind the characters, brightening to a glow at the head.
        const light =
          `<rect x="0" y="${y - fs + 1}" width="${len + 2}" height="${fs}" rx="${fs / 2}" fill="url(#beam)"/>` +
          `<circle cx="${len - step / 2}" cy="${y - fs / 2 + 1}" r="${fs * 0.75}" fill="url(#glow)"/>`
        const id = `b${l}${b}`
        css += `.${id}{animation:fire ${dur}ms linear -${lag}ms infinite}`
        // The place at rest is an attribute on the outer group; the flight is CSS on the inner one.
        return `<g transform="translate(${-len - 10} 0)"><g class="${id}" ${font}>${light}${chars}</g></g>`
      }).join(''),
    )
    .join('')
  // The portal the beams come out of: a magic circle at the left, two rune rings turning opposite
  // ways round a pulsing core. It is drawn over the beams, and the beams are cut off left of its
  // centre, so each one comes out of the middle of the portal; the lanes lie within its ring.
  const cx = 14
  const cy = height / 2
  const circle =
    `<circle class="core" cx="${cx}" cy="${cy}" r="6" fill="url(#glow)"/>` +
    `<circle class="rune" cx="${cx}" cy="${cy}" r="11.5" fill="none" stroke="${HUE.clay}" stroke-opacity=".8" stroke-width="1.2" stroke-dasharray="1.5 3 6 3"/>` +
    `<circle class="rune2" cx="${cx}" cy="${cy}" r="7.5" fill="none" stroke="${BEAM_HEAD}" stroke-opacity=".7" stroke-width="1" stroke-dasharray="4 2.5"/>` +
    `<path class="rune" d="M${cx} ${cy - 11.5}L${cx + 10} ${cy + 5.75}L${cx - 10} ${cy + 5.75}Z" fill="none" stroke="${HUE.clay}" stroke-opacity=".45" stroke-width=".8"/>`
  const body =
    `<defs><linearGradient id="beam" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${HUE.clay}" stop-opacity="0"/><stop offset="1" stop-color="${HUE.clay}" stop-opacity=".22"/></linearGradient>` +
    `<radialGradient id="glow"><stop offset="0" stop-color="${BEAM_HEAD}" stop-opacity=".55"/><stop offset="1" stop-color="${HUE.clay}" stop-opacity="0"/></radialGradient></defs>` +
    `<clipPath id="out"><rect x="${cx}" y="0" width="${wide - cx}" height="${height}"/></clipPath>` +
    `<g clip-path="url(#out)">${beams}</g>` +
    circle
  // A beam flies from out of sight at the left to past the right edge, at an even speed.
  // The flips: one of each pair shows at a time, swapped in whole steps, each group at its own pace.
  const flips =
    `@keyframes fa{0%,49.9%{opacity:1}50%,100%{opacity:0}}@keyframes fb{0%,49.9%{opacity:0}50%,100%{opacity:1}}` +
    MOTION.flipMs.map((ms, k) => `.fa.f${k}{animation:fa ${ms}ms steps(1,end) infinite}.fb.f${k}{animation:fb ${ms}ms steps(1,end) infinite}`).join('')
  const spin =
    `@keyframes spin{to{transform:rotate(360deg)}}@keyframes spin2{to{transform:rotate(-360deg)}}` +
    `.rune{transform-origin:${cx}px ${cy}px;animation:spin ${MOTION.runeMs}ms linear infinite}` +
    `.rune2{transform-origin:${cx}px ${cy}px;animation:spin2 ${Math.round(MOTION.runeMs * 0.6)}ms linear infinite}` +
    `@keyframes core{0%,100%{transform:scale(.8);opacity:.7}40%{transform:scale(1.35);opacity:1}}.core{transform-origin:${cx}px ${cy}px;animation:core ${MOTION.castMs}ms ${EASE.out} infinite}`
  const motion = spin + `@keyframes fire{from{transform:translateX(0)}to{transform:translateX(${wide + 300}px)}}` + css + flips
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${wide}" height="${height}" viewBox="0 0 ${wide} ${height}" preserveAspectRatio="xMinYMid slice">${body}${motionStyle(motion)}${themeStyle(body)}</svg>`,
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
