// Pure helpers for the agent strip: no engine calls, so tests run them as is.

import type { Agent } from '../types'
import { clip, EASE, fmtClock, fmtSpeed, fmtTokens, HUE, INK, labelWidth, MOTION, motionStyle, oneShot } from './chat'
import { CREW, helperArt, terminalArt } from './bots'
import { esc, FACE, SERIF_FACE } from './hud'
import { iconGroup } from './icons'

// The efforts and the families tell apart on one cool-to-warm scale: sky, sand, clay, brick.
const EFFORT_COLOR: Record<string, string> = {
  low: HUE.sky,
  medium: HUE.sand,
  high: HUE.clay,
  xhigh: HUE.brick,
  max: HUE.brick,
}
const FAMILY_COLOR: Record<string, string> = { haiku: HUE.sky, sonnet: HUE.sand, opus: HUE.clay, fable: HUE.brick, mythos: HUE.brick }

/**
 * The card's accent colour: by the effort when it is known, else by model family, else grey.
 * Colour only: the words on the card are always the real model and the real effort.
 */
export const accentFor = (effort: string | null, model: string) => {
  if (effort && Object.hasOwn(EFFORT_COLOR, effort)) return EFFORT_COLOR[effort]!
  const family = /(haiku|sonnet|opus|fable|mythos)/i.exec(typeof model === 'string' ? model : '')?.[1]?.toLowerCase()
  return (family && FAMILY_COLOR[family]) || INK.label
}

const FAMILY = '(haiku|sonnet|opus|fable|mythos)'
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()

/**
 * `claude-opus-5-5` -> `Opus 5.5`, in either naming order, ignoring a date suffix
 * (`claude-3-5-haiku-20241022` -> `Haiku 3.5`). A bare alias gives the family alone.
 * Anything it cannot read with confidence is shown exactly as given, never guessed at.
 */
export const prettyModel = (id: string) => {
  // A card whose model is not known yet has none: no name, no price, and no throw.
  if (typeof id !== 'string') return ''
  // `4-0` is the 4 the price table and the docs call it; a gateway may write the version with a dot.
  const version = (major: string, minor?: string) => (minor && Number(minor) !== 0 ? `${major}.${minor}` : major)
  let m = new RegExp(`claude-${FAMILY}-(\\d{1,2})(?:[-.](\\d{1,2}))?(?!\\d)`, 'i').exec(id)
  if (m) return `${cap(m[1]!)} ${version(m[2]!, m[3])}`
  m = new RegExp(`claude-(\\d{1,2})(?:[-.](\\d{1,2}))?-${FAMILY}`, 'i').exec(id)
  if (m) return `${cap(m[3]!)} ${version(m[1]!, m[2])}`
  // A bare alias, with or without a context suffix (`opus[1m]`).
  m = new RegExp(`^${FAMILY}$`, 'i').exec(id.trim().replace(/\[[^\]]*\]$/, ''))
  if (m) return cap(m[1]!)
  return id
}

type Price = [number, number, number, number]

/**
 * US dollars per million tokens: input, output, cache read, 5-minute cache write.
 * From platform.claude.com/docs/en/about-claude/pricing; keyed by "family version" because the
 * price moves between versions of one family. Standard rates only: fast mode, batch and the 1.1x
 * US-only inference multiplier are not applied, as the counts do not say which applied. Haiku 5.5 is the rate for prompts up to 100k tokens:
 * the counts here are totals, so the over-100k rate cannot be told apart. Edit to match yours.
 */
export const PRICES: Record<string, Price> = {
  'fable 5.2': [8, 40, 0.2, 10],
  'fable 5.1': [10, 50, 0.25, 12.5],
  'fable 5': [10, 50, 1, 12.5],
  'mythos 5.2': [8, 40, 0.2, 10],
  'mythos 5.1': [10, 50, 0.25, 12.5],
  'mythos 5': [10, 50, 1, 12.5],
  'opus 5.6': [4, 20, 0.2, 5],
  'opus 5.5': [4, 20, 0.2, 5],
  'opus 5': [5, 25, 0.5, 6.25],
  'opus 4.8': [5, 25, 0.5, 6.25],
  'opus 4.7': [5, 25, 0.5, 6.25],
  'opus 4.6': [5, 25, 0.5, 6.25],
  'opus 4.5': [5, 25, 0.5, 6.25],
  'opus 4.1': [15, 75, 1.5, 18.75],
  'opus 4': [15, 75, 1.5, 18.75],
  'sonnet 5.6': [2, 10, 0.1, 2.5],
  'sonnet 5.5': [2, 10, 0.1, 2.5],
  'sonnet 5': [2, 10, 0.2, 2.5],
  'sonnet 4.6': [3, 15, 0.3, 3.75],
  'sonnet 4.5': [3, 15, 0.3, 3.75],
  'sonnet 4': [3, 15, 0.3, 3.75],
  'haiku 5.5': [0.1, 0.5, 0.01, 0.125],
  'haiku 4.5': [1, 5, 0.1, 1.25],
  'haiku 3.5': [0.8, 4, 0.08, 1],
}

/** A bare alias (`opus`) means the newest version of the family. */
const LATEST: Record<string, string> = { fable: 'fable 5.2', mythos: 'mythos 5.2', opus: 'opus 5.6', sonnet: 'sonnet 5.6', haiku: 'haiku 5.5' }

export type Counts = Pick<Agent, 'input' | 'output' | 'cacheRead' | 'cacheWrite'>

/** An estimate from token counts and the table above, not a bill. */
export const agentUsd = (model: string, c: Counts): number | null => {
  if (!countsKnown(c)) return null
  const name = prettyModel(model).toLowerCase()
  // A version the table lacks (or an id we cannot read) has no price: say so, do not borrow another's.
  const price = PRICES[LATEST[name] ?? name]
  if (!price) return null
  const [i, o, r, w] = price
  return (c.input * i + c.output * o + c.cacheRead * r + c.cacheWrite * w) / 1e6
}

export const totalTokens = (c: Counts) => c.input + c.output + c.cacheRead + c.cacheWrite

/** Counts a figure can be built on: a NaN or a negative count is no reading at all. */
const countsKnown = (c: Counts) => [c.input, c.output, c.cacheRead, c.cacheWrite].every(v => Number.isFinite(v) && v >= 0)

export const usd = (v: number | null) => (v === null || !Number.isFinite(v) ? '—' : v < 0.005 ? '$0.00' : `$${v.toFixed(2)}`)

/** What the strip lists: running agents first, then the ones that finished lately; at most `max`. */
export const visibleAgents = (agents: Agent[], now: number, opts: { max?: number; keepMs?: number } = {}) => {
  const max = Math.max(0, opts.max ?? 4)
  const keepMs = opts.keepMs ?? 120_000
  const running = agents.filter(a => a.status === 'running')
  const recent = agents
    // Either way round: after the clock steps back, a card that seems to end ahead of now still leaves.
    .filter(a => a.status !== 'running' && a.endedAt !== null && Math.abs(now - a.endedAt) <= keepMs)
    .sort((a, b) => (b.endedAt ?? 0) - (a.endedAt ?? 0))
  const all = [...running, ...recent]
  return { shown: all.slice(0, max), more: Math.max(0, all.length - max) }
}

/** The card's stats line, as drawn: tools, tokens, spend, and how long a finished one took.
 * A running card shows no ticking clock, so its line (and picture) changes only with its figures. */
export const agentStats = (a: Agent) => {
  const cost = agentUsd(a.model, a)
  const costText = cost === null ? '—' : `≈${usd(cost)}`
  const when = a.status === 'running' ? 'working' : fmtClock((a.endedAt ?? a.startedAt) - a.startedAt)
  const tokens = countsKnown(a) ? fmtTokens(totalTokens(a)) : '—'
  // The clip takes from the figures, never the time: a cut `10:00:00` would read as ten minutes.
  const tail = ` · ${when}`
  return `${clip(`${Number.isFinite(a.tools) ? a.tools : 0} ${a.tools === 1 ? 'tool' : 'tools'} · ${tokens} · ${costText}`, 40 - tail.length)}${tail}`
}

/** The card the strip draws, every one as wide so they stand in columns: the stage at the left, the words, the state at the right. */
export const AGENT_CHIP = { W: 300, H: 44, stageW: 50, markW: 44, R: 7, nameFs: 14, specFs: 10.5, tagFs: 9.5 }

/**
 * What a subagent runs on, as the chip says it: the model as the API reported it and the effort
 * the engine sent, then how fast its latest response came, `SONNET 5.5 · LOW · 82 TOK/S`. Unknown
 * parts are left out, never guessed: no model yet reads `MODEL PENDING`, no speed yet shows none.
 * A background command runs on no model and says nothing.
 */
export const agentSpec = (a: Agent) =>
  a.kind === 'shell' ? '' : [a.model ? prettyModel(a.model) : 'model pending', a.effort ? String(a.effort) : '', speedText(a)].filter(Boolean).join(' · ')

/** A subagent's speed as the chip says it, `82 tok/s`; '' until one is measured. */
const speedText = (a: Agent) => (a.kind !== 'shell' && typeof a.tps === 'number' && Number.isFinite(a.tps) && a.tps > 0 ? `${fmtSpeed(a.tps)} tok/s` : '')

/** A background command's card colour: apart from every model's and effort's. */
export const SHELL_COLOR = HUE.plum

/** What a card says it is: a subagent, or a command running in the background. */
export const kindLabel = (a: Agent) => (a.kind === 'shell' ? 'Bg app' : 'Agent')

/**
 * The background tasks' notifications in a text, as the session receives them: each one's id and
 * how it ended (`completed`, `failed`, `killed`). One with no ending (progress, an event) is none.
 */
export const taskNotices = (text: string): { id: string; status: string }[] =>
  text.split('<task-notification>').slice(1).flatMap(part => {
    const body = part.split('</task-notification>')[0]!
    const id = /<task-id>\s*([^<\s]+)\s*<\/task-id>/.exec(body)?.[1]
    const status = /<status>\s*([^<\s]+)\s*<\/status>/.exec(body)?.[1]
    return id && status ? [{ id, status }] : []
  })

/** How a notification's word settles a card; null leaves it running. */
export const settledStatus = (s: string): Agent['status'] | null =>
  s === 'completed' ? 'done' : s === 'failed' ? 'error' : s === 'killed' || s === 'stopped' ? 'stopped' : null

/** How a probe line's file ended: with code 0, with another, killed. */
const FATE: Record<string, Agent['status']> = { D: 'done', X: 'error', K: 'stopped' }

/**
 * The host's word on background commands (register's SHELL_PROBE), one output file a line, the id
 * its name: `H` a command still holds it (an unlinked one reads `… .output (deleted)`), `D`, `X` or
 * `K` it closes with how the command ended, `F` it is there and says nothing. A held file is no
 * ending, whatever its last line reads. Null without the closing `OK`: the host did not answer.
 */
export const shellFates = (out: string): { held: Set<string>; files: Set<string>; ended: Map<string, Agent['status']> } | null => {
  const lines = typeof out === 'string' ? out.split('\n').map(l => l.trim()) : []
  if (!lines.includes('OK')) return null
  const held = new Set<string>()
  const files = new Set<string>()
  const ended = new Map<string, Agent['status']>()
  for (const l of lines) {
    const file = l.slice(l.lastIndexOf('/') + 1).replace(' (deleted)', '')
    if (!/^[HDXKF] /.test(l) || !file.endsWith('.output')) continue
    const id = file.slice(0, -'.output'.length)
    if (l[0] === 'H') held.add(id)
    else files.add(id)
    if (FATE[l[0]!]) ended.set(id, FATE[l[0]!]!)
  }
  for (const id of held) ended.delete(id)
  return { held, files, ended }
}

/** How a finished card reads: the colour of its stage and of its mark, and the mark itself. */
const ENDED = {
  done: { color: HUE.moss, icon: 'check' },
  error: { color: HUE.brick, icon: 'cross' },
  stopped: { color: HUE.sand, icon: 'ban' },
} as const

/** A pixel disc, 23 across, as the runs of its rows: [from the left, how wide]. */
const DISC = Array.from({ length: 23 }, (_, y) => {
  const half = Math.round(Math.sqrt(11.5 ** 2 - (y - 11) ** 2) - 0.5)
  return [11 - half, half * 2 + 1] as const
})

/**
 * The stage a card's character stands on, its backdrop, `w` wide inside the card's left edge: an
 * evening in the card's own colour. The sky deepens towards the ground in three tones, each change
 * broken up pixel by pixel as pixel art does it; a low sun stands behind the character, cut by the
 * haze near the ground (none behind a terminal, which would hide all but its rim); the right edge
 * comes apart into the card. All on whole pixels.
 */
const stage = (w: number, color: string, sunny: boolean) => {
  const { H, R } = AGENT_CHIP
  const r = R - 1
  const ground = H - 4
  const inset = +(R - Math.sqrt(r * r - (ground - (H - R)) ** 2)).toFixed(2)
  const paint = `fill="${color}"`
  // Every other pixel of a row (or a column): a dash of one and a gap of `gap`.
  const dots = (d: string, o: number, gap = 1, from = 0) => `<path d="${d}" stroke="${color}" stroke-opacity="${o}" stroke-dasharray="1 ${gap}" stroke-dashoffset="${from}"/>`
  const tone = (y: number, o: number) =>
    dots(`M1 ${y + 0.5}H${w}`, o, 3) + dots(`M1 ${y + 1.5}H${w}`, o, 1, 1) + dots(`M1 ${y + 2.5}H${w}`, o) + `<rect x="1" y="${y + 3}" width="${w - 1}" height="${ground - y - 3}" ${paint} fill-opacity="${o}"/>`
  const edge = (x: number, o: number, gap: number, from: number) => dots(`M${w + x + 0.5} 1V${H - 1}`, o, gap, from)
  // Behind the character's shoulder; the haze takes a row out of it, then every other one.
  const sun = !sunny ? '' : DISC.map(([x, n], y) => (y > 21 || [13, 16, 18, 20].includes(y) ? '' : `M${w - 28 + x} ${7 + y}h${n}v1h-${n}z`)).join('')
  return (
    `<path d="M${R} 1H${w}V${H - 1}H${R}A${r} ${r} 0 0 1 1 ${H - R}V${R}A${r} ${r} 0 0 1 ${R} 1z" ${paint} fill-opacity="0.13"/>` +
    `<g shape-rendering="crispEdges">${tone(12, 0.09)}${tone(25, 0.12)}${sun ? `<path d="${sun}" ${paint} fill-opacity="0.3"/>` : ''}${edge(0, 0.3, 1, 0)}${edge(1, 0.24, 3, 1)}${edge(3, 0.18, 5, 4)}</g>` +
    `<path d="M${inset} ${ground}H${w}V${H - 1}H${R}A${r} ${r} 0 0 1 ${inset} ${ground}z" ${paint} fill-opacity="0.55"/>`
  )
}

/**
 * One agent as a card in the level switch's own frame, in three pictures laid edge to edge: `lead`,
 * its character at work on a small stage (`stage`): an agent is a helper bot in the colour of its
 * effort, dressed for its trade (`helperArt`), a background command a terminal (`terminalArt`);
 * they move only while the card runs, a loop in a picture with no figure (`leadLoop`); `body`, the
 * name in the serif, and under it what it runs on (model, then the effort in the accent, then the
 * speed); `mark`, the state (a ring turning while it runs, then how it ended) over what it is
 * (Agent or Bg app). Once it has ended the stage takes the colour of how. Two one-shots, each from
 * its age: a card just come in (`entered`) slides its contents in from the left, and a card just
 * finished (`finished`) draws its check in. The stats ride on the picture's alt text (agentStats),
 * not on the card.
 */
export const agentChipParts = (a: Agent, opts: { padBottom?: number; motion?: boolean; entered?: number | null; finished?: number | null } = {}) => {
  const { W, H, stageW, markW, R, nameFs, specFs, tagFs } = AGENT_CHIP
  const pad = Math.max(0, Math.round(opts.padBottom ?? 0))
  const shell = a.kind === 'shell'
  const accent = shell ? SHELL_COLOR : accentFor(a.effort, a.model)
  const end = a.status === 'running' ? null : Object.hasOwn(ENDED, a.status) ? ENDED[a.status] : ENDED.stopped
  const motion = opts.motion === true && !end
  const enter = oneShot(opts.entered, MOTION.enterMs)
  const check = a.status === 'done' ? oneShot(opts.finished, MOTION.checkMs) : null
  // The frame and the stage lie under all three pictures, so the card is one drawing across its cuts.
  const frame = `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="${R - 0.5}" fill="${HUE.card}" stroke="${INK.line}"/>` + stage(stageW, end?.color ?? accent, !shell)

  // The lead's loop runs only once the card has come in: a one-shot never sits in a looping picture.
  const leadLoop = motion && !enter
  const art = shell ? terminalArt(accent) : helperArt(a, accent)
  const character =
    `<g transform="translate(${Math.round((stageW - CREW.seat) / 2)} ${H - 4 - CREW.height})" shape-rendering="crispEdges">${art.body}</g>` + (leadLoop ? motionStyle(art.css) : '')

  // The words: the name, then what it runs on, each cut to the room between the stage and the state.
  const x = stageW + 10
  const bodyEnd = W - markW
  const room = bodyEnd - 4 - x
  // A mark written over or under a letter (Thai vowels and tones) takes no width of its own.
  const fit = (whole: string, max: number, wide: (t: string) => number) => {
    const text = clip(whole, max)
    let t = text
    for (let n = max; n > 1 && wide(t.replace(/\p{Mn}/gu, '')) > room; n--) t = clip(text, n - 1)
    return t
  }
  const name = fit(typeof a.name === 'string' ? a.name : '', 48, t => labelWidth(t, nameFs, true) * 1.08)
  const rest = [
    { t: shell || !a.effort ? '' : String(a.effort), fill: accent, weight: 600 },
    { t: speedText(a), fill: INK.value, weight: 500 },
  ].filter(p => p.t)
  const restW = rest.reduce((n, p) => n + labelWidth(p.t, specFs, true) + 12, 0)
  const runsOn = fit(shell ? 'background command' : a.model ? prettyModel(a.model) : 'model pending', 32, t => labelWidth(t, specFs) + restW)
  // One text, so the browser sets the gaps between its parts whatever the font.
  const spec = [{ t: runsOn, fill: INK.label, weight: 400 }, ...rest]
    .map(p => `<tspan font-weight="${p.weight}" fill="${p.fill}">${esc(p.t)}</tspan>`)
    .join(`<tspan fill="${INK.detail}">\u00a0\u00a0·\u00a0\u00a0</tspan>`)
  const words =
    `<text x="${x}" y="19" ${SERIF_FACE} font-size="${nameFs}" font-weight="600" fill="${end ? INK.label : INK.value}">${esc(name)}</text>` +
    `<text x="${x}" y="34" ${FACE} font-size="${specFs}">${spec}</text>`

  // The state, over what it is.
  const cx = bodyEnd + markW / 2 - 2
  const cy = 15
  const kind = `<text x="${cx}" y="35" text-anchor="middle" ${FACE} font-size="${tagFs}" font-weight="500" fill="${INK.detail}">${esc(kindLabel(a))}</text>`
  const icon = end ? `<circle cx="${cx}" cy="${cy}" r="8" fill="${end.color}" fill-opacity="0.18"/>` + iconGroup(end.icon, end.color, cx - 5, cy - 5, 10, 2.8, 0) : ''
  const state = !end
    ? `<circle cx="${cx}" cy="${cy}" r="6" fill="none" stroke="${INK.track}" stroke-width="2"/>` +
      `<path d="M${cx} ${cy - 6}A6 6 0 0 1 ${cx + 6} ${cy}" fill="none" stroke="${accent}" stroke-width="2" stroke-linecap="round"${motion ? ' class="spin"' : ''}/>` +
      (motion ? motionStyle(`@keyframes spin{to{transform:rotate(360deg)}}.spin{transform-origin:${cx}px ${cy}px;animation:spin ${MOTION.spinMs}ms linear infinite}`) : '')
    : check
      ? `<g class="tick">${icon}</g>` +
        motionStyle(
          `@keyframes tick{from{stroke-dashoffset:24}}.tick path{stroke-dasharray:24;animation:tick ${MOTION.checkMs}ms ${EASE.out} ${check} both}` +
            `@keyframes land{from{opacity:0;transform:scale(.5)}}.tick{transform-origin:${cx}px ${cy}px;animation:land ${MOTION.checkMs}ms ${EASE.spring} ${check} both}`,
        )
      : icon

  const slideIn = (inner: string) =>
    enter
      ? `<g class="enter">${inner}</g>` + motionStyle(`@keyframes enter{from{opacity:0;transform:translateX(-10px)}}.enter{animation:enter ${MOTION.enterMs}ms ${EASE.out} ${enter} both}`)
      : inner
  return {
    leadLoop,
    lead: { svg: svgWindow(0, 0, stageW, H + pad, frame + slideIn(character)), width: stageW, height: H + pad },
    body: { svg: svgWindow(stageW, 0, bodyEnd - stageW, H + pad, frame + slideIn(words)), width: bodyEnd - stageW, height: H + pad },
    mark: { svg: svgWindow(bodyEnd, 0, markW, H + pad, frame + state + kind), width: markW, height: H + pad },
  }
}

/** A window of the card's one drawing, `w` by `h` from (`x`, `y`): pieces laid edge to edge make the card. */
const svgWindow = (x: number, y: number, w: number, h: number, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">${inner}</svg>`
