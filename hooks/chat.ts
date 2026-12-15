// Pure display helpers for the band: no engine calls here, so tests run them as is.

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
/** At most n characters, the last an ellipsis when cut. Counts whole characters, so an emoji or
 *  a Thai vowel mark is never split from its base. */
export const clip = (s: string, n: number) => {
  if (n <= 0) return ''
  const chars = Array.from(graphemes.segment(s), g => g.segment)
  return chars.length > n ? `${chars.slice(0, n - 1).join('')}…` : s
}
/** The last part of a path, for POSIX and Windows paths alike (C:\\work\\app → app). */
export const base = (p: string) => p.split(/[\\/]/).filter(Boolean).pop() ?? p
/** Whole seconds as s / m / h / d: 7s, 1m 4s, 2h 5m, 3d 4h. */
export const fmtElapsed = (totalSecs: number) => {
  const s = Number.isFinite(totalSecs) ? Math.max(0, Math.floor(totalSecs)) : 0
  if (s < 60) return `${s}s`
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`
  if (s < 86400) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`
  return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`
}

/**
 * The band's hues, drawn from Claude's own palette: `clay` is the one accent (the mark, the mode
 * in use, every gauge at rest), set on warm paper in light and warm charcoal in dark. The rest is
 * used only where a value means it: `sky` the calm second colour (a model's own week, a low
 * effort), `moss` ok or done, `sand` careful, `brick` stop or error, `plum` a background
 * command, apart from every model. `card` is the ground a tile sits on, `night` the ink knocked
 * out of a lit clay plate.
 */
export const HUE = {
  clay: '#d97757',
  sky: '#6a9bcc',
  moss: '#8fb070',
  sand: '#e5b567',
  brick: '#ee727a',
  plum: '#b79ae0',
  card: '#30302e',
  night: '#141413',
}

/** The band's text and line colours: ink for values, label and detail for words (each at least 4.5:1 on a tile), line for edges, track for the empty part of a meter. */
export const INK = { value: '#faf9f5', label: '#b0aea5', detail: '#a3a199', line: '#43423f', track: '#464542' }

/**
 * The band follows the app's theme from inside each picture: pictures are drawn in their dark
 * colours, and where the app is light (`prefers-color-scheme: light`) each of those colours is
 * swapped for its light one by an attribute selector, so no builder needs a second palette.
 * Light is white tiles on cream paper with warm ink and a darker clay.
 */
export const LIGHT: Record<string, string> = {
  [INK.value]: '#141413',
  [INK.label]: '#5e5d59',
  [INK.detail]: '#76746d',
  [INK.line]: '#e8e6dc',
  [INK.track]: '#eeece3', // every track: meters, agent marks
  // A tile's ground; its edge, caption and words are INK's.
  [HUE.card]: '#ffffff',
  // The hues darken enough to read on white; night is the ink of a lit plate (cream on dark clay).
  [HUE.night]: '#faf9f5',
  [HUE.clay]: '#b5532f',
  [HUE.sky]: '#3f6f9e',
  [HUE.moss]: '#5b7a3c',
  [HUE.sand]: '#996a0c',
  [HUE.brick]: '#c0383f',
  [HUE.plum]: '#7a52b5',
}

/** The light swap as a picture's own `<style>`: only the colours the picture draws with. */
export const themeStyle = (body?: string) => {
  const uses = (c: string) => body === undefined || body.includes(`"${c}"`)
  const rules = Object.entries(LIGHT)
    .filter(([dark]) => uses(dark))
    .map(([dark, light]) => {
      const sel = (a: string) => (body === undefined || body.includes(`${a}="${dark}"`) ? `[${a}="${dark}"]{${a}:${light}}` : '')
      return sel('fill') + sel('stroke') + sel('stop-color')
    })
    .join('')
  return rules ? `<style>@media (prefers-color-scheme: light){${rules}}</style>` : ''
}

/** A picture that follows the app's theme (`themeStyle`), however it was drawn. */
export const themed = (svg: string) => svg.replace(/<\/svg>$/, `${themeStyle(svg)}</svg>`)

/**
 * The band's motion, on two rules so a redraw never blinks or starts a motion over (the reason
 * v1.8.0 took motion out):
 * - Motion inside a picture (the bar's lights, the working dots, an agent chip's ring) is CSS
 *   in the picture's own `<style>` (`motionStyle`), with no time in it: while the state holds,
 *   every redraw draws the same picture and the surface keeps the one it has, so a loop runs on
 *   and a one-shot plays once. The still look (the elements' own attributes) is where every
 *   motion rests, so a surface that plays none, or a person who asks for reduced motion, sees
 *   the right picture. It runs only in the surface's frame (`isInteractive`), drawn while
 *   Claude works.
 * - A figure that changes plays its change once, in CSS inside its picture too: a written
 *   figure rolls like a slot reel (`reelText`), a ring or meter glides to its new value. The
 *   picture holds where the change came from (`glideHolder`) for as long as it plays, so a redraw then sends the same picture; after
 *   that the plain picture, which looks the same as where the motion rests. The surface runs
 *   it at its own frame rate, with no redraw while it moves.
 */
export const MOTION = {
  barMs: 2200, // one light's step to where the next one was
  barPeriod: 280, // px between two lights
  barGlow: 150, // px wide each light
  glowInk: '#ffffff',
  dotsMs: 1200, // the working dots' wave
  haloMs: 2400, // the status dot's breath
  chipInMs: 260, // the working chip coming in as a turn starts
  markMs: 9000, // the Claude mark's burst, once round while Claude works
  blinkMs: 5400, // the bot's blink, once per turn while Claude works
  spinMs: 1100, // a running agent card's ring, once round
  agentBarMs: 1600, // a running agent card's lit stretch, one way along its bar
  checkMs: 420, // a finished agent card's check, drawn in
  agentFillMs: 600, // a finished agent card's bar filling from its stretch to the end, once
  glideMs: 640, // a ring, meter or needle moving to its new value
  rollMs: 450, // a figure's slot roll, old value out and new one in
}

/** The curves motion runs on: out settles softly, spring overshoots a touch, inOut breathes. */
export const EASE = {
  out: 'cubic-bezier(0.22, 1, 0.36, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  inOut: 'cubic-bezier(0.45, 0, 0.55, 1)',
}

/**
 * A picture's motion as its own `<style>`: the keyframes and the classes that run them, all
 * stopped where the person asks for reduced motion, which leaves the still look.
 */
export const motionStyle = (css: string) =>
  `<style>${css}@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>`

/**
 * A motion under way: where it comes `from`, and its `age`, the ms since the change began.
 * A picture plays its motion from its age (a negative `animation-delay`), so a surface that
 * draws the picture again mid-motion picks it up where it is instead of starting it over.
 */
export type Since<T> = { from: T; age: number }

/** A motion's start as a builder takes it: a `Since`, or a bare value for a motion just begun. */
export const since = <T>(f: Since<T> | T | null | undefined): Since<T> | null =>
  f === null || f === undefined ? null : typeof f === 'object' ? (f as Since<T>) : { from: f as T, age: 0 }

/**
 * A figure as SVG text that rolls in from `from` by itself, as a slot reel turned by CSS in the
 * picture: the shared front stays put; the rest is a strip, old over new a line apart, behind a
 * window the figure's height, that turns up a line, 6% past it, and snaps back onto the new
 * value. At rest (no motion run, or reduced motion) the strip stands on the new value.
 */
export const reelText = (x: number, y: number, fs: number, attrs: string, value: string, start?: Since<string> | string | null) => {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const from = since(start)?.from
  // Played from its age, so a picture drawn again mid-roll goes on from where the roll is.
  const delay = `-${Math.round(since(start)?.age ?? 0)}ms`
  if (!from || from === value) return `<text x="${x}" y="${y}" ${attrs}>${esc(value)}</text>`
  let n = 0
  while (n < from.length && n < value.length && from[n] === value[n]) n++
  const keep = value.slice(0, n)
  const line = +(fs * 1.2).toFixed(1)
  const held = keep ? `<tspan fill-opacity="0">${esc(keep)}</tspan>` : ''
  return (
    `<clipPath id="reel-cut"><rect x="0" y="${(y - fs * 0.9).toFixed(1)}" width="100000" height="${(fs * 1.05).toFixed(1)}"/></clipPath>` +
    (keep ? `<text x="${x}" y="${y}" ${attrs}>${esc(keep)}</text>` : '') +
    `<g clip-path="url(#reel-cut)"><g class="reel" transform="translate(0 ${-line})">` +
    `<text x="${x}" y="${y}" ${attrs} class="reel-out">${held}${esc(from.slice(n))}</text>` +
    `<text x="${x}" y="${(y + line).toFixed(1)}" ${attrs}>${held}${esc(value.slice(n))}</text>` +
    `</g></g>` +
    motionStyle(
      `@keyframes reel{from{transform:translateY(0);animation-timing-function:${EASE.inOut}}` +
        `75%{transform:translateY(${(-line * 1.06).toFixed(1)}px);animation-timing-function:${EASE.out}}` +
        `to{transform:translateY(${-line}px)}}.reel{animation:reel ${MOTION.rollMs}ms ${delay} both}` +
        // The old value dims as it leaves, so the eye follows the one coming in.
        `@keyframes reel-out{to{opacity:.35}}.reel-out{animation:reel-out ${Math.round(MOTION.rollMs * 0.75)}ms ${EASE.inOut} ${delay} both}`,
    )
  )
}

/** ≈-free money for a stat card: always two decimals, $15.62. */
export const fmtCost = (usd: number) => (Number.isFinite(usd) ? `$${usd.toFixed(2)}` : '—')

/** 0:18, 12:05, 1:02:03 (hours only when needed). */
export const fmtClock = (ms: number) => {
  if (typeof ms !== 'number' || Number.isNaN(ms) || ms === Infinity) return '—'
  const s = Math.max(0, Math.round(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

/** Token counts with k / M / B / T: 950, 1.5k, 196k, 1.25M, 3.4B. */
export const fmtTokens = (n: number) => {
  if (typeof n !== 'number' || Number.isNaN(n) || n === Infinity) return '—'
  const units = ['', 'k', 'M', 'B', 'T']
  const shape = (v: number) => {
    const s = v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0)
    return s.includes('.') ? s.replace(/\.?0+$/, '') : s
  }
  let v = Math.max(0, n)
  let u = 0
  while (v >= 1000 && u < units.length - 1) {
    v /= 1000
    u++
  }
  if (u === 0) return String(Math.round(v))
  let s = shape(v)
  if (parseFloat(s) >= 1000 && u < units.length - 1) {
    v /= 1000
    u++
    s = shape(v)
  }
  return s + units[u]
}

/**
 * Output speed of one model response, in tokens per second. A reply too short to time
 * (a bare tool call) or with no usable clock gives null, so it never drags the figure down.
 */
export const tokensPerSec = (outputTokens: number, ms: number, minTokens = 20) =>
  outputTokens >= minTokens && ms > 0 ? outputTokens / (ms / 1000) : null

/**
 * Speed right now, from the pieces of a response as they stream: `samples` are
 * [time in ms, characters so far], oldest first. The rate over the last `windowMs`, turned
 * into tokens at `charsPerToken`; null until the window spans `minMs`, so the first burst of
 * a response does not read as a spike.
 */
export const liveSpeed = (samples: ReadonlyArray<readonly [number, number]>, now: number, opts: { windowMs?: number; minMs?: number; charsPerToken?: number } = {}) => {
  const { windowMs = 1500, minMs = 400, charsPerToken = 4 } = opts
  const last = samples[samples.length - 1]
  if (!last) return null
  const first = samples.find(([at]) => now - at <= windowMs) ?? last
  const ms = now - first[0]
  if (ms < minMs) return null
  return (last[1] - first[1]) / charsPerToken / (ms / 1000)
}

/**
 * `liveSpeed`, only for a steady stream: null when one piece carries more than half of what the
 * window gained, or with under three pieces in it. A burst (text held back, then sent at once) reads as a rate no model reaches.
 */
export const steadySpeed = (samples: ReadonlyArray<readonly [number, number]>, now: number, opts: { windowMs?: number; minMs?: number; charsPerToken?: number } = {}) => {
  const windowMs = opts.windowMs ?? 1500
  const i = samples.findIndex(([at]) => now - at <= windowMs)
  const span = i < 0 ? [] : samples.slice(i)
  // Two pieces are one step, which is always over half: too few to tell a burst from a stream.
  if (span.length < 3) return null
  const gained = span[span.length - 1]![1] - span[0]![1]
  for (let k = 1; k < span.length; k++) if (span[k]![1] - span[k - 1]![1] > gained / 2) return null
  return liveSpeed(samples, now, opts)
}

/** Speed for a tile: 42, 8.5 (one decimal under 10). */
export const fmtSpeed = (tps: number) => (!Number.isFinite(tps) ? '—' : tps < 10 ? String(Math.round(tps * 10) / 10) : String(Math.round(tps)))

// Advance widths of printable ASCII in thousandths of an em (Helvetica/Arial metrics, from space to ~):
// the system sans faces the band lands on run within a few percent of these.
const ADV = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015,
  667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333,
  556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
]

/**
 * Width of a label in px at a given font size, from per-character advances (a few percent over,
 * to spare a clip): symbols run wide, other scripts about half an em. A bold text is a little wider.
 */
export const labelWidth = (text: string, fs: number, bold = false) =>
  Math.round(
    [...text].reduce((w, ch) => {
      const c = ch.charCodeAt(0)
      if (c >= 32 && c <= 126) return w + fs * (ADV[c - 32]! / 1000)
      if (ch === '·' || ch === '•') return w + fs * 0.35
      if (ch === '−') return w + fs * 0.66
      if (c > 0x2000) return w + fs * 1.0
      return w + fs * 0.56
    }, 0) * (bold ? 1.1 : 1.05),
  )

/**
 * "resets in 3h 20m" from a rate-limit window's reset time (ISO) and now, or null when the
 * time is missing or unreadable. Whole units only: 45m, 2h, 3h 20m, 2d 4h.
 */
export const fmtReset = (iso: string | undefined, now: number): string | null => {
  if (!iso) return null
  const at = Date.parse(iso)
  if (Number.isNaN(at)) return null
  const ms = at - now
  if (!Number.isFinite(ms)) return null
  if (ms <= 0) return 'resetting now'
  const mins = Math.floor(ms / 60_000)
  if (mins < 1) return 'resets in <1m'
  if (mins < 60) return `resets in ${mins}m`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `resets in ${hours}h${mins % 60 ? ` ${mins % 60}m` : ''}`
  const days = Math.floor(hours / 24)
  return `resets in ${days}d${hours % 24 ? ` ${hours % 24}h` : ''}`
}
