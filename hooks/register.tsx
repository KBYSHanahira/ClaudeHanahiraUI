import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Agent, Board, Info, Level, Outcome, Skill, Stats, Tokens, Usage, Look } from '../types'
import { agentChipParts, agentSpec, agentStats, kindLabel, prettyModel, settledStatus, shellFates, taskNotices, visibleAgents } from './agents'
import {
  HUE,
  INK,
  base,
  clip,
  fmtClock,
  fmtCost,
  fmtElapsed,
  fmtReset,
  fmtSpeed,
  fmtTokens,
  liveSpeed,
  steadySpeed,
  themed,
  settledPeak,
  tokensPerSec,
} from './chat'
export { clip }
import { CREW, crewMembers, crewSvg, markSvg, type Mood } from './bots'
import { boardView } from './board'
import { pictureButton, plateButton, switchRow } from './controls'
import { crudeRisk, dangerous } from './guard'
import { cellNeed, cellSvg, dividerSvg, fillSvg, headSvg, metaSvg, saveSvg, seamSvg, skillChipSvg, skillWord, settingsSvg, skillsLabelSvg, stateSvg } from './hud'
import { readLedger, type Ledger } from './ledger'
import { asLevel, asSkill, compactInstructions, defaultNote, fromPerson, hanahiraPart, levelIn, modeFrom, modeNote, modeSwitch, noteMode, skillCommand, summaryNoted, turnNote, type ModeRow, tagOf } from './mode'
import { ARRIVAL, arrivalSvg, SCENE_IDS, sceneSvg, spriteSvg, STYLES, type Stir } from './scenes'
import { THEMES } from './themes'
import { SKILLS_FROM, SKILLS_VERSION, VERSION } from './version'

const remember = <V,>(m: Map<string, V>, k: string, v: V) => {
  m.set(k, v)
  if (m.size > 400) m.delete(m.keys().next().value as string)
}

const NO_TOKENS: Tokens = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }

/** The API's usage fields, any of which may be missing (the cache ones are null when unused). */
type UsageCounts = { input_tokens?: number | null; output_tokens?: number | null; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null }
/** Counts plus one response's usage. A field the response leaves out adds nothing: one missing
 *  figure would otherwise make the running total NaN for the rest of the session. */
export const addUsage = <T extends Partial<Tokens>>(t: T, u: UsageCounts | null | undefined) => {
  const n = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
  const base = (t && typeof t === 'object' ? t : {}) as T
  return {
    ...base,
    input: n(base.input) + n(u?.input_tokens),
    output: n(base.output) + n(u?.output_tokens),
    cacheRead: n(base.cacheRead) + n(u?.cache_read_input_tokens),
    cacheWrite: n(base.cacheWrite) + n(u?.cache_creation_input_tokens),
  }
}
const tokens = atom({ plugin: 'hanahira-claude-ui', key: 'tokens' } as const, NO_TOKENS)

const EMPTY: Stats = { tools: 0 }
const NO_USAGE: Usage = { usd: null, percent: null, tokens: null, window: null, limits: [] }

// Output speed of the latest main-thread response, and the best seen: the ring fills against it.
const speed = atom({ plugin: 'hanahira-claude-ui', key: 'speed' } as const, { tps: null as number | null, peak: 0 })
// How often the live speed is taken while a response streams, in ms. It is not drawn then: the
// turn's beat (BEAT_MS) shows the latest reading with the clock, so the band redraws once a beat.
const LIVE_SPEED_MS = 150
// The turn's beat, in ms: every figure on the band updates on it, straight, with no motion.
const BEAT_MS = 500
// The live speed is the rate over this last stretch of the stream, in ms: short, so the figure
// follows the stream within a moment, and long enough to smooth over a single burst.
const LIVE_WINDOW_MS = 800
// A live speed sets the peak only once it has been held this long, in ms.
const PEAK_HOLD_MS = 1000
const usage = atom({ plugin: 'hanahira-claude-ui', key: 'usage' } as const, NO_USAGE)
// The weeks counted for one model alone (Fable), which the engine does not hand to a plugin:
// read from the account's usage answer, and when (`at`, ms; 0 before the first try).
// `readAt`: when the list was last read from the account (ms; 0: never, or by an older version).
const scoped = atom({ plugin: 'hanahira-claude-ui', key: 'scoped' } as const, { at: 0, readAt: 0, limits: [] as Usage['limits'] })
// A per-model week is shown for this long after it was read; past that, or past its own reset,
// a failed request leaves no reading rather than an old one drawn as current.
const SCOPED_STALE_MS = 30 * 60_000
/** The stored per-model weeks still worth showing at `now`. */
export const freshScoped = (last: { readAt?: number; limits?: Usage['limits'] } | null | undefined, now: number): Usage['limits'] =>
  Math.abs(now - (typeof last?.readAt === 'number' ? last.readAt : 0)) >= SCOPED_STALE_MS
    ? []
    : (Array.isArray(last?.limits) ? last.limits : []).filter(l => !!l && typeof l.kind === 'string' && !(typeof l.resetsAt === 'string' && Date.parse(l.resetsAt) < now))
// How often that answer is asked for at most, in ms: once a minute, so the per-model week keeps
// up with the work; after a refused or failed request, SCOPED_BACKOFF_MS (the engine's own pace
// for its panel) before the next.
const SCOPED_MS = 60_000
const SCOPED_BACKOFF_MS = 300_000
// How often a running turn re-reads the engine's own figures (limits, context, spend), in ms.
// The engine raises `session.measure` after a turn and when a window moves a whole point; on a
// long turn that leaves the band behind, and the plain `$.session.usage()` call costs nothing.
const USAGE_MS = 10_000
const USAGE_URL = 'https://api.anthropic.com/api/oauth/usage'
/**
 * Asks the account for its usage, at most once every SCOPED_MS, and keeps the per-model weeks.
 * The session's credential never reaches this code: `$.session.authorize()` gives a handle and
 * the host sets the header itself, for Anthropic's own host alone. With no subscription login
 * (an API key, a gateway) or a refused request, the last reading stays and nothing is guessed.
 */
let scopedBusy = false
const refreshScoped = async ($: EngineInterface) => {
  // One request at a time: three callers can pass the `at` check before the first write lands.
  if (scopedBusy) return
  scopedBusy = true
  try {
    await askScoped($)
  } finally {
    scopedBusy = false
  }
}
/** The same once the event at hand is over: `/clear`, a chat's start and a measure do not wait for the network. */
const scopedSoon = ($: EngineInterface) => $.clock.after(1, () => void refreshScoped($).catch(() => undefined))
const askScoped = async ($: EngineInterface) => {
  const [now, last] = await Promise.all([$.clock.now(), read($, scoped)])
  // `at` is when the next request may go: SCOPED_MS after a good answer, longer after a bad one.
  // An `at` further ahead than any wait this code sets means the clock stepped back: ask now.
  const at = last?.at ?? 0
  if (now < at && at - now <= SCOPED_BACKOFF_MS) return
  const keep = freshScoped(last, now)
  const readAt = typeof last?.readAt === 'number' ? last.readAt : 0
  // Marked as tried first, so a failure waits its turn too instead of asking on every beat.
  await update($, scoped, () => ({ at: now + SCOPED_BACKOFF_MS, readAt, limits: keep }))
  try {
    const auth = await $.session.authorize()
    if (auth?.kind !== 'bearer') return
    const res = await $.http.fetch(USAGE_URL, { auth: auth.handle, headers: { 'anthropic-beta': 'oauth-2025-04-20', accept: 'application/json' } })
    if (!res.ok) return void $.ui.log(`account usage: HTTP ${res.status}`, { to: 'debug' })
    const limits = scopedLimits(res.text)
    // The same reading keeps the stored list, so the band is not redrawn for nothing.
    await update($, scoped, () => ({ at: now + SCOPED_MS, readAt: now, limits: sameLimits(limits, keep) ? keep : limits }))
  } catch (err) {
    $.ui.log(`account usage: ${err instanceof Error ? err.message : String(err)}`, { to: 'debug' })
  }
}

/** Two lists of limits read the same: no redraw is owed. */
export const sameLimits = (a: Usage['limits'], b: Usage['limits']) =>
  Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((l, i) => l?.kind === b[i]?.kind && l?.percentUsed === b[i]?.percentUsed && l?.resetsAt === b[i]?.resetsAt)

// The compaction window (`rawMaxTokens` of a summary breakdown, counted locally). The person can
// change it mid-session (/autocompact, /config) and the plain usage call does not carry it, so it is
// asked for at most every COMPACT_MS, and at once (`force`) after a turn or a change of setting.
let compactWindow: number | null = null
let compactAskedAt = -Infinity
const COMPACT_MS = 10_000
/** Reads the compaction window again; true when it changed. */
export const learnCompact = async ($: EngineInterface, force = false) => {
  const now = await $.clock.now()
  if (!force && now - compactAskedAt < COMPACT_MS) return false
  compactAskedAt = now
  const raw = (await $.session.usage({ breakdown: 'summary' }).catch(() => null))?.context?.breakdown?.rawMaxTokens
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0 || raw === compactWindow) return false
  compactWindow = raw
  return true
}
/** After a change of setting: the window read again, and the band's figures with it. */
const relearnCompact = async ($: EngineInterface) => {
  if (!(await learnCompact($, true))) return
  const fresh = await $.session.usage().catch(() => null)
  if (fresh) await update($, usage, () => toUsage(fresh))
}

/**
 * The engine's usage answer as the band keeps it. Any field can be missing (an older engine, a
 * session not bound yet): a missing figure is null and draws as a dash, never a throw or "NaN".
 */
export const toUsage = (f: unknown, compact: number | null = compactWindow): Usage => {
  const u = (f && typeof f === 'object' ? f : {}) as { cost?: { usd?: unknown } | null; context?: { percent?: unknown; tokens?: unknown; window?: unknown } | null; rateLimits?: unknown }
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
  const rows = Array.isArray(u.rateLimits) ? (u.rateLimits as { kind?: unknown; percentUsed?: unknown; resetsAt?: unknown }[]) : []
  // The window the app measures against is the compaction window when one is set below the
  // model's (a person's auto-compact setting): 225k of 400k reads 56%, not 23% of 1M.
  const model = num(u.context?.window)
  const tokens = num(u.context?.tokens)
  const window = compact !== null && compact > 0 && model !== null && compact < model ? compact : model
  const percent = window !== model && tokens !== null && window ? Math.round((tokens / window) * 100) : num(u.context?.percent)
  return {
    usd: num(u.cost?.usd),
    percent,
    tokens,
    window,
    limits: rows
      .filter(l => !!l && typeof l.kind === 'string' && num(l.percentUsed) !== null)
      .map(l => ({ kind: l.kind as string, percentUsed: l.percentUsed as number, ...(typeof l.resetsAt === 'string' ? { resetsAt: l.resetsAt } : {}) })),
  }
}

/**
 * The engine's figures as they stand now, into the band's own: asked for while a turn runs
 * (USAGE_MS), since the engine raises `session.measure` only after a turn or a whole point.
 * An unchanged reading stores nothing, so nothing is redrawn; then the per-model weeks, at
 * their own pace.
 */
const refreshUsage = async ($: EngineInterface) => {
  await learnCompact($)
  const fresh = await $.session.usage().catch(() => null)
  if (!fresh) return
  const next = toUsage(fresh)
  const old = await read($, usage)
  const same = old && old.usd === next.usd && old.percent === next.percent && old.tokens === next.tokens && old.window === next.window && sameLimits(next.limits, Array.isArray(old.limits) ? old.limits : [])
  if (!same) await update($, usage, () => next)
  if (next.limits.some(l => l.kind === 'seven_day')) scopedSoon($)
}
// The model the main thread last answered with, as the API reported it.
const model = atom({ plugin: 'hanahira-claude-ui', key: 'model' } as const, null as string | null)

const stats = atom({ plugin: 'hanahira-claude-ui', key: 'stats' } as const, EMPTY)
/** A stored value is whatever an earlier version or a reload left behind: never trust its shape. */
export const asList = (v: unknown): Agent[] =>
  Array.isArray(v) ? (v as Agent[]).filter(a => !!a && typeof a === 'object' && typeof a.id === 'string') : []
const agents = atom({ plugin: 'hanahira-claude-ui', key: 'agents' } as const, [] as Agent[])

// Hanahira Claude UI mode, shown after the speed: on while its skills are at work.
const skill = atom({ plugin: 'hanahira-claude-ui', key: 'skill' } as const, { on: false, loaded: [] } as Skill)
// How the latest main turn ended; none before the first one ends, and none while one runs.
const outcome = atom({ plugin: 'hanahira-claude-ui', key: 'outcome' } as const, null as Outcome | null)
const efforts = new Map<string, string>()

const tick = atom({ plugin: 'hanahira-claude-ui', key: 'tick' } as const, 0)
// The settings page's own signal: the band's `tick` beats every second while Claude works, and a
// page redrawn under the person's scrolling jumps.
const counted = atom({ plugin: 'hanahira-claude-ui', key: 'counted' } as const, 0)

const runMs = atom({ plugin: 'hanahira-claude-ui', key: 'runMs' } as const, 0)
const seconds = atom({ plugin: 'hanahira-claude-ui', key: 'seconds' } as const, null)
const info = atom({ plugin: 'hanahira-claude-ui', key: 'info' } as const, null)

// Look and feel: edit these.
const THEME = {
  // Claude: one clay accent on warm paper and charcoal (palette in chat.ts, look in hud.ts).
  working: HUE.clay, // the state chip (and, without pictures, the dot) while Claude works
  done: HUE.moss, // both once the turn is done
  warm: HUE.clay, // the context meter and the limit meters at rest
  fallbackTitle: 'Hanahira',
  listAgents: 6, // cards on the strip (agents and background commands): running first, then the latest finished
  keepFinishedMs: 3000, // a finished agent's card stays this long (to show the check), then goes
  stripGap: 10, // room under the agent strip, in px: keeps it off the band
}

// A limit's colour says how near it is: calm clay, sand from 60%, brick from 85%.
export const ringColor = (percent: number) => (percent >= 85 ? HUE.brick : percent >= 60 ? HUE.sand : THEME.warm)

export const limitLabel = (kind: string): string => {
  // A model's own week standing alone (no all-models week beside it) is named, not shown as its key.
  const m = kind.startsWith('seven_day_') && kind.length > 10 ? kind.slice(10).replace(/_/g, ' ') : null
  return m ? `7-day ${m} limit` : kind === 'five_hour' ? '5-hour limit' : kind === 'seven_day' ? '7-day limit' : kind === 'spend_limit' ? 'spend limit' : kind
}

/** What is left of the context window: the tokens when known, else the share. */
export const contextLeft = (tokens: number | null, window: number | null, percent: number | null) =>
  tokens !== null && window !== null && Number.isFinite(window - tokens)
    ? `${fmtTokens(Math.max(0, window - tokens))} left`
    : percent !== null && Number.isFinite(percent)
      ? `${share(percent)}% left`
      : null

/**
 * The characters one stream piece adds to the speed reading, or null for a piece that is not
 * text, thinking or tool input. A piece without its string (a thinking delta the model sends
 * with no text, as Mythos can) adds 0: reading `.length` on it threw, and the throw ended the
 * band's handler before the response's tokens, spend, limits and agents were counted.
 */
export const streamChars = (c: { kind: string; text?: unknown; json?: unknown }) => {
  if (c.kind !== 'text' && c.kind !== 'thinking' && c.kind !== 'input') return null
  const s = c.kind === 'input' ? c.json : c.text
  return typeof s === 'string' ? s.length : 0
}

/** The share left of 100, from 0 to 100 whatever the engine reports. */
const share = (percentUsed: number) => Math.min(100, Math.max(0, 100 - Math.round(percentUsed)))

/** The limit's name on the compact band, where every character costs room on one line. */
/** A weekly limit kept for one model alone (`seven_day_fable`): that model's name, else null. */
export const weeklyModel = (kind: string) => (kind.startsWith('seven_day_') && kind.length > 10 ? kind.slice(10).replace(/_/g, ' ') : null)

/**
 * The weeks counted for one model alone, from the account's usage answer (the body of
 * `/api/oauth/usage`, the engine's own source for its usage panel): each `weekly_scoped` row
 * of `limits` as a limit of the band's, its kind `seven_day_<model>`. Anything else in the
 * body, or a body that is not that answer, gives none: never a guessed figure.
 */
export const scopedLimits = (body: string): Usage['limits'] => {
  let rows: unknown
  try {
    rows = (JSON.parse(body) as { limits?: unknown } | null)?.limits
  } catch {
    return []
  }
  if (!Array.isArray(rows)) return []
  const out: Usage['limits'] = []
  for (const row of rows as { kind?: unknown; percent?: unknown; resets_at?: unknown; scope?: { model?: { display_name?: unknown } } }[]) {
    const name = row?.scope?.model?.display_name
    if (row?.kind !== 'weekly_scoped' || typeof name !== 'string' || typeof row.percent !== 'number' || !Number.isFinite(row.percent)) continue
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
    if (!slug || out.some(l => l.kind === `seven_day_${slug}`)) continue
    // The reset is an ISO time, or seconds since the epoch.
    // Seconds or milliseconds since the epoch, or an ISO time; anything else is no reset time.
    const ms = typeof row.resets_at === 'number' ? (row.resets_at > 1e11 ? row.resets_at : row.resets_at * 1000) : typeof row.resets_at === 'string' ? Date.parse(row.resets_at) : NaN
    const at = Number.isFinite(ms) && Math.abs(ms) < 8.64e15 ? new Date(ms).toISOString() : undefined
    out.push({ kind: `seven_day_${slug}`, percentUsed: Math.max(0, Math.round(row.percent * 10) / 10), ...(at ? { resetsAt: at } : {}) })
  }
  return out
}

export const shortLimitLabel = (kind: string) =>
  kind === 'five_hour' ? '5h limit' : kind === 'seven_day' ? '7d limit' : kind.startsWith('seven_day_') && kind.length > 10 ? `7d ${kind.slice(10).replace(/_/g, ' ')}` : limitLabel(kind)

const short = (tool: string) => tool.replace(/^mcp__.*__/, '')



// A second beat while an agent runs: it can outlive the turn that started it.
let agentTicker: { cancel: () => void } | null = null
// True while a turn's own beat runs: it redraws the band every second already, so the agents'
// beat then only looks at the engine's list, and the band is not redrawn twice a second.
let turnBeat = false
// The main turn's clock: when it started (0: none), the beat that moves it, and whether it runs on
// after the turn ended because an agent or background command it started still works.
let startedAt = 0
let ticker: { cancel: () => void } | null = null
let trailing = false

// The clock stops: the beat ends, and the time shown and added to the run time is `ranMs` (the
// engine's own length of the turn) or, without it, from the turn's start to now. None after a
// reload mid-turn, when startedAt is 0 and the span would be epoch seconds.
const stopTurnClock = async ($: EngineInterface, ranMs: number | null = null) => {
  ticker?.cancel()
  ticker = null
  turnBeat = false
  trailing = false
  // Taken before the first await: a turn that starts while this waits sets its own start, which
  // must not be read here as this turn's.
  const began = startedAt
  const ran = ranMs ?? (began > 0 ? (await $.clock.now()) - began : null)
  if (ran !== null) {
    await update($, seconds, () => Math.round(ran / 1000))
    await update($, runMs, t => (t ?? 0) + ran)
  }
  // Cleared after the figures are written (the band reads the stored seconds once it is 0), and
  // only if it is still this turn's: a turn that began meanwhile keeps its own start.
  if (startedAt === began) startedAt = 0
  await update($, tick, n => (n ?? 0) + 1)
}

// The octopus's rest starts now (`idleSince`). Nothing redraws an idle band, so a redraw is asked for
// when the octopus is due to fall asleep.
const SLEEP_AFTER_MS = 90_000
let idleSince = 0
// While idle, a limit's time to reset still runs: one redraw a minute until Claude works again.
const countDown = ($: EngineInterface, mine: number) => {
  $.clock.after(60_000, () => void (async () => {
    if (mine !== idleSince || turnBeat) return
    const now = await $.clock.now()
    if (!(await read($, usage)).limits.some(l => typeof l.resetsAt === 'string' && Date.parse(l.resetsAt) > now - 60_000)) return
    await update($, tick, n => (n ?? 0) + 1)
    countDown($, mine)
  })().catch(() => undefined))
}
const startRest = async ($: EngineInterface) => {
  idleSince = await $.clock.now()
  redrawAfter($, SLEEP_AFTER_MS + 200)
  countDown($, idleSince)
  // The theme's scene holds still from then too, and costs nothing until Claude works again.
  const mine = idleSince
  $.clock.after(SLEEP_AFTER_MS, () => {
    if (worn && look.rest && mine === idleSince && !turnBeat) void update($, stir, now => (now === 'calm' ? 'still' : now)).catch(() => undefined)
  })
}
const wakeScene = async ($: EngineInterface) => {
  if ((await read($, stir)) === 'still') await update($, stir, () => 'calm')
}
/** One redraw, `ms` from now: for a change that only time brings. */
const redrawAfter = ($: EngineInterface, ms: number) => $.clock.after(ms, () => void update($, tick, n => (n ?? 0) + 1).catch(() => undefined))

/**
 * The band's own bookkeeping, run so that its failure is the band's alone: the engine skips a
 * hook that throws, and everything that hook still had to count is lost with it (a thinking
 * piece with no text once cost every figure of the turn that way). Never wrapped around
 * `next(e)`: an error from the engine or the user's action is theirs and passes through.
 */
const quiet = async (f: () => unknown) => {
  try {
    await f()
  } catch {
    // the band's own; nothing of the user's depends on it
  }
}
const str = (v: unknown) => (typeof v === 'string' ? v : '')
// One of Hanahira Claude UI's skills loaded: the mode is on, and the part is named. At the top
// of the file, as the engine lets `$` be handed only to a function declared here.
const loadPart = ($: EngineInterface, part: string) =>
  update($, skill, v => {
    const now = asSkill(v)
    return { ...now, on: true, loaded: now.loaded.includes(part) ? now.loaded : [...now.loaded, part] }
  })

// The person's last switch was `off`: it holds until they write again, so a skill loading
// (to say "off", or later) switches nothing back on.
let switchedOff = false
// The saved level this chat began ON at. No row of the transcript tells of it, so it is kept with
// the conversation: without it a chat resumed later, or a band reloaded midway, would read OFF.
// Switched off, it is gone from there too: a press whose command never becomes a row stays pressed.
const BEGUN = { plugin: 'hanahira-claude-ui', key: 'begun' } as const
// The version it stood at when another chat took over: until the engine brings that chat's own
// back (or a new one is written), what stands there is the last chat's. In `$.state`, for a reload.
const LEFT = { plugin: 'hanahira-claude-ui', key: 'begunLeft' } as const
const begunVersion = async ($: EngineInterface) => (await $.state.get(BEGUN)).version
const begunAt = async ($: EngineInterface): Promise<Level | null> => {
  const { value, version } = await $.state.get(BEGUN)
  return version === (await $.state.get(LEFT)).value ? null : (asLevel(value) ?? null)
}
/** The person switched the mode off: this chat no longer goes on from the level it began at. */
const endBegun = async ($: EngineInterface) => {
  if ((await $.state.get(BEGUN)).value) await $.state.set(BEGUN, null, { lasts: 'transcript' })
}
/** Takes the last chat's level away once this one has had a turn: its own would be back by then. */
const dropBegun = async ($: EngineInterface) => {
  const left = (await $.state.get(LEFT)).value
  if (typeof left !== 'number') return
  const { value, version } = await $.state.get(BEGUN)
  if (value && version === left) await $.state.set(BEGUN, null, { ifVersion: version })
  await $.state.set(LEFT, null)
}
/** The mode, read again from the transcript: it outlives a reload, and a skill load whose event another plugin kept from this one. */
const reconcileMode = async ($: EngineInterface, turnEnded = false) => {
  const rows = await $.session.messages().catch(() => null)
  // The engine hands over its newest 4096 rows: once the window is full, the switch may have left
  // it, so the mode kept so far is where the reading starts.
  // After a compaction the switch has left the history too: the mode kept so far is the start.
  if (!Array.isArray(rows)) return
  const all = rows as readonly ModeRow[]
  // Only what follows the newest summary is read: anything before it is history the summary replaced.
  const found = summaryNoted(all)
  const after = found ? all.slice(found.at + 1) : all
  // The chat began at the saved level and was not switched off since: that is where reading starts.
  // After a summary its note says how the mode stood.
  const began = found ? null : await begunAt($).catch(() => null)
  if (turnEnded) await quiet(() => dropBegun($))
  await update($, skill, v => {
    const now = asSkill(v)
    const start: Skill = began && !now.on && !switchedOff ? { on: true, loaded: [], level: began } : now
    const m = found || all.length >= 4096 || began ? modeFrom(after, start, switchedOff) : modeFrom(after)
    // A press whose command still waits for the session to be idle is in no row yet: it holds
    // until its row is read back.
    // Only rows written since the press count: an older press of the same level is history.
    // A full window has shifted, so its newest rows stand in for them.
    if (pendingPress) {
      const to = pendingPress
      const since = all.length >= 4096 ? all.slice(-PRESS_TAIL) : all.slice(Math.min(pressFrom, all.length))
      if (since.some(r => r?.role === 'user' && typeof r.text === 'string' && isPress(r.text, to))) pendingPress = null
      // A press whose command never arrives (taken off the queue) stops holding after a few turns.
      else if (turnEnded && ++pressTurns > PRESS_TURNS) pendingPress = null
      else return pendingPress === 'off' ? { on: false, loaded: [] } : { ...m, on: true, level: pendingPress }
    }
    // A level picked before is in no row the transcript reads back.
    return m.on && !m.level && now.level ? { ...m, level: now.level } : m
  })
}

// Whose settings these are. People who share a machine, or its one login on a server, share this store,
// and the engine tells a plugin nobody's account (`$.session.identity()` is refused). Desktop names the
// account to each session it starts, so what is kept goes by a mark made from that. A session that has
// none, as in a terminal, uses the one place older versions kept for everybody.
const SHARED = { theme: 'theme:undefined', look: 'look:undefined', levels: 'defaultLevels' } as const
const personTag = async ($: EngineInterface): Promise<string | null> => {
  const account = await quietly(() => $.env.get('CLAUDE_CODE_ACCOUNT_UUID'))
  return account ? tagOf(account) : null
}
const quietly = async <T,>(f: () => Promise<T>): Promise<T | undefined> => {
  try {
    return await f()
  } catch {
    return undefined
  }
}
const keyFor = (what: keyof typeof SHARED, tag: string | null) => (tag ? `${what}:${tag}` : SHARED[what])
/** What everybody shared before goes to the first account that comes for it, and to no other. */
const isHeir = async ($: EngineInterface, tag: string) => {
  if (!(await $.store.get('heir'))) await $.store.set('heir', tag, { ifVersion: 0 })
  return (await $.store.get('heir')) === tag
}
const keptFor = async ($: EngineInterface, what: 'theme' | 'look') => {
  const tag = await personTag($)
  const own = await $.store.get(keyFor(what, tag))
  if (own !== undefined || !tag) return own
  const shared = await $.store.get(SHARED[what])
  return shared !== undefined && (await isHeir($, tag)) ? shared : undefined
}

// The level the person saved for new chats (the band's Save), one per project: the plugin's own
// store maps each project root to its level, so each project opens the way it was saved.
const projectRoot = async ($: EngineInterface): Promise<string> => {
  try {
    return String(await $.session.root())
  } catch {
    return ''
  }
}
/** The saved levels and the version they stand at; none from an engine that keeps no versions. */
const readLevels = async ($: EngineInterface, key: string): Promise<{ levels: Record<string, unknown> | null; version: number | null }> => {
  const isMap = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
  const r: unknown = await $.store.get(key, { isVersioned: true })
  if (isMap(r) && typeof r.version === 'number') return { levels: isMap(r.value) ? r.value : null, version: r.version }
  return { levels: isMap(r) ? r : null, version: null }
}
/** Writes the levels unless another session wrote them since they were read; false when one did. */
const writeLevels = async ($: EngineInterface, key: string, levels: Record<string, unknown>, version: number | null): Promise<boolean> => {
  if (version !== null) return (await $.store.set(key, levels, { ifVersion: version })).isSet
  await $.store.set(key, levels)
  return true
}
/** The level this person saved for this project, `off` when none was or the store cannot be read. */
export const savedLevel = async ($: EngineInterface): Promise<Level | 'off'> => {
  try {
    const root = await projectRoot($)
    const tag = await personTag($)
    if (tag) {
      const own = (await readLevels($, keyFor('levels', tag))).levels
      if (own && root in own) return asLevel(own[root]) ?? 'off'
      if (!(await isHeir($, tag))) return 'off'
    }
    const { levels, version } = await readLevels($, SHARED.levels)
    if (levels) return asLevel(levels[root]) ?? 'off'
    // Saved before levels were kept per project (one level for every chat): it becomes the level of
    // the project it is first read in, once.
    const old = asLevel(await $.store.get('defaultLevel'))
    if (!old) return 'off'
    if (await writeLevels($, SHARED.levels, { [root]: old }, version)) await $.store.delete('defaultLevel')
    return old
  } catch {
    return 'off'
  }
}
// How the person wants their theme to behave, kept beside it by their account; told to the drawings by the atom.
const LOOK: Look = { scene: true, fps: 12, react: true, rest: true, off: [], shapes: true }
const asLook = (v: unknown): Look => {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Look>
  const on = (k: 'scene' | 'react' | 'rest' | 'shapes') => (typeof o[k] === 'boolean' ? o[k] : LOOK[k])
  return { scene: on('scene'), fps: ([12, 30, 60, 120, 0] as const).find(f => f === o.fps) ?? LOOK.fps, react: on('react'), rest: on('rest'), off: SCENE_IDS.filter(id => Array.isArray(o.off) && o.off.includes(id)), shapes: on('shapes') }
}
const lookAtom = atom({ plugin: 'hanahira-claude-ui', key: 'look' } as const, LOOK)
let look = LOOK
const lookNow = async ($: EngineInterface): Promise<Look> => asLook(await quietly(() => keptFor($, 'look')))
const setLook = async ($: EngineInterface, to: Look) => {
  look = to
  await update($, lookAtom, () => to)
}
// The theme this copy of the plugin set; the engine takes it back when the plugin is loaded again.
let worn: string | null = null
let wornAs = ''
/** Whether the worn theme's scene and messages answer as Claude writes: they do it with what falls and flies. */
const isLively = () => worn !== null && look.react && !look.off.includes(worn)
const wearing = (id: string | null) => `${id} ${look.scene} ${look.shapes}`
const putOn = async ($: EngineInterface, id: string | null) => {
  const theme = THEMES.find(t => t.id === id)
  if (theme) {
    // No blur: over a moving scene it took four fifths of the work, a whole processor core without a strong graphics card.
    const parts = { colors: theme.colors, ...(look.scene ? { backdrop: { scene: theme.id, glass: { blur: 0, opacity: 0.55 } } } : {}) }
    // An app that knows no `style` refuses the whole theme: it gets the rest.
    await (look.shapes ? $.theme.set({ ...parts, style: STYLES[theme.id] }).catch(() => $.theme.set(parts)) : $.theme.set(parts))
  }
  else await $.theme.clear()
  worn = theme?.id ?? null
  wornAs = wearing(worn)
}
/** The person's theme, null for Claude's own, and whether their account is known. */
const themeNow = async ($: EngineInterface): Promise<{ id: string | null; known: boolean }> => {
  const saved = await quietly(() => keptFor($, 'theme'))
  return { id: THEMES.find(t => t.id === saved)?.id ?? null, known: (await personTag($)) !== null }
}
/** Has this session wear the theme its person picked, here or in another session. Another plugin's is left alone. */
const wearTheme = async ($: EngineInterface) => {
  const { id } = await themeNow($)
  const kept = await lookNow($)
  if (JSON.stringify(kept) !== JSON.stringify(look)) await setLook($, kept)
  if (id !== worn || (id && wearing(id) !== wornAs)) await putOn($, id)
}
const stir = atom({ plugin: 'hanahira-claude-ui', key: 'stir' } as const, 'calm' as Stir)
let stirred = 0
/** Claude writes code or words: the scene stirs, each in its own way, until four seconds after the last of it. Code goes before words. */
const stirScene = async ($: EngineInterface, to: 'busy' | 'say') => {
  stirred++
  const now = await read($, stir)
  if (now !== to && now !== 'busy') await update($, stir, () => to)
}
const settleScene = ($: EngineInterface) => {
  const mine = stirred
  const then = (ms: number, next: (now: Stir) => Stir, after?: () => void) =>
    $.clock.after(ms, () => {
      if (mine === stirred) void update($, stir, next).then(after).catch(() => undefined)
    })
  then(4000, now => (now === 'busy' ? 'ebb' : 'hush'), () => void then(2600, () => 'calm'))
}
// The scene last drawn: a redraw for any other reason hands back the same picture, or it would start again.
let drawnScene: { scene: string; stir: Stir; fps: number; hasLoose: boolean; svg: string | null } = { scene: '', stir: 'calm', fps: 0, hasLoose: true, svg: null }
// How long the scene has moved, in seconds, as last drawn at `drawn`: it goes on from where it stood still.
let sceneTime = { at: 0, drawn: 0 }
// When words of a reply last came in, and what each message arrived with: null for one that was there before.
let spokenAt = -Infinity
const arrivals = new Map<string, string | null>()
// Goes up when an arrival has played: read only by a message still showing one, so no other is drawn again.
const landed = atom({ plugin: 'hanahira-claude-ui', key: 'landed' } as const, 0)
const pickTheme = async ($: EngineInterface, id: string | null) => {
  // Claude's own look is a choice too, kept as one.
  await $.store.set(keyFor('theme', await personTag($)), id ?? 'own')
  await putOn($, id)
  // A theme just picked is seen moving, however long nobody was at work.
  await quiet(async () => (await wakeScene($), await startRest($)))
  await update($, counted, n => (n ?? 0) + 1)
}
/** One of the theme's effects changed on the settings page: worn at once, and kept for the account. */
const pickLook = async ($: EngineInterface, change: Partial<Look>) => {
  // Read again first: another session may have changed an effect since this one last looked.
  const to = asLook({ ...(await lookNow($)), ...change })
  await $.store.set(keyFor('look', await personTag($)), to)
  await setLook($, to)
  if (worn && wearing(worn) !== wornAs) await putOn($, worn)
  // Seen moving at once, as with a theme just picked.
  await quiet(async () => (await wakeScene($), await startRest($)))
  await update($, counted, n => (n ?? 0) + 1)
}
// The saved level the model is still to be told, beside this chat's first prompt.
let pendingDefault: Level | null = null
/** A new chat (no rows yet) starts at the saved level, unless that is OFF. */
const applyDefault = async ($: EngineInterface) => {
  const rows = await $.session.messages().catch(() => null)
  if (!Array.isArray(rows) || rows.length > 0) return
  const level = await savedLevel($)
  if (level === 'off') return
  // Set again after a reload too: until the first prompt, the model has not been told.
  pendingDefault = level
  await quiet(() => $.state.set(BEGUN, level, { lasts: 'transcript' }))
  if (!asSkill(await read($, skill)).on) await update($, skill, v => ({ ...asSkill(v), on: true, level }))
}
/** A press on the band's level buttons: the mode set at once, and said to Claude as the person's command. */
// A press whose command has not reached the transcript yet (it waits for the session to be idle).
let pendingPress: Level | 'off' | null = null
// How many transcript rows there were at the press, and the turns ended since without its row.
let pressFrom = 0
let pressTurns = 0
// Turns a press holds without its row: the turn it was pressed in, then the one its command runs.
const PRESS_TURNS = 2
// Rows read for the press once the engine's 4096-row window is full and indexes shift.
const PRESS_TAIL = 50
const pressText = (to: Level | 'off') => `/Hanahira Claude UI ${to === 'full' ? 'on' : to}`
/**
 * The core skill's own command, run as the person would type it (`/<plugin>:hanahira-claude-ui
 * ultra`): the host refuses a prompt that starts with `/` from a plugin, and the skill's command
 * loads the skill itself with the word as its argument.
 */
export const runSkill = ($: EngineInterface, args: string) => $.command.run({ command: `${$.plugin.name}:hanahira-claude-ui`, args })
/** Whether a transcript row is the band's press of `to`, in either form it is written. */
const isPress = (text: string, to: Level | 'off') => {
  if (text.trim() === pressText(to)) return true
  const c = skillCommand(text)
  return !!c && c.part === 'core' && !c.status && (to === 'off' ? !c.on : c.on && (c.level ?? 'full') === to)
}
export const pressLevel = async ($: EngineInterface, to: Level | 'off') => {
  switchedOff = to === 'off'
  pendingDefault = null
  if (to === 'off') await quiet(() => endBegun($))
  const rows = await $.session.messages().catch(() => null)
  pressFrom = Array.isArray(rows) ? rows.length : 0
  pressTurns = 0
  pendingPress = to
  await update($, skill, v => (to === 'off' ? { on: false, loaded: [] } : { ...asSkill(v), on: true, level: to }))
  // A command that never goes out holds nothing back.
  await runSkill($, to === 'full' ? 'on' : to).catch(err => {
    pendingPress = null
    throw err
  })
}
/** The band's Save: the level showing now, or the one picked on the settings page, becomes where every new chat starts. */
export const saveDefault = async ($: EngineInterface, picked?: Level | 'off') => {
  const s = asSkill(await read($, skill))
  const value: Level | 'off' = picked ?? (s.on ? (s.level ?? 'full') : 'off')
  const root = await projectRoot($)
  const key = keyFor('levels', await personTag($))
  // Every project's level is one stored map: a failed read must not be written back as an empty
  // one, nor a level another session saves meanwhile be lost. So it is read again until it holds.
  for (let tries = 1; ; tries++) {
    const { levels, version } = await readLevels($, key)
    if (await writeLevels($, key, { ...levels, [root]: value }, version)) break
    if (tries >= 5) throw new Error('the saved levels kept changing; press Save again')
  }
  const where = root ? ` in ${root.split(/[\\/]/).filter(Boolean).pop() ?? root}` : ''
  $.ui.toast(value === 'off' ? `Hanahira Claude UI: new sessions${where} start OFF` : `Hanahira Claude UI: new sessions${where} start at ${LEVEL_LABEL[value]}`)
  await update($, tick, n => (n ?? 0) + 1)
  await update($, counted, n => (n ?? 0) + 1)
}
const LEVEL_LABEL: Record<Level | 'off', string> = { off: 'OFF', lite: 'LITE', full: 'FULL', ultra: 'ULTRA' }
// The words on the level buttons: sentence case.
const LEVEL_WORD: Record<Level | 'off', string> = { off: 'Off', lite: 'Lite', full: 'Full', ultra: 'Ultra' }

// The summary last given a note, so one compaction gets one note. Kept with the conversation: a note
// appended is no row of `messages()`, so after a reload nothing else would tell.
const NOTED = { plugin: 'hanahira-claude-ui', key: 'noted' } as const
/**
 * The fallback for a compaction this plugin's hook never saw: while the mode is ON and the
 * newest summary has no note after it, the note is appended, to ride the next request.
 */
const noteAfterSummary = async ($: EngineInterface) => {
  const s = asSkill(await read($, skill))
  if (!s.on || switchedOff) return
  const rows = (await $.session.messages().catch(() => null)) as readonly (ModeRow & { uuid?: string })[] | null
  if (!Array.isArray(rows)) return
  const found = summaryNoted(rows)
  if (!found) return
  const { uuid, text = '' } = rows[found.at]!
  const key = uuid ?? `${text.length}:${text.slice(-200)}`
  if ((await $.state.get(NOTED)).value === key) return
  // Marked only once a note is there: a failed append is tried again on the next prompt.
  if (!found.noted) await $.session.append({ message: { type: 'user', content: [{ type: 'text', text: modeNote(s) }] } })
  await $.state.set(NOTED, key, { lasts: 'transcript' })
}

// The folder and its branch. Read again after every turn: a turn can switch the branch.
const locate = async ($: EngineInterface) => {
  const cwd = await $.session.cwd()
  const git = async (...args: string[]) => {
    const r = await $.process.run(['git', ...args], { cwd }).catch(() => null)
    return r?.exitCode === 0 ? r.stdout.trim() || null : null
  }
  // The branch by name, in a repository with no commit yet too; with none checked out, the commit.
  const branch = (await git('symbolic-ref', '--short', '-q', 'HEAD')) ?? (await git('rev-parse', '--short', 'HEAD'))
  const value: Info = { name: base(cwd), branch }
  await update($, info, old => (old?.name === value.name && old?.branch === value.branch ? old : value))
}

// A card whose agent ended without a turn.complete of its own (stopped from the tasks list,
// say) would read "running" for good and keep the beat going: the engine's list settles it.
// When each running agent was first found missing from the engine's list (ms).
const unlisted = new Map<string, number>()
// Missing for this long, on a later look, is ended. By time, not by count: two looks a moment
// apart (the beat's and a turn's end) are one look, and must not end an agent between its turns.
const UNLISTED_MS = 4000

// The cards kept: every running one, whatever its age, and the latest finished ones up to 12 in
// all. A plain cap of the last 12 dropped a long agent's card while it still ran, once twelve
// newer agents or commands had started after it.
export const keepCards = (list: Agent[], max = 12): Agent[] => {
  const finishedRoom = Math.max(0, max - list.filter(a => a.status === 'running').length)
  const finished = list.filter(a => a.status !== 'running')
  const keepFinished = new Set(finished.slice(Math.max(0, finished.length - finishedRoom)))
  return list.filter(a => a.status === 'running' || keepFinished.has(a))
}

const reconcileAgents = async ($: EngineInterface) => {
  const list = asList(await read($, agents))
  const live = list.some(a => a.status === 'running') ? await $.agent.list().catch(() => null) : null
  if (live) {
    const byId = new Map(live.map(a => [a.id, a.status]))
    const now = await $.clock.now()
    // Missing from the list counts as ended only on the second look in a row: one list taken
    // between two of an agent's turns must not end a card whose agent still works.
    for (const a of list) if (a.status === 'running' && a.kind !== 'shell') {
      if (byId.has(a.id)) unlisted.delete(a.id)
      else if (!unlisted.has(a.id)) unlisted.set(a.id, now)
    }
    // A card no longer running has no entry to keep: a revived agent starts its count afresh.
    const running = new Set(list.filter(a => a.status === 'running').map(a => a.id))
    for (const id of [...unlisted.keys()]) if (!running.has(id)) unlisted.delete(id)
    const settled = (s: string | undefined, id: string): Agent['status'] | null =>
      s === undefined ? (unlisted.has(id) && now - unlisted.get(id)! >= UNLISTED_MS ? 'done' : null) : s === 'completed' ? 'done' : s === 'failed' ? 'error' : s === 'killed' ? 'stopped' : null
    let changed = false
    await update($, agents, l =>
      asList(l).map(a => {
        // A background command is no agent: the engine's agent list never names it, so only its
        // notification settles it (prompt.submit).
        const status = a.status === 'running' && a.kind !== 'shell' ? settled(byId.get(a.id), a.id) : null
        if (status) changed = true
        return status ? { ...a, status, endedAt: now } : a
      }),
    )
    // A card settled here leaves like any other: one redraw once its stay is over.
    if (changed) redrawAfter($, THEME.keepFinishedMs + 300)
  }
  await restAgentBeat($)
}

// Running cards settled by something other than their own notification: `pick` names how each
// one ended, or null to leave it running. One redraw once their stay is over, and the beat rests.
const settleCards = async ($: EngineInterface, pick: (a: Agent) => Agent['status'] | null) => {
  if (!asList(await read($, agents)).some(a => a.status === 'running' && pick(a))) return
  const now = await $.clock.now()
  await update($, agents, l =>
    asList(l).map(a => {
      const status = a.status === 'running' ? pick(a) : null
      return status ? { ...a, status, endedAt: now } : a
    }),
  )
  redrawAfter($, THEME.keepFinishedMs + 300)
  await restAgentBeat($)
}

// A background command's card has no engine list to settle it, and a command stopped from the
// app's task list sends its notification only with the next prompt: so the host is asked how each
// running command stands, by its output file (`<session>/tasks/<id>.output`, the command's stdout).
// The engine closes that file with a line naming the end: `[exited with code N]` or `[killed]`.
// By the cards' own ids, in any session's folder: a command started before a `/clear` keeps the
// folder of the session it was started in. Who still holds a file is asked last, so a command that
// ends meanwhile is never read as held by nobody while it ran.
// Linux with GNU find only (/proc, -lname): elsewhere the probe says nothing, and the notification
// settles the card.
const SHELL_PROBE =
  '[ -d /proc/self/fd ] && find /proc/self -maxdepth 0 -lname x -printf x >/dev/null 2>&1 || exit 0; ' +
  'for id in "$@"; do for f in "${TMPDIR:-/tmp}"/claude-*/*/*/tasks/"$id".output; do [ -f "$f" ] || continue; ' +
  'case "$(tail -n 1 "$f" | tail -c 64)" in "[killed]") echo "K $f";; "[exited with code 0]") echo "D $f";; "[exited with code "*) echo "X $f";; *) echo "F $f";; esac; done; done; ' +
  'find /proc/[0-9]*/fd -maxdepth 1 \\( -lname "*/tasks/*.output" -o -lname "*/tasks/*.output (deleted)" \\) -printf "H %l\\n" 2>/dev/null | sort -u; echo OK'

// When each running command was first found with nobody at its output file and no end named (ms).
const shellGone = new Map<string, number>()
const reconcileShells = async ($: EngineInterface) => {
  const shells = async () => asList(await read($, agents)).filter(a => a.status === 'running' && a.kind === 'shell')
  const asked = await shells()
  if (!asked.length) return
  const out = await $.process.run(['sh', '-c', SHELL_PROBE, 'sh', ...asked.map(a => a.id)]).catch(() => null)
  const seen = out?.exitCode === 0 ? shellFates(out.stdout) : null
  if (!seen) return
  const now = await $.clock.now()
  for (const id of [...shellGone.keys()]) if (!asked.some(a => a.id === id)) shellGone.delete(id)
  // Held by nobody and no end named (the engine restarted, the temp folder was cleaned, an older
  // engine that writes no closing line): so on two looks apart, it has ended.
  for (const { id } of asked) {
    if (seen.held.has(id) || seen.ended.has(id)) shellGone.delete(id)
    else if (!shellGone.has(id)) shellGone.set(id, now)
  }
  const lost = (id: string) => (shellGone.has(id) && now - shellGone.get(id)! >= UNLISTED_MS ? (seen.files.has(id) ? 'done' : 'stopped') : null)
  await settleCards($, a => (a.kind === 'shell' && asked.some(x => x.id === a.id) ? (seen.ended.get(a.id) ?? lost(a.id)) : null))
}

// Nothing running any more: the beat stops. Every path that settles a card ends here, so the
// beat never outlives the last running card (a background command settled by its notification).
const restAgentBeat = async ($: EngineInterface) => {
  const running = asList(await read($, agents)).filter(a => a.status === 'running')
  if (!running.length) {
    agentTicker?.cancel()
    agentTicker = null
  }
  // A background command (a dev server) may never end: it keeps its card, not the clock.
  if (running.some(a => a.kind !== 'shell')) return
  // The main turn ended while this card still ran: its clock stops now, with the agent's time in,
  // and the octopus's rest starts now, not back when the turn ended.
  if (trailing) {
    await stopTurnClock($)
    await startRest($)
  }
}

// The beat while an agent runs: a redraw a second (unless the turn's own beat redraws), and every
// few seconds a look at the engine's list, so an agent that ends while the session is idle still
// settles its card.
const agentBeat = ($: EngineInterface) => {
  if (agentTicker) return
  let beats = 0
  agentTicker = $.clock.every(1000, () => {
    beats += 1
    if (beats % 5 === 0) void reconcileAgents($).catch(() => undefined)
    if (beats % 5 === 2) void reconcileShells($).catch(() => undefined)
    if (!turnBeat) void update($, tick, n => (n ?? 0) + 1).catch(() => undefined)
  })
}

// The band's one-shots are timed from the first render that shows what they show (a turn's end,
// a level picked, a card come in or finished), by the plugin's clock: what a redraw mid-motion
// needs to go on from where it is. The first render after a load times nothing, so a reload never
// replays them. Kept for this process only.
let bandDrawn = false
let endKey = ''
// Turns ended in this process: what tells two ends apart, even two alike in a row.
let turnsEnded = 0
let endSeen = -Infinity
let levelShown: string | null = null
let levelSeen = -Infinity
const cardSeen = new Map<string, number>()
// A meter's warning (`<key>:warn|danger`) and a skill's chip, first drawn: each plays once.
const alertSeen = new Map<string, number>()
const chipSeen = new Map<string, number>()
/** The age of what `key` shows in `seen`, first drawn now unless already seen. */
const firstAge = (seen: Map<string, number>, key: string, now: number) => {
  if (!seen.has(key)) seen.set(key, bandDrawn ? now : -Infinity)
  return now - seen.get(key)!
}
/** The age of what `key` shows, first drawn now unless already seen. */
const seenAge = (key: string, now: number) => {
  if (!cardSeen.has(key)) cardSeen.set(key, bandDrawn ? now : -Infinity)
  return now - cardSeen.get(key)!
}

/**
 * Another conversation takes this process over (`/clear`, a resume, a rewind), with no
 * `session.start` to follow: what belonged to the last one goes. A rewind or a branch keeps the
 * figures, as it is still the same work, and only the mode is read again.
 */
const changeChat = async ($: EngineInterface, isSameWork: boolean) => {
  // An `off`, a press or a note that waited belongs to the chat it was said in.
  switchedOff = false
  pendingPress = null
  pendingDefault = null
  if (!isSameWork) {
    ticker?.cancel()
    ticker = null
    turnBeat = false
    trailing = false
    startedAt = 0
    await quiet(() => update($, tokens, () => NO_TOKENS))
    await quiet(() => update($, runMs, () => 0))
    await quiet(() => update($, seconds, () => null))
    await quiet(() => update($, outcome, () => null))
    await quiet(() => update($, stats, () => EMPTY))
    await quiet(() => update($, speed, () => ({ tps: null, peak: 0 })))
    await quiet(() => update($, model, () => null))
    await quiet(() => startRest($))
  }
  // Read from the new rows alone; a chat the saved level started goes on from that level.
  await quiet(() => update($, skill, () => ({ on: false, loaded: [] })))
  await quiet(() => reconcileMode($))
  await quiet(() => applyDefault($))
  await quiet(() => locate($))
  await quiet(() => refreshUsage($))
  await quiet(() => update($, tick, n => (n ?? 0) + 1))
}

// The settings page: a pane of the plugin's own, opened by the band's Settings.
const BOARD = 'hanahira-board'
const FIRST_VIEW: Board = { days: 30, metric: 'usd', newest: false, project: null, find: '', tab: 'overview', page: 0, from: 0, asking: false, note: '' }
const board = atom({ plugin: 'hanahira-claude-ui', key: 'board' } as const, FIRST_VIEW)
// The machine's history as usage.pl last added it up; held here, not in the state, for its size.
let history: { text: string; ledger: Ledger | null; failed: boolean; at: number; busy: boolean; deleting: boolean } = { text: '', ledger: null, failed: false, at: -Infinity, busy: false, deleting: false }
const HISTORY_MS = 30_000
/** Runs usage.pl, which deletes the chats named and then adds up the rest. */
const runUsage = async ($: EngineInterface, forget: string[] = []) => {
  const env = await $.process.hookEnv()
  const run = await $.process.run(
    ['sh', '-c', 'p=$1 c=$2; shift 2; exec nice -n 10 perl "$p" "${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects" "$c" "$@"', 'sh', `${env.CLAUDE_PLUGIN_ROOT}/hooks/usage.pl`, `${env.CLAUDE_PLUGIN_DATA}/usage.tsv`, ...forget],
    { timeoutMs: 180_000 },
  )
  if (run.exitCode !== 0) throw new Error(run.stderr.slice(0, 300) || `perl ended with ${run.exitCode}`)
  const isNew = run.stdout !== history.text || history.failed
  if (isNew) history = { ...history, text: run.stdout, ledger: readLedger(run.stdout), failed: false }
  return { text: run.stdout, isNew }
}
/** Deletes a project's chats and says what came of it. */
const forgetChats = async ($: EngineInterface, chats: string[]) => {
  if (history.busy) return $.ui.toast('Hanahira Claude UI: the history is being read; press Delete again in a moment')
  history = { ...history, busy: true, deleting: true }
  try {
    await update($, counted, n => (n ?? 0) + 1)
    const [, gone = 0, open = 0, left = 0] = (/^D\t(\d+)\t(\d+)\t(\d+)$/m.exec((await runUsage($, [`-${await $.session.id()}`, ...chats])).text) ?? []).map(Number)
    const note = `${gone} session${gone === 1 ? '' : 's'} deleted${open ? `, ${open} kept because Claude is working there or it is this session` : ''}${left ? `, ${left} could not be deleted` : ''}.`
    $.ui.toast(`Hanahira Claude UI: ${note}`)
    await update($, board, old => ({ ...FIRST_VIEW, ...old, asking: false, note }))
  } finally {
    history = { ...history, busy: false, deleting: false }
    await update($, counted, n => (n ?? 0) + 1)
  }
}
/** Reads the history again, once at a time and HISTORY_MS apart, then has the page drawn. */
const refreshHistory = async ($: EngineInterface) => {
  const now = await $.clock.now()
  if (history.busy || now - history.at < HISTORY_MS) return
  history.busy = true
  let isNew = true
  try {
    isNew = (await runUsage($)).isNew
  } catch (err) {
    $.ui.log(`history: ${err instanceof Error ? err.message : String(err)}`)
    // What was read before still stands.
    history = { ...history, failed: true }
  } finally {
    history = { ...history, busy: false, at: await $.clock.now().catch(() => now) }
  }
  if (isNew) await update($, counted, n => (n ?? 0) + 1)
}

export const register: Register = on => {
  // What the running turn's clock shows: set on each beat alone, so it moves once a second
  // whenever else the band redraws. Every other figure shows its value as it comes, on its own.
  let beatSecs = 0
  // When the running turn last re-read the engine's figures (refreshUsage), in ms.
  let usageAt = 0
  // Characters of streamed text per output token, learned from each finished response, so the
  // live speed reads in tokens; 4 until the first response has been measured.
  let charsPerToken = 4
  // The live speed's latest reading, waiting for the next beat to be drawn (null: nothing new).
  let pendingSpeed: { tps: number; held: number } | null = null

  // The account may be told only after the start, and a theme picked in another session comes along
  // with the next turn here.
  on('session.attach', async ($, e, next) => {
    await quiet(() => wearTheme($))
    return next(e)
  })

  on('session.start', async ($, e, next) => {
    await quiet(() => wearTheme($))
    // A stir cut short by a reload.
    await quiet(async () => {
      if ((await read($, stir)) !== 'calm') await update($, stir, () => 'calm' as const)
    })
    await quiet(() => locate($))
    // The octopus falls asleep after a while idle from here too, not only after a turn.
    await quiet(() => startRest($))
    await quiet(() => reconcileMode($))
    await quiet(() => applyDefault($))
    // Cards still running from before a reload: the beat that settles them starts again.
    await quiet(async () => {
      if (asList(await read($, agents)).some(a => a.status === 'running')) agentBeat($)
    })
    // Fresh figures at load, so a change of shape (a new field) shows at once, not next turn.
    await quiet(async () => {
      await learnCompact($)
      const fresh = await $.session.usage().catch(() => null)
      if (!fresh) return
      const now = toUsage(fresh)
      await update($, usage, () => now)
      if (now.limits.some(l => l.kind === 'seven_day')) scopedSoon($)
    })
    return next(e)
  })

  // `/clear`, a resume and a rewind swap the conversation under the running band.
  on('session.load', async ($, e, next) => {
    const was = await begunVersion($).catch(() => null)
    const r = await next(e)
    // Refused, the conversation stayed as it was. Rows handed over are ones kept (a rewind, a branch).
    if (r && r.skip === undefined) {
      const isSameWork = (e.messages?.length ?? 0) > 0
      if (!isSameWork) await quiet(() => $.state.set(LEFT, was))
      await quiet(() => changeChat($, isSameWork))
    }
    return r
  })
    // If the hook itself fails or overruns its budget, the swap still goes through, once.
    .catch(($, e, next) => next(e))

  // Spend and context fill, as the status line has them.
  on('session.measure', async ($, e, next) => {
    await quiet(async () => {
      await learnCompact($)
      const now = toUsage(e)
      await update($, usage, () => now)
      // Only an account with a weekly limit has a week counted per model.
      if (now.limits.some(l => l.kind === 'seven_day')) scopedSoon($)
    })
    return next(e)
  })

  // Hanahira Claude UI mode: the person's switch turns it on or off; one of its skills loading
  // turns it on and names the part. A skill loads typed as /name (prompt.submit) or through the
  // Skill tool (tool.call). No skill.prompt hook: a security plugin answers that event first and
  // passes it on past this one, and the engine then prints a skipped-hook line on every load.

  on('prompt.submit', async ($, e, next) => {
    // Told beside the prompt, unseen by the person: the saved default switched this chat on.
    let told: string | null = null
    // /autocompact, /config and /model can move the window the context is measured against.
    await quiet(() => { if (/^\s*\/(?:autocompact|config|model)\b/i.test(e.text)) $.clock.after(800, () => void relearnCompact($).catch(() => undefined)) })
    await quiet(async () => {
    // Newer engines say where a prompt came from (`origin`); before, only that nobody typed it (`isMeta`).
    const { origin, isMeta } = e as { origin?: { kind?: unknown }; isMeta?: true }
    // A background task's notification settles its card (an agent's or a command's) and, being
    // nobody's typing, switches nothing. One the person quotes in a prompt of their own is no notice.
    const notices = origin?.kind === 'task-notification' || (origin === undefined && e.text.trimStart().startsWith('<task-notification>')) ? taskNotices(e.text) : []
    for (const notice of notices) {
      const status = settledStatus(notice.status)
      const list = asList(await read($, agents))
      // A command's card may have been settled by the host's word already: the notification is the real ending.
      const open = (a: Agent) => a.id === notice.id && (a.status === 'running' || a.kind === 'shell')
      if (status && list.some(open)) {
        const now = await $.clock.now()
        await update($, agents, l => asList(l).map(a => (open(a) ? { ...a, status, endedAt: a.endedAt ?? now } : a)))
        redrawAfter($, THEME.keepFinishedMs + 300)
        await restAgentBeat($)
      }
    }
    // Only the person's own prompt switches anything. A prompt they scheduled (/loop) switches
    // nothing as it fires, but it starts a turn of theirs, so it carries the mode's note.
    const typed = !isMeta && !notices.length && fromPerson(origin, $.plugin.name)
    const prompted = typed || (!isMeta && origin?.kind === 'scheduled-trigger')
    const cmd = typed ? skillCommand(e.text, (e as { command?: unknown }).command) : null
    // `status` asks and switches nothing: the mode, and an `off` that holds, stay as they were.
    if (cmd?.status) return
    const s = cmd ? (cmd.on ? 'on' : 'off') : typed ? modeSwitch(e.text) : null
    // Only the person's own prompt sets it: a notification arriving mid-turn must not clear an `off`.
    if (typed) switchedOff = s === 'off'
    // A switch the person types wins over a press still waiting for its row.
    if (typed && (s !== null || cmd)) pendingPress = null
    if (prompted && pendingDefault) {
      // The person's first prompt: a switch of theirs says it all; another command (`/model`,
      // `/compact`) is not a prompt for the model, so the note waits for the first one that is.
      if (s !== null || cmd) pendingDefault = null
      else if (!e.text.trimStart().startsWith('/')) {
        told = defaultNote(pendingDefault)
        pendingDefault = null
      }
    }
    if (s === 'off') {
      await update($, skill, () => ({ on: false, loaded: [] }))
      await quiet(() => endBegun($))
    }
    else if (cmd) {
      await loadPart($, cmd.part)
      const level = cmd.level
      if (level) await update($, skill, v => ({ ...asSkill(v), level }))
    } else if (s === 'on') {
      const level = levelIn(e.text)
      await update($, skill, v => (level ? { ...asSkill(v), on: true, level } : { ...asSkill(v), on: true }))
    }
    // The person's first prompt after a compaction whose hook was skipped: the note goes in now.
    if (typed && !cmd && s === null) await noteAfterSummary($)
    // Every other prompt of the person's while the mode is ON carries the turn note. Not a
    // command of the mode's own (its skill loads with it) or any other `/command`.
    if (prompted && !told && !cmd && s !== 'off' && !switchedOff && pendingPress !== 'off' && !e.text.trimStart().startsWith('/')) {
      const now = asSkill(await read($, skill))
      if (now.on) told = turnNote(now)
    }
    })
    const note = told as string | null
    return note ? next({ ...e, context: [...(e.context ?? []), note] }) : next(e)
  })
    // If the hook itself fails or overruns its budget, the action still goes through, once.
    .catch(($, e, next) => next(e))

  // A compaction drops the switch with the history: while the mode is ON, the summarizer is told
  // to keep it, and a note after the summary says so and names the skills to load again. Only
  // the main conversation's own compactions. A `precompute` gets the same instructions, so the
  // compaction that follows can use what it computed, but no note: the mode may have changed by
  // the time it is used, and the compaction that installs it adds the note then.
  on('session.compact', async ($, e, next) => {
    let mode: Skill | null = null
    await quiet(async () => {
      const s = asSkill(await read($, skill))
      if (s.on && !switchedOff && e.agentId === undefined) mode = s
    })
    const kept = mode as Skill | null
    if (!kept) return next(e)
    const done = await next({ ...e, instructions: compactInstructions(e.instructions, kept) })
    if (e.trigger === 'precompute' || !done || done.skip !== undefined || !Array.isArray(done.messages)) return done
    const others = done.messages.filter(m => !(m.role === 'user' && typeof m.text === 'string' && noteMode(m.text)))
    return { ...done, messages: [...others, { role: 'user' as const, text: modeNote(kept), toolUses: [] }] }
  })
    // If the hook itself fails or overruns its budget, the compaction still goes through, once.
    .catch(($, e, next) => next(e))

  on('tool.call', { tool: 'Skill' }, async ($, e, next) => {
    await quiet(async () => {
      const part = hanahiraPart(e.skill)
      if (part !== null && !switchedOff) await loadPart($, part)
    })
    return next(e)
  })
    // If the hook itself fails or overruns its budget, the action still goes through, once.
    .catch(($, e, next) => next(e))

  // The main turn starts: the clock and the beat start here, not at prompt.submit, which a
  // turn begun without a typed prompt (a continuation) never raises, and which a prompt typed
  // while a turn runs raises mid-turn.
  on('turn.start', async ($, e, next) => {
    const startedAgent = (e as unknown as { agentId?: string }).agentId
    if (startedAgent !== undefined) {
      // An ended agent sent a message works again under its id: its card runs again.
      await quiet(async () => {
        const known = asList(await read($, agents)).find(a => a.id === startedAgent)
        if (known && known.status !== 'running') {
          await update($, agents, l => asList(l).map(a => (a.id === startedAgent ? { ...a, status: 'running' as const, endedAt: null } : a)))
          agentBeat($)
        }
      })
      return next(e)
    }
    await quiet(() => wearTheme($))
    await quiet(async () => {
    if (asList(await read($, agents)).some(a => a.status === 'running')) agentBeat($)
    // The last turn's clock was still running on for its agents: it is counted up to now first.
    if (trailing) await stopTurnClock($)
    startedAt = await $.clock.now()
    // A beat every half second while the turn runs: the clock, the live speed and every figure
    // that changed since the last one are drawn together, once.
    ticker?.cancel()
    pendingSpeed = null
    const turnStart = startedAt
    beatSecs = 0
    turnBeat = false
    ticker = $.clock.every(BEAT_MS, () => {
      void (async () => {
        // Seconds by the clock, not by counting beats: a timer held back (a window out of
        // focus) then still reads true, and a long turn's clock never stops short.
        beatSecs = Math.max(0, Math.floor(((await $.clock.now()) - turnStart) / 1000))
        const sp = pendingSpeed
        pendingSpeed = null
        if (sp) await update($, speed, s => ({ tps: sp.tps, peak: Math.max(s?.peak ?? 0, sp.held) }))
        await update($, tick, n => (n ?? 0) + 1)
        // The limits, context and spend, re-read as the turn goes: not on every beat.
        const now = await $.clock.now()
        if (now - usageAt >= USAGE_MS) {
          usageAt = now
          await refreshUsage($).catch(() => {})
        }
      })().catch(() => undefined)
    })
    // Only once the beat exists: with none, the agents' own beat must keep redrawing.
    turnBeat = true
    })
    await quiet(() => wakeScene($))
    await quiet(() => update($, stats, () => EMPTY))
    await quiet(() => update($, outcome, () => null))
    return next(e)
  })

  // A subagent starts: one record, kept while it runs and a while after.
  on('agent.spawn', async ($, e, next) => {
    const r = await next(e)
    await quiet(async () => {
    if (!r || typeof r !== 'object' || e.workflow || e.isTeammate || !('agentId' in r) || !r.agentId) return
    const agentId = r.agentId
    const now = await $.clock.now()
    const a: Agent = {
      id: agentId,
      name: e.description || e.subagentType,
      type: e.subagentType,
      model: r.model,
      effort: efforts.get(e.tool_use_id) ?? null,
      background: e.background,
      status: 'running',
      startedAt: now,
      endedAt: null,
      tools: 0,
      input: 0,
      output: 0,
      cacheRead: 0,
      cacheWrite: 0,
    }
    // A finished agent sent another message goes on from what its card had counted.
    const resumed = (e as { resume?: unknown }).resume ? asList(await read($, agents)).find(x => x.id === agentId) : undefined
    if (resumed) Object.assign(a, { tools: resumed.tools, input: resumed.input, output: resumed.output, cacheRead: resumed.cacheRead, cacheWrite: resumed.cacheWrite })
    await update($, agents, list => keepCards([...asList(list).filter(x => x.id !== agentId), a]))
    agentBeat($)
    })
    return r
  })
    // If the hook itself fails or overruns its budget, the action still goes through, once.
    .catch(($, e, next) => next(e))

  on('tool.call', { tool: 'Bash' }, ($, e, next) => {
    let risky: boolean
    try {
      risky = typeof e.command === 'string' && dangerous(e.command)
    } catch {
      // The reader itself failed: a crude look still refuses the two commands it guards, so a
      // command built to break the reader does not pass because of it.
      risky = crudeRisk(String(e.command ?? ''))
    }
    if (risky) return { deny: `${$.plugin.name}: blocked (compose down -v / firewall enable)` }
    return next(e)
  })
    // A guard that overran its budget must not pass what it guards: the crude look decides.
    .catch(($, e, next) => (next.called || !crudeRisk(String(e.command ?? '')) ? next(e) : { deny: `${$.plugin.name}: blocked (compose down -v / firewall enable)` }))

  // Monitor runs a command line too.
  on('tool.call', { tool: 'Monitor' }, ($, e, next) => {
    let risky: boolean
    try {
      risky = typeof e.command === 'string' && dangerous(e.command)
    } catch {
      // The reader itself failed: a crude look still refuses the two commands it guards, so a
      // command built to break the reader does not pass because of it.
      risky = crudeRisk(String(e.command ?? ''))
    }
    if (risky) return { deny: `${$.plugin.name}: blocked (compose down -v / firewall enable)` }
    return next(e)
  })
    // A guard that overran its budget must not pass what it guards: the crude look decides.
    .catch(($, e, next) => (next.called || !crudeRisk(String(e.command ?? '')) ? next(e) : { deny: `${$.plugin.name}: blocked (compose down -v / firewall enable)` }))

  // Every tool call: stats, and an agent's start and end. One unmatched hook only.
  on('tool.call', async ($, e, next) => {
    const name = short(e.tool as string)

    // Bookkeeping calls are not work worth counting.
    if (name === 'TodoWrite' || name === 'update_plan' || name === 'wrap_up') return next(e)

    // Work done inside a subagent counts on its card; asking for one remembers the effort.
    const agentId = (e as unknown as { agentId?: string }).agentId
    await quiet(async () => {
      if (agentId) {
        await update($, agents, list => asList(list).map(a => (a.id === agentId ? { ...a, tools: (Number.isFinite(a.tools) ? a.tools : 0) + 1 } : a)))
      }
      if (name === 'Agent' || name === 'Task') {
        const effort = (e as unknown as { effort?: string }).effort
        if (effort) remember(efforts, e.tool_use_id, effort)
      }
      await update($, stats, s => ({ tools: (Number.isFinite(s?.tools) ? s.tools : 0) + 1 }))
    })
    const t0 = await $.clock.now().catch(() => 0)
    const result = await next(e)
    const t1 = await $.clock.now().catch(() => t0)
    await quiet(async () => {

    // A command sent to the background (by Claude, or with Ctrl+B): a card of its own, kind
    // `shell`, kept until its notification arrives. The main loop's only.
    if (name === 'Bash' && !agentId) {
      const out = (result as { result?: unknown } | null)?.result as { backgroundTaskId?: string } | undefined
      const input = e as unknown as { description?: string; command?: string }
      if (out?.backgroundTaskId) {
        const id = out.backgroundTaskId
        const rec: Agent = {
          id,
          name: str(input.description) || clip((str(input.command) || 'command').replace(/\s+/g, ' '), 40),
          type: 'shell',
          kind: 'shell',
          model: '',
          effort: null,
          background: true,
          status: 'running',
          startedAt: t1,
          endedAt: null,
          tools: 0,
          input: 0,
          output: 0,
          cacheRead: 0,
          cacheWrite: 0,
        }
        await update($, agents, list => keepCards([...asList(list).filter(x => x.id !== id), rec]))
        agentBeat($)
      }
    }

    // A task stopped by hand sends no notification: its card settles here.
    if (name === 'TaskStop' && !agentId) {
      const r = result as { result?: unknown; deny?: unknown; isError?: unknown } | null | undefined
      const input = e as unknown as { task_id?: string; shell_id?: string }
      // Refused or failed, the task still runs.
      const stopped = !!r && r.deny === undefined && r.isError !== true
      const id = (r?.result as { task_id?: string } | undefined)?.task_id ?? input.task_id ?? input.shell_id
      if (stopped && id) await settleCards($, a => (a.id === id ? 'stopped' : null))
    }

    // The Agent tool's own record carries the id and the model (a launch the spawn hook missed
    // is caught here), and, for a foreground agent, that it is already done.
    if ((name === 'Agent' || name === 'Task') && !agentId) {
      const input = e as unknown as { description?: string; subagent_type?: string; model?: string; effort?: string }
      const out = (result as { result?: unknown } | null)?.result as
        | { agentId?: string; status?: string; resolvedModel?: string; totalToolUseCount?: number }
        | undefined
      if (out?.agentId) {
        const id = out.agentId
        const finished = out.status === 'completed'
        await update($, agents, list => {
          const rest = asList(list).filter(x => x.id !== id)
          const old = asList(list).find(x => x.id === id)
          const rec: Agent = {
            id,
            name: input.description || old?.name || input.subagent_type || 'agent',
            type: input.subagent_type || old?.type || 'general-purpose',
            model: out.resolvedModel || old?.model || input.model || '',
            effort: input.effort ?? old?.effort ?? efforts.get(e.tool_use_id) ?? null,
            background: out.status === 'async_launched' || (old?.background ?? false),
            status: finished ? 'done' : (old?.status ?? 'running'),
            startedAt: old?.startedAt ?? t0,
            endedAt: finished ? t1 : (old?.endedAt ?? null),
            tools: Math.max(old?.tools ?? 0, out.totalToolUseCount ?? 0),
            input: old?.input ?? 0,
            output: old?.output ?? 0,
            cacheRead: old?.cacheRead ?? 0,
            cacheWrite: old?.cacheWrite ?? 0,
            tps: old?.tps ?? null,
          }
          return keepCards([...rest, rec])
        })
        if (!finished) agentBeat($)
        if (finished) redrawAfter($, THEME.keepFinishedMs + 300)
      }
    }
    })
    return result
  })
    // If the hook itself fails or overruns its budget, the action still goes through, once.
    .catch(($, e, next) => next(e))

  // Every model response, the moment it lands: its tokens, and the spend and context as
  // the status line has them. (turn.complete used to add the turn's tokens at the very end.)
  on('turn.step', async function* ($, e, next) {
    const t0 = await $.clock.now().catch(() => 0)
    const aid0 = (e as unknown as { agentId?: string }).agentId
    // The main thread's speed moves with the stream, like a speedometer: every piece is counted
    // as it passes and the gauge is redrawn a few times a second. Writes are not awaited, so
    // the stream never waits on the band.
    const stream = next(e)
    const peakBefore = aid0 ? 0 : ((await read($, speed).catch(() => null))?.peak ?? 0)
    const samples: Array<[number, number]> = []
    let chars = 0
    // A piece that came without its text (thinking a model keeps to itself): its tokens are
    // counted, its characters are not, so this response says nothing about characters per token.
    let blind = false
    let drawnAt = 0
    // A stream that stalls sends no pieces, so nothing above would redraw: the figure would hold
    // its last reading. While it is quiet, the same reading is taken on a beat, and falls as the
    // window empties, to 0 once a whole window has passed with nothing.
    let stall: { cancel: () => void } | null = null
    // Code being written: an edit, or a command long enough to hold some.
    const writing = { left: Infinity, isStirred: false }
    let isSpeaking = false
    try {
      stall = aid0
      ? null
      : $.clock.every(LIVE_SPEED_MS * 2, () => {
          const at = performance.now()
          if (!samples.length || at - drawnAt < LIVE_SPEED_MS * 2) return
          const tps = liveSpeed(samples, at, { charsPerToken, windowMs: LIVE_WINDOW_MS, minMs: 250 })
          if (tps === null) return
          drawnAt = at
          pendingSpeed = { tps, held: 0 }
        })
    } catch {
      // no stall beat: the gauge holds its last reading through a stalled stream
    }
    try {
      for await (const c of stream) {
        yield c
        if (aid0) continue
        if (c.kind === 'tool') writing.left = !isLively() ? Infinity : c.name === 'Bash' ? 400 : /^(Edit|MultiEdit|Write|NotebookEdit)$/.test(c.name) ? 0 : Infinity
        else if (c.kind === 'input' && !writing.isStirred && typeof c.json === 'string' && (writing.left -= c.json.length) < 0) {
          writing.isStirred = true
          void stirScene($, 'busy').catch(() => undefined)
        } else if (c.kind === 'text' && isLively()) {
          spokenAt = performance.now()
          if (!isSpeaking) void stirScene($, 'say').catch(() => undefined)
          isSpeaking = true
        }
        const n = streamChars(c)
        if (n === null) continue
        if (c.kind === 'thinking' && typeof (c as { text?: unknown }).text !== 'string') blind = true
        chars += n
        const at = performance.now()
        samples.push([at, chars])
        while (samples.length > 2 && at - samples[0]![0] > LIVE_WINDOW_MS + 400) samples.shift()
        if (at - drawnAt < LIVE_SPEED_MS) continue
        const tps = liveSpeed(samples, at, { charsPerToken, windowMs: LIVE_WINDOW_MS, minMs: 250 })
        if (tps === null) continue
        drawnAt = at
        // The peak follows the stream too, or it would sit below the figure beside it: a
        // response's own average (below) counts the wait for its first piece, so it reads under
        // the live speed. Only a rate held for a full second counts: a buffered burst read live
        // would set a peak no real speed reaches, and the needle would sit near zero after it.
        const held = steadySpeed(samples, at, { charsPerToken, windowMs: LIVE_WINDOW_MS + 400, minMs: PEAK_HOLD_MS }) ?? 0
        pendingSpeed = { tps, held: Math.max(held, pendingSpeed?.held ?? 0) }
      }
    } finally {
      stall?.cancel()
      if (writing.isStirred || isSpeaking) await quiet(() => settleScene($))
      // Drawn once more without its arrival, so that scrolling back does not play it again.
      if (isSpeaking) await quiet(() => $.clock.after(ARRIVAL * 1000 + 200, () => void update($, landed, n => (n ?? 0) + 1).catch(() => undefined)))
    }
    const r = await stream.result
    // The response's end, read before any of the band's own writes: their time is not the model's.
    const t1 = await $.clock.now().catch(() => 0)
    const took = t0 > 0 && t1 > 0 ? t1 - t0 : null
    const u = r?.usage
    if (!aid0 && !blind && u && u.output_tokens >= 50 && chars > 0) {
      charsPerToken = Math.max(1.5, Math.min(6, charsPerToken * 0.6 + (chars / u.output_tokens) * 0.4))
    }
    // What this request really used: the effort the engine sent, the model the API reported.
    const sent = (e as unknown as { effort?: string | number }).effort
    const effort = typeof sent === 'number' ? `budget ${fmtTokens(sent)}` : sent
    const aid = (e as unknown as { agentId?: string }).agentId
    // Each figure on its own: one write that fails takes no other figure with it.
    if (u) await quiet(() => update($, tokens, t => addUsage(t, u)))
    // Speed of the main thread only: subagents run beside it and would blur the figure.
    const tps = !aid && u && took !== null ? tokensPerSec(u.output_tokens, took) : null
    if (!aid && typeof u?.model === 'string') await quiet(() => update($, model, () => u.model))
    // The response's own average settles the needle once it ends; a live reading still waiting
    // for the beat is older than it, so it is dropped.
    if (tps !== null) pendingSpeed = null
    if (!aid) await quiet(() => update($, speed, s => ({ tps: tps ?? s?.tps ?? null, peak: settledPeak(s?.peak ?? 0, peakBefore, tps) })))
    // A subagent's own speed: its latest response's output over the time that response took.
    const agentTps = aid && u && took !== null ? tokensPerSec(u.output_tokens, took) : null
    if (aid) await quiet(() =>
      update($, agents, list =>
        asList(list).map(a =>
          a.id !== aid
            ? a
            : {
                ...addUsage(a, u),
                model: u?.model || a.model,
                // The engine's word wins over what was asked: no effort sent means none applies.
                effort: effort ?? null,
                // Too short a response to time keeps the last speed measured.
                tps: agentTps ?? a.tps ?? null,
              },
        ),
      ),
    )
    await quiet(async () => {
      const now = await $.session.usage().catch(() => null)
      if (now) await update($, usage, () => toUsage(now))
    })
    return r
  })

  // A setting changed in /config or by /autocompact: the context may now be measured against
  // another window. The command's own row lands as a prompt, so both are watched.
  on('config.set', async ($, e, next) => {
    const r = await next(e)
    $.clock.after(500, () => void relearnCompact($).catch(() => undefined))
    return r
  })

  on('turn.complete', async ($, e, next) => {
    // A subagent's turn closes its own card; only the main turn closes the clock.
    const agentId = (e as unknown as { agentId?: string }).agentId
    if (agentId) {
      await quiet(async () => {
      const now = await $.clock.now()
      const reason = (e as unknown as { reason: string }).reason
      await update($, agents, list =>
        asList(list).map(a =>
          a.id === agentId
            ? { ...a, status: reason === 'error' || reason === 'refusal' ? ('error' as const) : reason === 'aborted' ? ('stopped' as const) : ('done' as const), endedAt: now }
            : a,
        ),
      )
      redrawAfter($, THEME.keepFinishedMs + 300)
      await restAgentBeat($)
      })
      return next(e)
    }
    const reason = (e as unknown as { reason?: string }).reason
    turnsEnded += 1
    await quiet(() => startRest($))
    await quiet(() => update($, outcome, () => (reason === 'error' || reason === 'refusal' ? 'error' : e.isAborted || reason === 'aborted' ? 'stopped' : 'done')))
    // An agent or background command the turn started still works: the clock runs on until the
    // last one settles (restAgentBeat), so the time it takes is counted. Otherwise it stops here,
    // at the turn's length as the engine reports it.
    // The clock first, and on its own: whatever else fails below, the turn's beat does not run on.
    const running = await read($, agents).then(l => asList(l).filter(a => a.status === 'running'), () => [])
    if (running.length) await quiet(() => agentBeat($))
    if (running.some(a => a.kind !== 'shell')) {
      trailing = true
    } else {
      await quiet(() => stopTurnClock($, Number.isFinite(e.durationMs) && e.durationMs >= 0 ? e.durationMs : null))
    }
    await quiet(() => locate($))
    await quiet(() => reconcileAgents($))
    await quiet(() => reconcileMode($, true))
    await quiet(() => relearnCompact($))
    await quiet(() => update($, tick, n => (n ?? 0) + 1))
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    // A stored value of the wrong shape (an older version's, a reload's) must cost one figure, not
    // the band: whatever still throws below is logged and the site is left as the engine draws it.
    try {
    const [stRaw, secs, where, useRaw, tkRaw, run, , nowMs, roster, spRaw, mdl, skNow, endedRaw, scNow] = await Promise.all([
      read($, stats),
      read($, seconds),
      read($, info),
      read($, usage),
      read($, tokens),
      read($, runMs),
      read($, tick), // only to be redrawn on each beat
      $.clock.now(),
      read($, agents),
      read($, speed),
      read($, model),
      read($, skill),
      read($, outcome),
      read($, scoped),
    ])

    const obj = <T,>(v: T | null | undefined): Partial<T> => (v && typeof v === 'object' ? v : {})
    const fin = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
    const st = { ...EMPTY, ...obj(stRaw) }
    const useNow: Usage = { ...NO_USAGE, ...obj(useRaw) }
    const tk = obj(tkRaw)
    const endedAs = endedRaw === 'done' || endedRaw === 'error' || endedRaw === 'stopped' ? endedRaw : null
    const ownLimits = (Array.isArray(useNow.limits) ? useNow.limits : []).filter(l => !!l && typeof l.kind === 'string')
    const use = {
      ...useNow,
      // The engine's limits, then the account's per-model weeks it does not carry.
      limits: [
        ...ownLimits,
        ...freshScoped(scNow, nowMs).filter(m => weeklyModel(m.kind) && !ownLimits.some(l => l.kind === m.kind)),
      ].map(l => ({ ...l, shown: l.percentUsed })),
    }
    const sp = { tps: fin(obj(spRaw).tps), peak: fin(obj(spRaw).peak) ?? 0 }
    const sk = asSkill(skNow)
    // The level buttons: the one showing now, and the one new chats start at (Save).
    const levelNow: Level | 'off' = sk.on ? (sk.level ?? 'full') : 'off'
    // A level picked (on the band or typed): its pill springs in once.
    if (levelShown !== levelNow) {
      levelSeen = bandDrawn && levelShown !== null ? nowMs : -Infinity
      levelShown = levelNow
    }
    const levelSaved: Level | 'off' = await savedLevel($)
    const live = (e.props.isWorking || trailing) && startedAt > 0
    const liveMs = live ? beatSecs * 1000 : 0
    // Time spent running: the finished turns, and the running one as it goes.
    const runShown = (run ?? 0) + liveMs
    const shownSecs = live ? beatSecs : secs
    const shownTools = fin(st.tools) ?? 0
    const { Box, Text, Button } = $.ui.resolve(e)
    const table = $.ui.resolve(e)
    // The terminal draws no pictures: its table still answers `Svg`, as a stand-in that shows nothing.
    const Svg = e.surface !== 'terminal' && 'Svg' in table ? table.Svg : null
    const kit = { Box, Button, Text, Svg }

    // Long names are cut, so a deep folder or branch never pushes the controls off the line.
    const title = clip(base(typeof where?.name === 'string' ? where.name : '') || THEME.fallbackTitle, 32)
    const branch = typeof where?.branch === 'string' && where.branch ? clip(where.branch, 28) : null
    const allTokens = (tk.input ?? 0) + (tk.output ?? 0) + (tk.cacheRead ?? 0) + (tk.cacheWrite ?? 0)
    const toolWord = shownTools === 1 ? 'tool' : 'tools'

    // Working in the accent; once the turn ends, how it went, or idle before the first turn.
    type Status = 'working' | Outcome | 'idle'
    const STATUS_INK: Record<Status, string> = { working: THEME.working, done: THEME.done, error: HUE.brick, stopped: INK.label, idle: INK.label }
    const status: Status = e.props.isWorking ? 'working' : (endedAs ?? 'idle')
    // The turn's end, once per turn: the state dot and the octopus react to how it went.
    if (status !== 'working' && status !== 'idle' && endKey !== `${turnsEnded}:${status}`) {
      endKey = `${turnsEnded}:${status}`
      endSeen = bandDrawn ? nowMs : -Infinity
    }
    const ended = status !== 'working' && status !== 'idle' ? { age: nowMs - endSeen, as: status } : null
    const statusWord = status === 'done' ? 'Success' : status[0]!.toUpperCase() + status.slice(1)

    // The agent strip: running agents first, then the ones that finished lately.
    const crew = visibleAgents(asList(roster), nowMs, { max: THEME.listAgents, keepMs: THEME.keepFinishedMs })
    // A running agent's ring turns by its own state, not the session's: a background agent works on
    // while the session sits idle, and a ring that stopped then would read as stuck.
    // Its loops run only while it runs (a picture of their own, `isInteractive`); its one-shots, a
    // card come in and a card finished, are timed from the render that first showed them.
    const ids = new Set(asList(roster).map(a => a.id))
    for (const k of [...cardSeen.keys()]) if (!ids.has(k.slice(k.indexOf(':') + 1))) cardSeen.delete(k)
    const crewCards = crew.shown.map(a => {
      const moving = a.status === 'running'
      const entered = seenAge(`in:${a.id}`, nowMs)
      const finished = a.status === 'done' ? seenAge(`done:${a.id}`, nowMs) : null
      return { a, moving, art: agentChipParts(a, { padBottom: THEME.stripGap, motion: moving, entered, finished }) }
    })

    // A week counted for one model alone (`seven_day_fable`) is no column of its own: it is named
    // under the week's. With no 7-day window it stays a column.
    const weekly = use.limits.some(l => l.kind === 'seven_day')
    const limitTiles = use.limits
      .filter(l => !(weekly && weeklyModel(l.kind)))
      .map(l => ({ ...l, models: l.kind === 'seven_day' ? use.limits.filter(m => weeklyModel(m.kind)) : [] }))

    // The mode's level as one segmented switch (one frame, a line between the levels, the one in use a clay key)
    // and, after it, Save. Each segment is a real Button under its picture.
    // A press that comes to nothing says so: the person sees no log.
    const failed = (what: string, more: string) => (err: unknown) => {
      $.ui.log(`band: ${what}: ${err instanceof Error ? err.message : String(err)}`)
      $.ui.toast(`Hanahira Claude UI: ${more}`)
    }
    const press = (l: Level | 'off') => () => void pressLevel($, l).catch(failed(`level ${l}`, `Claude could not be told; send /Hanahira Claude UI ${l === 'full' ? 'on' : l}`))
    const saved = levelSaved === levelNow
    const doSave = () => void saveDefault($).catch(failed('save', 'the level could not be saved; press Save again'))
    const LEVELS = ['off', 'lite', 'full', 'ultra'] as const
    const levels = switchRow(kit, {
      seats: LEVELS.map(l => ({ key: `level-${l}`, word: LEVEL_WORD[l], title: `Hanahira Claude UI ${LEVEL_LABEL[l]}` })),
      lit: LEVELS.indexOf(levelNow),
      quiet: levelNow === 'off',
      picked: nowMs - levelSeen,
      onPress: i => press(LEVELS[i]!)(),
    })
    // Opened without the focus: a focused control brought back into view at a redraw undoes a scroll.
    const openBoard = () => void quiet(async () => setLook($, await lookNow($))).then(() => $.ui.open({ id: BOARD, title: 'Hanahira Claude UI', placement: 'full', closeOnEscape: true })).catch(failed('settings', 'the settings page could not be opened'))
    const modeRow = Svg ? (
      // Held whole on its line: the header wraps before this gives way.
      <Box flexDirection="row" flexWrap="nowrap" alignItems="center" columnGap={1} flexShrink={0}>
        {levels}
        {saved ? (
          <Svg source={saveSvg(true).svg} alt={`Saved: ${LEVEL_LABEL[levelNow]} is the default for new chats in this project`} width={saveSvg(true).width} height={saveSvg(true).height} />
        ) : (
          pictureButton(kit, { key: 'level-save', title: `Save ${LEVEL_LABEL[levelNow]} for new chats in this project (this project now ${LEVEL_LABEL[levelSaved]})`, alt: 'Save as default', art: saveSvg(false), onPress: doSave })
        )}
        {pictureButton(kit, { key: 'settings', title: 'Settings and usage', alt: 'Settings', art: settingsSvg(), onPress: openBoard })}
      </Box>
    ) : (
      <Box flexDirection="row" flexWrap="nowrap" alignItems="center" columnGap={1} flexShrink={0}>
        {levels}
        {saved ? <Text color={INK.detail}>{' ✓ saved'}</Text> : plateButton(kit, { key: 'level-save', label: '⤓ Save', title: `Save ${LEVEL_LABEL[levelNow]} for new chats in this project (this project now ${LEVEL_LABEL[levelSaved]})`, tone: HUE.clay, onPress: doSave })}
        {plateButton(kit, { key: 'settings', label: 'Settings', title: 'Settings and usage', tone: INK.detail, onPress: openBoard })}
      </Box>
    )
    const crewEl = crewCards.length > 0 ? (
      // In from the pane's edge as the band is, so the cards stand on the ledger's left edge.
      <Box columnGap={1} rowGap={0} alignItems="center" flexWrap="wrap" paddingX={1}>
        {crewCards.map(({ a, moving, art }) =>
          Svg ? (
            <Box key={`agent-${a.id}`} flexDirection="row">
              <Svg source={themed(art.lead.svg)} alt={`${a.name} ${a.status === 'running' ? 'at work' : 'resting'}`} width={art.lead.width} height={art.lead.height} {...(art.leadLoop ? { isInteractive: true } : {})} />
              <Svg source={themed(art.body.svg)} alt={`${kindLabel(a)} ${a.name}: ${a.kind === 'shell' ? 'running in the background' : `${agentSpec(a)} · ${agentStats(a)}`}`} width={art.body.width} height={art.body.height} />
              <Svg source={themed(art.mark.svg)} alt={`${a.name} ${a.status === 'running' ? 'working' : a.status}`} width={art.mark.width} height={art.mark.height} {...(moving ? { isInteractive: true } : {})} />
            </Box>
          ) : (
            <Text key={`agent-${a.id}`} dimColor>{`◈ ${kindLabel(a)} · ${a.name}${agentSpec(a) ? ` · ${agentSpec(a)}` : ''} · ${a.status === 'running' ? 'working' : a.status}`}</Text>
          ),
        )}
        {crew.more > 0 ? <Text dimColor>{`+${crew.more} more`}</Text> : null}
      </Box>
    ) : null
    // The Detail band: one line of controls, the ledger of figures, the foot. Every figure the
    // HUD shows is here, each as a caption, the value and one line under it.
    const pctText = (p: number | null | undefined) => (typeof p === 'number' && Number.isFinite(p) ? `${Math.round(p)}%` : '—')
    // `sub` is the whole line under the figure; `line` the part before a second meter's own words, where there is one.
    const cols: { key: string; label: string; value: string; sub?: string; line?: string; percent?: number | null; color?: string; more?: { percent: number | null; color: string; name?: string }[] }[] = [
      {
        key: 'context',
        label: 'Context',
        value: pctText(use.percent),
        sub: [contextLeft(use.tokens, use.window, use.percent), use.window !== null ? fmtTokens(use.window) : null].filter(Boolean).join(' · '),
        percent: use.percent,
        color: ringColor(use.percent ?? 0),
      },
      ...limitTiles.map(l => ({
        key: l.kind,
        label: shortLimitLabel(l.kind),
        value: pctText(l.shown),
        sub: [fmtReset(l.resetsAt, nowMs)?.replace(/^resets in /, l.models.length ? '' : 'resets '), ...l.models.map(m => `${weeklyModel(m.kind)} ${pctText(m.percentUsed)}`)].filter(Boolean).join(' · '),
        line: l.models.length ? (fmtReset(l.resetsAt, nowMs)?.replace(/^resets in /, '') ?? '') : undefined,
        percent: l.percentUsed,
        color: ringColor(l.percentUsed),
        more: l.models.map(m => ({ percent: m.percentUsed, color: m.percentUsed >= 60 ? ringColor(m.percentUsed) : HUE.sky, name: weeklyModel(m.kind) ?? undefined })),
      })),
      { key: 'speed', label: 'Speed', value: sp.tps === null ? '—' : `${fmtSpeed(sp.tps)}`, sub: sp.peak > 0 ? `tok/s · peak ${fmtSpeed(sp.peak)}` : 'tok/s', percent: sp.tps !== null && sp.peak > 0 ? Math.min(100, (sp.tps / sp.peak) * 100) : null, color: INK.label },
      { key: 'cost', label: 'Cost', value: use.usd === null ? '—' : fmtCost(use.usd), sub: 'this session' },
      { key: 'tokens', label: 'Tokens', value: fmtTokens(allTokens), sub: `${fmtTokens(tk.output ?? 0)} out · ${fmtTokens(tk.cacheRead ?? 0)} cached` },
      { key: 'time', label: 'Run time', value: fmtClock(Math.floor(runShown / 1000) * 1000), sub: `${shownSecs === null ? 'no turn yet' : `turn ${fmtElapsed(shownSecs)}`} · ${shownTools} ${toolWord}` },
      { key: 'model', label: 'Model', value: mdl ? prettyModel(mdl) : '—' },
    ]
    // The ledger in two halves: the gauges (context, limits, speed), each with its meter, then the
    // figures (cost, tokens, run time, model). One line when the pane holds both; the figures go under
    // the gauges when it does not, and a half too wide wraps its columns, each row under its own
    // hairline. Every column keeps the width its words need, so nothing is cut or shrunk.
    const GAUGE = new Set(['context', 'speed', ...limitTiles.map(l => l.kind)])
    const strips = [cols.filter(c => GAUGE.has(c.key)), cols.filter(c => !GAUGE.has(c.key))].filter(r => r.length > 0)
    const cellOpts = (c: (typeof cols)[number]) => ({ sub: c.line ?? c.sub, bars: c.percent !== undefined, percent: c.percent, color: c.color, more: c.more, lead: c.key === 'context' })
    const needOf = (c: (typeof cols)[number]) => cellNeed(c.label, c.value, cellOpts(c))
    const working = status === 'working'
    // The octopus's mood: at work the whole time Claude is, until the turn ends or is stopped; asleep once idle a while.
    const mood: Mood = working
      ? 'cast'
      : !trailing && idleSince > 0 && nowMs - idleSince >= SLEEP_AFTER_MS
        ? 'sleep'
        : 'rest'
    // A meter crossing into warning (80%) or danger (95%) pulses once; falling back below 80% resets it.
    const alertAge = (key: string, pct: number | null | undefined) => {
      const level = typeof pct === 'number' && Number.isFinite(pct) ? (pct >= 95 ? 'danger' : pct >= 80 ? 'warn' : null) : null
      if (!level) {
        for (const k of [...alertSeen.keys()]) if (k.startsWith(`${key}:`)) alertSeen.delete(k)
        return null
      }
      return firstAge(alertSeen, `${key}:${level}`, nowMs)
    }
    // A skill's chip pops in as its skill loads.
    const chips = sk.on ? (sk.loaded.length ? sk.loaded : ['core']) : []
    for (const k of [...chipSeen.keys()]) if (!chips.includes(k)) chipSeen.delete(k)
    // From here on, a change the band shows is new: its one-shot plays.
    bandDrawn = true
    // A thin nothing as tall as the octopuses: it holds a line of the header at their height, whatever is on it.
    const strut = Svg ? <Svg source={`<svg xmlns="http://www.w3.org/2000/svg" width="1" height="${CREW.height}" viewBox="0 0 1 ${CREW.height}"/>`} alt="Header strut" width={1} height={CREW.height} /> : null
    return (
      <Box flexDirection="column">
        {crewEl}
        <Box flexDirection="column" paddingX={1}>
          {/* The header, one line: the Claude mark, the project and its branch at the left; at the right the
              controls, the turn's state then the level switch. It wraps, controls last, on a narrow pane. */}
          <Box flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={2} rowGap={0}>
            <Box flexDirection="row" flexWrap="nowrap" alignItems="center" columnGap={1} flexShrink={0}>
              {Svg ? (
                <Box flexShrink={0}>{(() => { const m = markSvg(mood, ended); return <Svg source={m.svg} alt="Hanahira Claude UI" width={m.width} height={m.height} {...(mood !== 'rest' ? { isInteractive: true } : {})} /> })()}</Box>
              ) : null}
              <Box flexShrink={0}>
                {Svg ? (() => { const c = headSvg(title, branch); return <Svg source={c.svg} alt={branch ? `${title}, branch ${branch}` : title} width={c.width} height={c.height} /> })() : <Text bold color={INK.value}>{branch ? `${title} // ${branch}` : title}</Text>}
              </Box>
            </Box>
            {/* The open middle: Claude's crew works in it while Claude does, one octopus for each skill loaded, in its colour and with its tool. */}
            {/* It is laid over the middle, not in it, so it takes no room: the line is as tall and wraps as if it were
                not there, and a bot with no room left falls to a row out of sight. */}
            <Box position="relative" flexGrow={1} flexShrink={1} width={0} minWidth={0} overflow="hidden">
              {strut}
              {Svg && working ? (
                <Box position="absolute" top={0} left={0} right={0} bottom={0} flexDirection="row" flexWrap="wrap" alignItems="flex-start" overflow="hidden">
                  {/* First on the line, so that even the first octopus falls out of sight where it does not fit. */}
                  {strut}
                  {crewMembers(levelNow !== 'off', sk.loaded).map(m => {
                    const p = crewSvg(m)
                    return (
                      <Box key={`crew-${m ?? 'bare'}`} flexShrink={0}>
                        <Svg source={p.svg} alt={`Coding crew: ${m ?? 'Claude'}`} width={p.width} height={p.height} isInteractive />
                      </Box>
                    )
                  })}
                </Box>
              ) : null}
            </Box>
            {/* The controls, grouped at the right: how the turn stands, and the level switch. */}
            <Box flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={2} rowGap={0} flexShrink={1} minWidth={0}>
              {Svg ? (
                <Box flexShrink={0}>
                  {(() => { const c = stateSvg(statusWord, STATUS_INK[status], working, ended); return <Svg source={c.svg} alt={`${statusWord}${levelNow === 'off' ? ', mode off' : ''}`} width={c.width} height={c.height} {...(working ? { isInteractive: true } : {})} /> })()}
                </Box>
              ) : (
                <Text color={STATUS_INK[status]}>{statusWord}</Text>
              )}
              <Box flexDirection="row" flexWrap="nowrap" alignItems="center" flexShrink={1} minWidth={0}>
                {/* On a line of its own the switch keeps this air from the hairline. */}
                {strut}
                {modeRow}
              </Box>
            </Box>
          </Box>
          {Svg ? (
            // Every row's first column starts one cell left of the band, out of sight: so its small line is
            // cut and its words stand on the band's edge, wherever the columns wrap.
            <Box position="relative" flexDirection="column" overflow="hidden">
            <Box flexDirection="row" flexWrap="wrap" marginLeft={-1}>
              {strips.map((row, r) => (
                <Box key={`strip-${r}`} flexDirection="row" flexWrap="wrap" flexGrow={row.reduce((n, c) => n + needOf(c), 0)} flexShrink={1} minWidth={0}>
                  {row.map(c => {
                    const art = cellSvg(c.label, c.value, { ...cellOpts(c), alert: c.key === 'speed' || c.percent === undefined ? null : alertAge(c.key, c.percent) })
                    const fill = fillSvg()
                    const divider = dividerSvg()
                    return (
                      // The column: the small line before it, its words, then the hairline alone over its share of what is left (by need).
                      <Box key={`cell-${c.key}`} flexDirection="row" flexWrap="nowrap" flexGrow={art.width} flexShrink={0}>
                        <Box width={1} flexShrink={0} overflow="hidden">
                          <Svg source={divider.svg} alt="divider" width={divider.width} height={divider.height} />
                        </Box>
                        <Box flexShrink={0}>
                          <Svg source={art.svg} alt={`${c.label} ${c.value}${c.sub ? `, ${c.sub}` : ''}`} width={art.width} height={art.height} />
                        </Box>
                        <Box flexGrow={1} flexShrink={1} width={0} minWidth={0} overflow="hidden">
                          <Svg source={fill.svg} alt="rule" width={fill.width} height={fill.height} />
                        </Box>
                      </Box>
                    )
                  })}
                </Box>
              ))}
            </Box>
            {/* The seam: a light runs along the first hairline while Claude works, and once in the end's colour as a turn ends. */}
            <Box position="absolute" top={0} left={0} right={0} flexDirection="row" flexWrap="nowrap">
              <Box flexGrow={1} flexShrink={1} width={0} minWidth={0} overflow="hidden">
                {(() => { const sm = seamSvg({ working, end: ended ? { age: ended.age, color: STATUS_INK[status] } : null }); return <Svg source={sm.svg} alt="seam" width={sm.width} height={sm.height} {...(working ? { isInteractive: true } : {})} /> })()}
              </Box>
            </Box>
            </Box>
          ) : (
            <Box flexDirection="row" flexWrap="wrap" columnGap={2} marginTop={1}>
              {cols.map(c => (
                <Box key={`col-${c.key}`} flexDirection="column">
                  <Text dimColor>{c.label}</Text>
                  <Text bold color={c.color}>{c.value}</Text>
                  {c.sub ? <Text dimColor wrap="truncate-end">{c.sub}</Text> : null}
                </Box>
              ))}
            </Box>
          )}
          {/* The foot: the skills in use at the left, wrapping on a narrow pane; at the right what the band runs on. */}
          <Box flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={2} rowGap={0}>
            <Box flexDirection="row" flexWrap="wrap" alignItems="center" columnGap={1} rowGap={0} flexGrow={1} flexShrink={1} minWidth={0}>
              {sk.on ? (Svg ? <Box flexShrink={0}>{(() => { const c = skillsLabelSvg(); return <Svg source={c.svg} alt="Skills in use" width={c.width} height={c.height} /> })()}</Box> : <Text color={INK.detail}>Skills</Text>) : null}
              {chips.map(name =>
                Svg ? (
                  <Box key={`skill-${name}`} flexShrink={0}>{(() => { const c = skillChipSvg(name, firstAge(chipSeen, name, nowMs)); return <Svg source={c.svg} alt={`skill ${skillWord(name)}`} width={c.width} height={c.height} /> })()}</Box>
                ) : (
                  <Text key={`skill-${name}`} color={INK.label}>{skillWord(name)}</Text>
                ),
              )}
            </Box>
            <Box flexShrink={0}>
              {(() => { const c = metaSvg(VERSION, `V${SKILLS_VERSION}`, SKILLS_FROM); return Svg ? <Svg source={c.svg} alt={c.alt} width={c.width} height={c.height} /> : <Text color={INK.detail}>{c.alt}</Text> })()}
            </Box>
          </Box>
        </Box>
      </Box>
    )
    } catch (err) {
      $.ui.log(`band: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`)
      return next(e)
    }
  })

  // The scene behind the conversation, of this plugin's own themes.
  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.plugin !== $.plugin.name) return next(e)
    const now = await read($, stir)
    const { fps, off } = asLook(await read($, lookAtom))
    const { scene } = e.props
    const hasLoose = !off.includes(scene)
    if (scene !== drawnScene.scene || now !== drawnScene.stir || fps !== drawnScene.fps || hasLoose !== drawnScene.hasLoose) {
      const drawn = performance.now() / 1000
      sceneTime = { at: sceneTime.at + (drawnScene.stir === 'still' ? 0 : drawn - sceneTime.drawn), drawn }
      drawnScene = { scene, stir: now, fps, hasLoose, svg: sceneSvg(scene, now, sceneTime.at, scene === drawnScene.scene ? drawnScene.stir : 'calm', fps, hasLoose) }
    }
    if (!drawnScene.svg) return next(e)
    const { Svg } = $.ui.resolve(e)
    return <Svg source={drawnScene.svg} alt="The theme's scene" isInteractive />
  })

  // A reply's words arrive with a thing of the theme behind their first lines. It plays once.
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (!worn || !isLively() || e.surface !== 'desktop' || !e.requestId) return next(e)
    if (!arrivals.has(e.requestId)) arrivals.set(e.requestId, performance.now() - spokenAt < 3000 ? (arrivalSvg(worn)?.svg ?? null) : null)
    const svg = arrivals.get(e.requestId)
    if (!svg) return next(e)
    if (performance.now() - spokenAt < ARRIVAL * 1000) await read($, landed)
    const { Box, Svg } = $.ui.resolve(e)
    return (
      <Box position="relative" flexDirection="column">
        {performance.now() - spokenAt < ARRIVAL * 1000 ? (
          <Box position="absolute" top={0} left={0} right={0} overflow="hidden">
            <Svg source={svg} alt="The words arrive" width={640} height={56} />
          </Box>
        ) : null}
        <Box position="relative" flexDirection="column">{await next(e)}</Box>
      </Box>
    )
  })

  // Beside the words that say Claude is at work, a thing from the theme's scene.
  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    const sprite = worn && look.react && e.surface === 'desktop' ? spriteSvg(worn) : null
    if (!sprite || e.surface !== 'desktop') return next(e)
    const { Box, Svg } = $.ui.resolve(e)
    return (
      <Box flexDirection="row" alignItems="center" columnGap={1}>
        <Svg source={sprite.svg} alt="At work" width={sprite.width} height={sprite.height} />
        {await next(e)}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: BOARD }, async ($, e) => {
    const [view, mode, where, now, saved, theme, kept] = await Promise.all([
      read($, board),
      read($, skill),
      read($, info),
      $.clock.now(),
      savedLevel($),
      themeNow($),
      read($, lookAtom),
      read($, counted), // only to be redrawn with new figures
    ])
    void refreshHistory($).catch(() => undefined)
    const table = $.ui.resolve(e)
    const { Box, Button, Input, Text } = table
    const sk = asSkill(mode)
    const told = (what: string) => (err: unknown) => {
      $.ui.log(`settings: ${err instanceof Error ? err.message : String(err)}`)
      $.ui.toast(`Hanahira Claude UI: ${what}`)
    }
    return boardView({ Box, Button, Input, Text, Svg: e.surface !== 'terminal' && 'Svg' in table ? table.Svg : null }, {
      view: { ...FIRST_VIEW, ...view },
      level: sk.on ? (sk.level ?? 'full') : 'off',
      saved,
      // The level is kept for the project's root, wherever Claude has gone inside it.
      project: base(await projectRoot($)) || 'this project',
      now,
      columns: e.props.bodyColumns,
      bodyRows: e.props.scroll?.bodyRows ?? 40,
      ledger: history.ledger,
      failed: history.failed,
      deleting: history.deleting,
      theme,
      look: asLook(kept),
      onLook: c => void pickLook($, c).catch(told('the effect could not be changed; press it again')),
      onTheme: id => void pickTheme($, id).catch(told('the theme could not be changed; press it again')),
      onView: v => void update($, board, old => ({ ...FIRST_VIEW, ...old, ...v })).catch(() => undefined),
      onLevel: l => void pressLevel($, l).catch(told('Claude could not be told; press the level again')),
      onSaved: l => void saveDefault($, l).catch(told('the level could not be saved; press it again')),
      onForget: chats => void forgetChats($, chats).catch(told('the history could not be deleted')),
    })
  })

  // A `Client` that failed on a surface says why in the log; the engine draws the site again.
  on('ui.fault', ($, e, next) => {
    $.ui.log(`${e.surface} ${e.component} ${e.module} [${e.element}] ${e.phase}: ${e.reason}`)
    return next(e)
  })
}
