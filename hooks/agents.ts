// Pure helpers for the agent strip: no engine calls, so tests run them as is.

import type { Agent } from '../types'
import { clip, EASE, fmtClock, fmtSpeed, fmtTokens, HUE, INK, labelWidth, MOTION, motionStyle, oneShot } from './chat'
import { esc, SANS } from './hud'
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
  let m = new RegExp(`claude-${FAMILY}-(\\d{1,2})(?:-(\\d{1,2}))?(?!\\d)`, 'i').exec(id)
  if (m) return `${cap(m[1]!)} ${m[2]}${m[3] ? `.${m[3]}` : ''}`
  m = new RegExp(`claude-(\\d{1,2})(?:-(\\d{1,2}))?-${FAMILY}`, 'i').exec(id)
  if (m) return `${cap(m[3]!)} ${m[1]}${m[2] ? `.${m[2]}` : ''}`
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
  'opus 5.5': [4, 20, 0.2, 5],
  'opus 5': [5, 25, 0.5, 6.25],
  'opus 4.8': [5, 25, 0.5, 6.25],
  'opus 4.7': [5, 25, 0.5, 6.25],
  'opus 4.6': [5, 25, 0.5, 6.25],
  'opus 4.5': [5, 25, 0.5, 6.25],
  'opus 4.1': [15, 75, 1.5, 18.75],
  'opus 4': [15, 75, 1.5, 18.75],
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
const LATEST: Record<string, string> = { fable: 'fable 5.2', mythos: 'mythos 5.2', opus: 'opus 5.5', sonnet: 'sonnet 5.5', haiku: 'haiku 5.5' }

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

const hash = (s: string) => {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0
  return h
}

const noise = (seed: number, k: number) => {
  let h = (seed * 2654435761 + k * 40503) >>> 0
  h = ((h ^ (h >>> 15)) * 2246822519) >>> 0
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}

/** The inside of a little mirrored pixel creature, on a 9x9 grid (-1..8): the same one for the same seed. */
export const spriteInner = (seed: string, color: string) => {
  const n = hash(seed)
  const cells: string[] = []
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 4; x++) {
      if (noise(n, y * 4 + x) < (y === 0 || y === 6 ? 0.35 : 0.62)) {
        cells.push(`M${x} ${y}h1v1h-1z`)
        if (x < 3) cells.push(`M${6 - x} ${y}h1v1h-1z`)
      }
    }
  }
  return (
    `<rect x="-1" y="-1" width="9" height="9" rx="2" fill="${color}" fill-opacity="0.14"/>` +
    `<path d="M2 1h3v4H2z" fill="${color}"/>` +
    `<path d="${cells.join('')}" fill="${color}"/>` +
    `<rect x="2" y="2" width="1" height="1" fill="${HUE.night}"/><rect x="4" y="2" width="1" height="1" fill="${HUE.night}"/>`
  )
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
  return `${clip(`${Number.isFinite(a.tools) ? a.tools : 0} tools · ${tokens} · ${costText}`, 40 - tail.length)}${tail}`
}

/** The card the strip draws: an open scroll, paper between two wooden rods (`rod` wide). */
export const AGENT_CHIP = { W: 410, shellW: 300, H: 28, markW: 30, R: 9, rod: 6 }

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
 * A background task's notification, as the session receives it: its id and how it ended
 * (`completed`, `failed`, `killed`), or null for any other text.
 */
export const taskNotice = (text: string): { id: string; status: string } | null => {
  if (!text.includes('<task-notification>')) return null
  const id = /<task-id>\s*([^<\s]+)\s*<\/task-id>/.exec(text)?.[1]
  const status = /<status>\s*([^<\s]+)\s*<\/status>/.exec(text)?.[1]
  return id && status ? { id, status } : null
}

/** How a notification's word settles a card; null leaves it running. */
export const settledStatus = (s: string): Agent['status'] | null =>
  s === 'completed' ? 'done' : s === 'failed' ? 'error' : s === 'killed' || s === 'stopped' ? 'stopped' : null

// A file's id in a probe line; a held file that was unlinked reads `… .output (deleted)` in /proc.
const shellId = (l: string) => /([^/]+)\.output(?: \(deleted\))?$/.exec(l)?.[1]

/** The ids the probe named at all (held, finished or killed), or null when it did not answer `OK`. */
export const shellSeen = (out: string): Set<string> | null => {
  if (typeof out !== 'string') return null
  const lines = out.split('\n').map(l => l.trim())
  if (!lines.includes('OK')) return null
  return new Set(lines.map(l => (/^[HFK] /.test(l) ? shellId(l) : undefined)).filter((id): id is string => !!id))
}

/**
 * The host's word on background commands (register's SHELL_PROBE), read into how each ended:
 * `H <file>` a command still holds its output file, `F <file>` the file is there, `K <file>` it
 * ends in `[killed]`; the id is the file's name. A file nobody holds is an ended command, `done`
 * or `stopped`; a held one, or one with no file, is not named. Nothing without the closing `OK`.
 */
export const shellFates = (out: string): Map<string, Agent['status']> => {
  const fates = new Map<string, Agent['status']>()
  if (typeof out !== 'string') return fates
  const lines = out.split('\n').map(l => l.trim())
  if (!lines.includes('OK')) return fates
  const idOf = shellId
  const held = new Set(lines.filter(l => l.startsWith('H ')).map(idOf))
  for (const l of lines) {
    const id = idOf(l)
    if (id && (l.startsWith('F ') || l.startsWith('K ')) && !held.has(id)) fates.set(id, l.startsWith('K ') ? 'stopped' : 'done')
  }
  return fates
}

/**
 * One agent as a rounded card, in three pictures laid edge to edge: `lead`, its sprite on a tinted
 * square, which hops while the card runs and its square glows (a loop in a picture with no figure,
 * `leadLoop`); `body`, the name on the first line with what it is (Agent or Bg app) as a small tag at the end,
 * and what it runs on on the second (model, then the effort in the accent, then the speed), with a
 * hairline rail along the foot while it runs; `mark`, the right end, where a ring turns and its
 * core pulses while it runs (`motion`; the picture holds no figure, so it stays the same while it
 * plays). Two one-shots, each from its age: a card just come in (`entered`) slides its contents
 * in from the left, and a card just finished (`finished`) draws its check in. The stats ride on
 * the picture's alt text (agentStats), not on the card.
 */
export const agentChipParts = (a: Agent, opts: { padBottom?: number; motion?: boolean; entered?: number | null; finished?: number | null } = {}) => {
  const { H, markW, R } = AGENT_CHIP
  // A subagent's card has room for what it runs on; a background command's runs on nothing.
  const W = a.kind === 'shell' ? AGENT_CHIP.shellW : AGENT_CHIP.W
  const bodyW = W - markW
  const pad = Math.max(0, Math.round(opts.padBottom ?? 0))
  const accent = a.kind === 'shell' ? SHELL_COLOR : accentFor(a.effort, a.model)
  const running = a.status === 'running'
  const motion = opts.motion === true
  const enter = oneShot(opts.entered, MOTION.enterMs)
  const check = a.status === 'done' ? oneShot(opts.finished, MOTION.checkMs) : null
  const face = `font-family="${SANS}" style="font-variant-numeric:tabular-nums lining-nums"`
  const cy = H / 2
  // The frame: an open scroll. Paper between two wooden rods, a brocade band along its top and
  // bottom (the accent while it runs, a quiet line once it has finished), lacquer caps on each rod.
  const rod = AGENT_CHIP.rod
  const band = running ? accent : INK.line
  const rodAt = (x: number) =>
    `<rect x="${x}" y="0.5" width="${rod}" height="${H - 1}" rx="2" fill="${HUE.sand}" fill-opacity="0.85"/>` +
    `<path d="M${x + 1.5} 6V${H - 6}M${x + rod - 1.5} 6V${H - 6}" stroke="${HUE.night}" stroke-opacity="0.35"/>` +
    `<rect x="${x - 0.5}" y="0" width="${rod + 1}" height="3.5" rx="1.2" fill="${HUE.brick}"/>` +
    `<rect x="${x - 0.5}" y="${H - 3.5}" width="${rod + 1}" height="3.5" rx="1.2" fill="${HUE.brick}"/>`
  const frame =
    `<rect x="${rod / 2}" y="2.5" width="${W - rod}" height="${H - 5}" fill="${HUE.card}" stroke="${INK.line}"/>` +
    (running ? `<rect x="${rod / 2}" y="2.5" width="${W - rod}" height="${H - 5}" fill="${accent}" fill-opacity="0.06"/>` : '') +
    `<rect x="${rod / 2}" y="3" width="${W - rod}" height="2" fill="${band}" fill-opacity="${running ? 0.8 : 1}"/>` +
    `<rect x="${rod / 2}" y="${H - 5}" width="${W - rod}" height="2" fill="${band}" fill-opacity="${running ? 0.8 : 1}"/>` +
    `<path d="M${rod / 2} 6.5H${W - rod / 2}M${rod / 2} ${H - 6.5}H${W - rod / 2}" stroke="${band}" stroke-opacity="0.35" stroke-dasharray="1 3"/>` +
    rodAt(0.5) +
    rodAt(W - rod - 0.5)
  // A subagent wears its pixel creature; a background command, a terminal, on a tinted square.
  const T = 20
  const tx = AGENT_CHIP.rod + 4
  const ty = cy - T / 2
  const S = 12
  const sx = tx + (T - S) / 2
  const sy = ty + (T - S) / 2
  // The lead's loop runs only once the card has come in: a one-shot never sits in a looping picture.
  const leadLoop = motion && running && !enter
  const creature =
    a.kind === 'shell'
      ? iconGroup('terminal', accent, sx, sy, S, 2)
      : `<svg x="${sx}" y="${sy}" width="${S}" height="${S}" viewBox="-1 -1 9 9" shape-rendering="crispEdges">${spriteInner(a.id, accent)}<path d="M0 1h7v1H0zM7 1h1v-1h1v1h-1v1h-1z" fill="${HUE.brick}"/></svg>`
  const sprite =
    `<rect x="${tx}" y="${ty}" width="${T}" height="${T}" rx="6" fill="${accent}" fill-opacity="0.16"${leadLoop ? ' class="glow"' : ''}/>` +
    (leadLoop ? `<g class="hop">${creature}</g>` : creature) +
    (leadLoop
      ? motionStyle(
          `@keyframes hop{0%,40%,100%{transform:translateY(0)}20%{transform:translateY(-2px)}}.hop{animation:hop ${MOTION.castMs + 140}ms ${EASE.out} infinite}` +
            `@keyframes glow{50%{fill-opacity:.32}}.glow{animation:glow ${MOTION.haloMs}ms ${EASE.inOut} infinite}`,
        )
      : '')
  // What it is, a small tag at the end of the first line: lit while it works, a quiet tint once it has finished.
  const kind = kindLabel(a)
  const tagW = Math.ceil(labelWidth(kind, 9.5, true) + 12)
  const tagH = 14
  const tagX = bodyW - 7 - tagW
  const tagY = (H - tagH) / 2
  const tag =
    `<rect x="${tagX}" y="${tagY}" width="${tagW}" height="${tagH}" rx="2" fill="${accent}"${running ? '' : ' fill-opacity="0.18"'}/>` +
    `<text x="${tagX + tagW / 2}" y="${tagY + 10.2}" text-anchor="middle" ${face} font-size="9.5" font-weight="600" fill="${running ? HUE.night : accent}">${esc(kind)}</text>`
  // One line: the name, then what it runs on (the model dim, the effort in the accent, the speed in ink; a
  // background command says what it is), then the tag at the end. The name is cut to what the rest leaves it.
  const nameX = tx + T + 8
  const modelPart = a.kind === 'shell' ? '' : a.model ? clip(prettyModel(a.model), 20) : 'model pending'
  const effortPart = a.kind === 'shell' || !a.effort ? '' : String(a.effort)
  const parts =
    a.kind === 'shell'
      ? [{ t: 'command', fill: INK.detail, weight: 400 }]
      : [
          { t: modelPart, fill: INK.label, weight: 500 },
          { t: effortPart, fill: accent, weight: 600 },
          { t: speedText(a), fill: INK.value, weight: 600 },
        ].filter(p => p.t)
  const specW = parts.length ? parts.reduce((n, p) => n + labelWidth(p.t, 10.5, p.weight > 500), 0) + (parts.length - 1) * 14 + 12 : 0
  const room = tagX - 8 - nameX - specW
  let nameText = clip(a.name, 28)
  while (nameText.length > 1 && labelWidth(nameText, 12, true) * 1.12 > room) nameText = clip(nameText, nameText.length - 1)
  // The name and the spec are one text, so the browser sets the gap between them whatever the font.
  const sep = `<tspan fill="${INK.detail}">\u00a0\u00a0·\u00a0\u00a0</tspan>`
  const line =
    `<text x="${nameX}" y="${cy + 4}" ${face}>` +
    `<tspan font-size="12" font-weight="600" fill="${running ? INK.value : INK.label}">${esc(nameText)}</tspan>` +
    (parts.length ? `<tspan dx="12" font-size="10.5">${parts.map(p => `<tspan font-weight="${p.weight}" fill="${p.fill}">${esc(p.t)}</tspan>`).join(sep)}</tspan>` : '') +
    `</text>`
  const rail = ''
  // The mark, past a hairline divider.
  const cx = bodyW + (markW - AGENT_CHIP.rod) / 2
  const divider = `<path d="M${bodyW + 0.5} 7V${H - 7}" stroke="${running ? accent : INK.line}" stroke-opacity="${running ? 0.4 : 1}"/>`
  // Running: a throwing star turning, a faint ring round it and a pulsing core.
  const RING = 6
  const star = `M${cx} ${cy - 6.5}L${cx + 1.6} ${cy - 1.6}L${cx + 6.5} ${cy}L${cx + 1.6} ${cy + 1.6}L${cx} ${cy + 6.5}L${cx - 1.6} ${cy + 1.6}L${cx - 6.5} ${cy}L${cx - 1.6} ${cy - 1.6}Z`
  const turning =
    `<circle cx="${cx}" cy="${cy}" r="${RING}" fill="none" stroke="${accent}" stroke-opacity="0.2" stroke-width="1.2"/>` +
    `<path d="${star}" fill="${accent}"${motion ? ' class="spin"' : ''}/>` +
    `<circle cx="${cx}" cy="${cy}" r="1.4" fill="${HUE.card}"${motion ? ' class="pulse"' : ''}/>` +
    (motion
      ? motionStyle(
          `@keyframes spin{to{transform:rotate(360deg)}}.spin{transform-origin:${cx}px ${cy}px;animation:spin ${MOTION.spinMs}ms linear infinite}` +
            `@keyframes pulse{50%{opacity:.3;transform:scale(.55)}}.pulse{transform-origin:${cx}px ${cy}px;animation:pulse ${MOTION.spinMs}ms ${EASE.inOut} infinite}`,
        )
      : '')
  // Finished: a seal stamped on the paper, the mark inside it in the paper's own colour.
  const seal = (color: string) =>
    `<rect x="${cx - 8}" y="${cy - 8}" width="16" height="16" rx="3" fill="${color}" fill-opacity="0.9" transform="rotate(-4 ${cx} ${cy})"/>` +
    `<rect x="${cx - 6.5}" y="${cy - 6.5}" width="13" height="13" rx="2" fill="none" stroke="${HUE.card}" stroke-opacity="0.55" transform="rotate(-4 ${cx} ${cy})"/>`
  const icon = (n: 'check' | 'cross' | 'ban', color: string) => seal(color) + iconGroup(n, HUE.card, cx - 4.5, cy - 4.5, 9, n === 'ban' ? 2.2 : 2.6)
  const mark =
    divider +
    (running
      ? turning
      : a.status === 'done'
        ? check
          ? `<g class="tick">${icon('check', HUE.moss)}</g>` +
            motionStyle(`@keyframes tick{from{stroke-dashoffset:24}}.tick path{stroke-dasharray:24;animation:tick ${MOTION.checkMs}ms ${EASE.out} ${check} both}@keyframes stamp{from{opacity:0;transform:scale(1.6)}}.tick{transform-origin:${cx}px ${cy}px;animation:stamp ${MOTION.checkMs}ms ${EASE.out} ${check} both}`)
          : icon('check', HUE.moss)
        : a.status === 'error'
          ? icon('cross', HUE.brick)
          : icon('ban', HUE.sand))
  // The lead ends before the name begins: the sprite's square and a little air.
  const leadW = tx + T + 4
  const slideIn = (inner: string) =>
    enter
      ? `<g class="enter">${inner}</g>` + motionStyle(`@keyframes enter{from{opacity:0;transform:translateX(-10px)}}.enter{animation:enter ${MOTION.enterMs}ms ${EASE.out} ${enter} both}`)
      : inner
  return {
    leadLoop,
    lead: { svg: svgWindow(0, 0, leadW, H + pad, frame + slideIn(sprite)), width: leadW, height: H + pad },
    body: { svg: svgWindow(leadW, 0, bodyW - leadW, H + pad, frame + slideIn(tag + line + rail)), width: bodyW - leadW, height: H + pad },
    mark: { svg: svgWindow(bodyW, 0, markW, H + pad, frame + mark), width: markW, height: H + pad },
  }
}

/** A window of the card's one drawing, `w` by `h` from (`x`, `y`): pieces laid edge to edge make the card. */
const svgWindow = (x: number, y: number, w: number, h: number, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}">${inner}</svg>`
