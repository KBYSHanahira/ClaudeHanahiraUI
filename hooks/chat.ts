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
 * The band's hues, all from its mascot, a white cat-eared rabbit: `petal` the pink inside its ears
 * and on its cheeks (and the name, Hanahira: a petal) is the one accent, for work and the mode;
 * `fur` the periwinkle shade under its coat is the calm colour of every gauge; mint, butter and
 * rose say ok, careful and stop, and only when a value means it. `card` is the near-black ground
 * every card sits on, `snow` and `night` the mascot's coat and eyes.
 */
export const HUE = {
  petal: '#f5a3c7',
  fur: '#a9b6ec',
  mint: '#8fdcb9',
  butter: '#f3cf7a',
  rose: '#f2879a',
  peach: '#f6b896',
  lilac: '#c3b5f7',
  card: '#121110',
  snow: '#f4f1fb',
  night: '#0c0c0d',
  // The HUD band's two signal colours: `sky` the one accent of every gauge and the working
  // state, `hazard` the warning stripes of the loading bar.
  sky: '#29b6f6',
  hazard: '#f4d21f',
  // The speed cell's top charge: a hot red, apart from the softer `rose` of an error.
  red: '#ff4d5a',
  // The loading bar's stripes and frame.
  gold: '#e6b422',
  // FOUNDRY, the band's industrial look (orange on warm black): `signal` the one accent of every
  // gauge, the working state and the session plate; `amber` the hazard stripes, the branch and a
  // meter's lit head; `ember` hot (the top speed charge, a limit near its end); `bone` a done turn,
  // a warm off-white; `steel` the cool second meter (a model's own week) beside the orange.
  signal: '#ff7a1a',
  amber: '#ffb020',
  ember: '#ff3b2f',
  bone: '#ece6da',
  steel: '#8f99a3',
}

/** The mascot's outline: dark enough to edge its white coat, swapped lighter on a white card (LIGHT). */
export const MASCOT_LINE = '#4a4a52'

/** The band's text and line colours: ink for values, label and detail for words (each at least 4.5:1 on the band), quiet for lines and muted icons. */
export const INK = { value: '#f2eee8', label: '#aaa49b', detail: '#8c867d', line: '#2c2925', track: '#2e2a26' }

/**
 * The band follows the app's theme from inside each picture: pictures are drawn in their dark
 * colours, and where the app is light (`prefers-color-scheme: light`) each of those colours is
 * swapped for its light one by an attribute selector, so no builder needs a second palette.
 * Light is the glass of a smart-home panel: ink #2b2f36 on white cards, cool grey tracks.
 */
export const LIGHT: Record<string, string> = {
  [INK.value]: '#24211d',
  [INK.label]: '#6b655c',
  [INK.detail]: '#857e73',
  [INK.line]: '#e4ded4',
  [INK.track]: '#e9e4db', // every track: rings, speedometer, slider, bar, agent marks
  // An agent card's ground; its edge, name and words are INK's.
  [HUE.card]: '#ffffff',
  // The mascot keeps its coat (its own outline shows it on white); its eyes and the pastel hues
  // darken enough to read on white.
  [HUE.night]: '#2b2f36',
  [HUE.petal]: '#d9609a',
  [HUE.fur]: '#5b6fc9',
  [HUE.mint]: '#2f9e74',
  [HUE.butter]: '#b88a14',
  [HUE.rose]: '#d4475f',
  [HUE.peach]: '#c9774a',
  [HUE.lilac]: '#6f5cd0',
  [HUE.sky]: '#0b7fc0',
  [HUE.hazard]: '#b88a14',
  [HUE.red]: '#d42a3a',
  [HUE.gold]: '#a87a00',
  [HUE.signal]: '#d0560a',
  [HUE.amber]: '#a86a00',
  [HUE.ember]: '#c92a1f',
  [HUE.bone]: '#3a342d',
  [HUE.steel]: '#5d6873',
  [MASCOT_LINE]: '#8a909a', // the mascot's outline, so its white coat shows on white
}

/** The light swap as a picture's own `<style>`, and the glass cards' light look (a soft shadow). */
export const themeStyle = (body?: string) => {
  // With `body`, only the colours it draws with (and the glass look only where it has glass):
  // the full list is about 2.7 KB, and the band sends some forty pictures on every redraw.
  const uses = (c: string) => body === undefined || body.includes(`"${c}"`)
  const glass = body === undefined || body.includes('class="glass')
  const rules = Object.entries(LIGHT)
    .filter(([dark]) => uses(dark))
    .map(([dark, light]) => {
      const sel = (a: string) => (body === undefined || body.includes(`${a}="${dark}"`) ? `[${a}="${dark}"]{${a}:${light}}` : '')
      return sel('fill') + sel('stroke') + sel('stop-color')
    })
    .join('')
  const glassCss = glass ? `.glass{fill:#ffffff;fill-opacity:1;stroke:#0f172a;stroke-opacity:.08;filter:url(#glass-shadow)}.glass-hi{stroke-opacity:0}` : ''
  return rules || glassCss ? `<style>@media (prefers-color-scheme: light){${rules}${glassCss}}</style>` : ''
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
  twinkleMs: 700, // the Hanahira sparkle turning in as the mode switches on
  sparkMs: 2400, // its breath while the mode is on and Claude works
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

/** Rough width of a label in px at a given font size: symbols run wide, capitals a little wider. */
export const labelWidth = (text: string, fs: number) =>
  Math.round(
    [...text].reduce((w, ch) => {
      if (ch === ' ') return w + fs * 0.3
      if (ch === '−') return w + fs * 0.66
      if (ch.charCodeAt(0) > 0x2000) return w + fs * 1.0
      if (/[A-Z0-9mwMW%…]/.test(ch)) return w + fs * 0.66
      return w + fs * 0.56
    }, 0),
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
