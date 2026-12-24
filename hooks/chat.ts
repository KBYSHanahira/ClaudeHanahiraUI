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
  [INK.detail]: '#706e67',
  [INK.line]: '#dedbcf',
  [INK.track]: '#e2dfd3', // every track: meters, agent marks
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
  // The projects' colours on the settings page (SERIES in ledger.ts), in its order.
  '#338ced': '#257de0',
  '#e76624': '#f47230',
  '#00a888': '#00b894',
  '#d28e05': '#f2a600',
  '#e24d8b': '#ee7fac',
  '#0aac23': '#008a17',
  '#9887ef': '#6a4ce2',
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
 * The band's motion. Its direction: calm, and only to say something happened (Claude works, a
 * turn ends, a level is picked, an agent arrives or finishes); a figure never moves, it changes at
 * once. Every motion is CSS in the picture's own `<style>` (`motionStyle`), so the surface plays it
 * at its frame rate with no redraw, and the still markup is where each motion rests: a surface that
 * plays none, or a person who asks for reduced motion, sees the right picture.
 * - A loop (the octopus at work, the state dot breathing, an agent's ring) runs only in an
 *   `isInteractive` picture whose source holds while it plays: a picture that changes, a figure
 *   beside the loop or a time in it, starts the loop over.
 * - A one-shot plays from its age (`oneShot`, a negative `animation-delay`), so a picture drawn
 *   again mid-motion goes on from where it is, and it is left out once it has played, so later
 *   redraws send the still picture. It is a plain picture: a surface draws it again on every redraw.
 */
export const MOTION = {
  haloMs: 2400, // the state dot's breath and its ping, once
  blinkMs: 5400, // the octopus's blink, once per round while Claude works
  conductMs: 1600, // the octopus while Claude works: one ripple of its arms
  spinMs: 1100, // a running agent card's ring, once round
  checkMs: 420, // a finished agent card's check, drawn in once
  endMs: 760, // the turn's end: the state dot's pop (or shake), the octopus's hop
  pickMs: 380, // a level picked: its pill springs in
  enterMs: 420, // an agent card coming in
  codeMs: 2400, // a crew member's round, in the header and on an agent's card: its arms, its bob, what it holdss
  sweepMs: 2600, // half a round of the light along the band's seam while Claude works: it passes for 70% of the round, then rests
  endSweepMs: 1200, // the turn's end: one pass of its colour along the seam
  sleepMs: 3600, // the octopus's breath, and a z rising, while it sleeps
  alertMs: 1800, // a meter crossing into warning or danger: three soft pulses
  chipMs: 420, // a skill chip coming in as its skill loads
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
 * A one-shot's start as CSS, from its `age` (ms since what it shows happened): `-<age>ms` while
 * it plays, so a picture drawn again mid-motion goes on from where it is; null before it began,
 * once it has played, or with no age, so the picture is the still one.
 */
export const oneShot = (age: number | null | undefined, ms: number): string | null =>
  typeof age === 'number' && Number.isFinite(age) && age >= 0 && age < ms ? `-${Math.round(age)}ms` : null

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

/** No model writes this fast, in tokens a second: over it, text held back somewhere came all at once. */
export const TOP_SPEED = 1000

/**
 * The peak once a response has ended: the live one if the response's own average (`tps`) bears it
 * out, else what it was `before`. A long tool input can be held back and then sent in many pieces
 * over a second, which looks like steady writing while it lasts.
 */
export const settledPeak = (live: number, before: number, tps: number | null) => {
  const was = before <= TOP_SPEED ? before : 0
  return Math.max(was, tps ?? 0, tps !== null && live <= Math.min(TOP_SPEED, tps * 3) ? live : 0)
}

/**
 * Output speed of one model response, in tokens per second. A reply too short to time
 * (a bare tool call) or with no usable clock gives null, so it never drags the figure down.
 */
export const tokensPerSec = (outputTokens: number, ms: number, minTokens = 20) =>
  outputTokens >= minTokens && ms > 0 && outputTokens / ms <= TOP_SPEED / 1000 ? outputTokens / (ms / 1000) : null

/**
 * Speed right now, from the pieces of a response as they stream: `samples` are
 * [time in ms, characters so far], oldest first. The rate over the last `windowMs`, turned
 * into tokens at `charsPerToken`; null until the window spans `minMs`, so the first burst of
 * a response does not read as a spike, and over `TOP_SPEED`.
 */
export const liveSpeed = (samples: ReadonlyArray<readonly [number, number]>, now: number, opts: { windowMs?: number; minMs?: number; charsPerToken?: number } = {}) => {
  const { windowMs = 1500, minMs = 400, charsPerToken = 4 } = opts
  const last = samples[samples.length - 1]
  if (!last) return null
  const first = samples.find(([at]) => now - at <= windowMs) ?? last
  const ms = now - first[0]
  if (ms < minMs) return null
  const tps = (last[1] - first[1]) / charsPerToken / (ms / 1000)
  return tps <= TOP_SPEED ? tps : null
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

// What takes no room of its own: marks drawn over a letter (Thai vowels and tones), joiners, variation
// selectors, a skin tone on an emoji.
const NO_WIDTH = /[\p{Mn}\p{Me}\u200B-\u200F\u2060\uFE00-\uFE0F\u{1F3FB}-\u{1F3FF}]/u
const FLAG = /[\u{1F1E6}-\u{1F1FF}]/u
const CAPITAL = /\p{Lu}/u
// Cyrillic and Greek letters as wide as an M or an m.
const BROAD = /[ЖМФШЩЫЮЉЊΜΦΨΩжмфшщыюљњω]/

/**
 * Width of a label in px at a given font size, from per-character advances (a few percent over,
 * to spare a clip): symbols run wide, other scripts about half an em. A bold text is a little wider.
 */
export const labelWidth = (text: string, fs: number, bold = false) => {
  let joined = false
  const em = [...text].reduce((w, ch) => {
    // An emoji joined to the one before it is drawn inside that one.
    if (NO_WIDTH.test(ch)) {
      joined = ch === '\u200D'
      return w
    }
    // An accented Latin letter is as wide as the letter.
    const at = ch.codePointAt(0)!
    if (joined) {
      joined = false
      if (at > 0x2000) return w // an emoji; an Indic letter after a joiner keeps its width
    }
    const c = (at >= 0xc0 && at < 0x250) || (at >= 0x1e00 && at < 0x1f00) ? ch.normalize('NFD').charCodeAt(0) : at
    if (c >= 32 && c <= 126) return w + ADV[c - 32]! / 1000
    if (ch === '·' || ch === '•') return w + 0.35
    if (ch === '−') return w + 0.66
    if (FLAG.test(ch)) return w + 0.6 // two of them make one flag
    if (c > 0x2000) return w + 1
    if (BROAD.test(ch)) return w + (CAPITAL.test(ch) ? 0.95 : 0.82)
    return w + (CAPITAL.test(ch) ? 0.74 : 0.56)
  }, 0)
  return Math.round(em * fs * (bold ? 1.1 : 1.05))
}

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
