import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Agent, Info, Level, Outcome, Skill, Stats, Tokens, Usage } from '../types'
import { agentChipParts, agentSpec, agentStats, kindLabel, prettyModel, settledStatus, shellFates, shellSeen, taskNotice, visibleAgents } from './agents'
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
  tokensPerSec,
} from './chat'
export { clip }
import { BOARD_MAX, boardRows, fmtWhen, nextRow } from './board'
import { METRICS, chartHeight, METRIC_LABEL, RANGES, boardWidth, kpiHeight, lowerHeight, lowerSvg, type Metric, type Range, activity, areaSvg, boardView, fmtMetric, fmtSpan, heatSvg, kpiSvg, projectColors, rangeWords } from './boardview'
import { detailColSvg, esc } from './hud'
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

const EMPTY: Stats = { tools: 0, byTool: {}, files: [], last: null }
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
  if (next.limits.some(l => l.kind === 'seven_day')) await refreshScoped($)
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
export const asSkill = (v: unknown): Skill => {
  const s = v as Partial<Skill> | null | undefined
  const loaded = Array.isArray(s?.loaded) ? s.loaded.filter((x): x is string => typeof x === 'string') : []
  const level = asLevel(s?.level)
  return level ? { on: s?.on === true, loaded, level } : { on: s?.on === true, loaded }
}
/** A level as stored, or undefined for anything else. */
export const asLevel = (v: unknown): Level | undefined => (v === 'lite' || v === 'full' || v === 'ultra' ? v : undefined)
/** The level a command's words name: `lite`, `ultra`, `full` for a bare or plain `on`; null for none (`review`, ...). */
export const levelOf = (args: string): Level | null => {
  const a = args.trim().replace(/^["'`]+/, '').toLowerCase()
  if (/^lite\b/.test(a)) return 'lite'
  if (/^ultra\b/.test(a)) return 'ultra'
  return a === '' || /^(?:on|full)\b/.test(a) ? 'full' : null
}
/** Which part of Hanahira Claude UI a skill is ('core', 'design', ...), or null for any other skill. */
export const hanahiraPart = (name: string): string | null => {
  if (typeof name !== 'string') return null
  const m = /^hanahira-claude-ui(?:-([a-z][a-z-]*))?$/i.exec(name.slice(name.lastIndexOf(':') + 1))
  return m ? (m[1]?.toLowerCase() ?? 'core') : null
}
// The person's switches, as the core skill reads them: a command, or the request in English or
// Thai. A question ("is Hanahira Claude UI on?") switches nothing, nor does `เปิด` hide a `ปิด`.
// The name, spaced or hyphenated. After the switch word: not `on-call` or `off-by-one`, and not
// inside a question (no `?` before the sentence ends). Before `turn on` / `use`: no negation.
const NAME = 'hanahira[ -]claude[ -]ui'
// After a switch word: not `on-call` or `off-by-one`.
const WORD = '(?![\\w-])'
// ...and not a question about the mode: no `?` before the clause ends ("is it on or off?").
// A question in a later clause ("on, and can you fix the bug?") is not about the switch.
const ASKED = '(?![^.!\\n,;:()—-]*\\?)'
// Before an order (`turn on`, `use`, `turn off`, `disable`): no negation.
const NOT = "(?<!\\b(?:not|never|\\w+n't|dont|cannot)\\s+(?:\\w+\\s+)?)"
const NOT_TH = '(?<!อย่า|ไม่ต้อง|ไม่)'
// Thai, the word after the name ("… ปิด"): the word alone, and no question after it.
const END_TH = '(?![฀-๿])(?![^.!\\n]*\\?)'
// `turn on …?` is still a request; `how do I use …?` is a question.
const SWITCH_ON = new RegExp(
  [
    `${NAME}[\\s:]+(?:v\\d+\\s+)?(?:on|lite|full|ultra)${WORD}${ASKED}`,
    // A job as the command itself (the band's Review, Audit, Debt): it switches the mode on too.
    `^\\s*\\/${NAME}\\s+(?:review|audit|debt)${WORD}`,
    `${NOT}\\bturn\\s+on\\s+(?:the\\s+)?${NAME}\\b${WORD}`,
    `${NOT}\\buse\\s+(?:the\\s+)?${NAME}\\b(?!\\s+(?:repo|plugin|skills?|code|band|mod)\\b)${WORD}${ASKED}`,
    `${NOT_TH}เปิด\\s*(?:โหมด\\s*)?${NAME}`,
    `${NAME}\\s*(?:v\\d+\\s*)?เปิด${END_TH}`,
  ].join('|'),
  'gi',
)
const SWITCH_OFF = new RegExp(
  [
    `${NAME}[\\s:]+(?:v\\d+\\s+)?off${WORD}${ASKED}`,
    `${NOT}\\b(?:turn\\s+off|disable|stop\\s+using)\\s+(?:the\\s+)?${NAME}\\b${WORD}`,
    `(?<!เ)${NOT_TH}ปิด\\s*(?:โหมด\\s*)?${NAME}`,
    `${NAME}\\s*(?:v\\d+\\s*)?ปิด${END_TH}`,
    `${NOT_TH}เลิกใช้\\s*${NAME}(?!\\s*(?:ไหม|มั้ย|หรือเปล่า))`,
  ].join('|'),
  'gi',
)
/**
 * A prompt that is a Hanahira skill's own command (`/hanahira-claude-ui:…`): its part, and on
 * unless its argument is `off`. The engine names the command (`{ name, args }`, newer engines);
 * else the text does, typed (`/name args`) or as the engine wraps it (`<command-name>`).
 */
export const skillCommand = (text: string, command?: unknown): { part: string; on: boolean; status?: boolean; level?: Level } | null => {
  const c = command as { name?: unknown; args?: unknown } | null | undefined
  const typed =
    /^\s*\/(\S+)(?:\s+(.*))?$/s.exec(text) ??
    /<command-name>\/?([^<\s]+)<\/command-name>(?:[\s\S]*?<command-args>([\s\S]*?)<\/command-args>)?/.exec(text)
  const name = typeof c?.name === 'string' ? c.name : typed?.[1]
  const args = typeof c?.args === 'string' ? c.args : (typed?.[2] ?? '')
  const part = name ? hanahiraPart(name) : null
  if (part === null) return null
  // `status` asks and switches nothing; `off` (or ปิด) switches off; a bare command is `on`.
  const a = args.trim().replace(/^["'`]+/, '')
  if (/^status\b/i.test(a)) return { part, on: true, status: true }
  const on = !/^(?:off\b|ปิด)/i.test(a)
  // Only the core's own command picks the level; a companion's names its part alone.
  const level = on && part === 'core' ? levelOf(a) : null
  return level ? { part, on, level } : { part, on }
}
// A transcript row as `$.session.messages()` gives it, as far as the mode needs it.
type ModeRow = { role: string; text?: string; toolUses?: readonly { tool: string; input: Record<string, unknown> }[]; toolResults?: readonly unknown[] }
// What the engine and the skills write into a user message: none of it is the person's switch.
const NOT_TYPED = /<(system-reminder|task-notification|local-command-stdout|local-command-caveat)>[\s\S]*?<\/\1>/g
/**
 * The mode as the transcript tells it, by the core skill's own rule: the person's last switch
 * decides, and a skill of it loading turns it on. An `off` holds until the person writes again,
 * so the skill loaded to say "off" switches nothing back on. A skill's text, sent as a user
 * message, is the skill speaking, not the person.
 */
export const modeFrom = (rows: readonly ModeRow[], seed: Skill = { on: false, loaded: [] }, held = false): Skill => {
  let mode: Skill = seed
  // `held`: an `off` from before these rows still holds (the switch has left a full window).
  let off = held
  const load = (part: string) => {
    if (!off) mode = { ...mode, on: true, loaded: mode.loaded.includes(part) ? mode.loaded : [...mode.loaded, part] }
  }
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue
    if (r.role !== 'user') {
      for (const u of r.toolUses ?? []) {
        const part = u.tool === 'Skill' && typeof u.input?.skill === 'string' ? hanahiraPart(u.input.skill) : null
        if (part !== null) load(part)
      }
      continue
    }
    // The compaction summary quotes the person's old messages: none of it is a switch now.
    if (isSummary(r)) continue
    // The note a compaction left: the mode as it stood when the history was summarized.
    const kept = typeof r.text === 'string' && !r.toolResults?.length ? noteMode(r.text) : null
    if (kept) {
      if (!off) mode = mode.level ? { ...kept, level: mode.level } : kept
      continue
    }
    const text = (typeof r.text === 'string' ? r.text : '').replace(NOT_TYPED, ' ')
    if (r.toolResults?.length || !text.trim()) continue
    const cmd = skillCommand(text)
    if (cmd?.status) continue
    if (!cmd && text.includes('Base directory for this skill:')) continue
    const s = cmd ? (cmd.on ? 'on' : 'off') : modeSwitch(text)
    off = s === 'off'
    if (s === 'off') mode = { on: false, loaded: [] }
    else if (cmd) {
      load(cmd.part)
      if (cmd.level) mode = { ...mode, level: cmd.level }
    } else if (s === 'on') {
      const level = levelIn(text)
      mode = level ? { ...mode, on: true, level } : { ...mode, on: true }
    }
  }
  return mode
}
/** The level the person's own words name for the mode ("Hanahira Claude UI lite"), the last one; null for none. */
export const levelIn = (text: string): Level | null => {
  let last: string | null = null
  for (const m of text.matchAll(new RegExp(`${NAME}[\\s:]+(?:v\\d+\\s+)?(lite|full|ultra|on)${WORD}`, 'gi'))) last = m[1]!.toLowerCase()
  return last === null ? null : last === 'on' ? 'full' : (last as Level)
}
// A compaction replaces the history with a summary, and the switch and the skill loads go with
// it: the mode would read OFF afterwards, to the model and to the band. While the mode is ON, a
// note goes after the summary, saying it is ON and naming the parts to load again.
const NOTE_TAG = 'hanahira-claude-ui-mode'
const NOTE_RE = new RegExp(`<${NOTE_TAG} state="on" parts="([a-z, -]*)">`)
/** The note kept after a compaction's summary while the mode is ON. */
export const modeNote = (s: Skill): string => {
  const parts = s.loaded.length ? s.loaded : ['core']
  const names = parts.map(p => (p === 'core' ? 'hanahira-claude-ui' : `hanahira-claude-ui-${p}`))
  return (
    `<${NOTE_TAG} state="on" parts="${parts.join(', ')}">\n` +
    'Hanahira Claude UI mode was ON when this conversation was compacted, and it stays ON: the summary above replaced the switch. ' +
    `Before the next reply, load these skills again through the Skill tool, by the names the session lists (some installs prefix them): ${names.join(', ')}. ` +
    'Then follow the mode as before, opening every reply with its banner line. Only the person switching it off ends it.\n' +
    `</${NOTE_TAG}>`
  )
}
/** The mode a compaction note records, or null for any other text. */
export const noteMode = (text: string): Skill | null => {
  const m = NOTE_RE.exec(text)
  // Appended through `$.session.append`, it may read back inside a reminder under a line naming the plugin.
  const head = text.trimStart().replace(/^<system-reminder>\s*(?:[^\n<]*\n)?\s*/, '')
  if (!m || !head.startsWith(`<${NOTE_TAG}`)) return null
  const loaded = m[1]!.split(',').map(x => x.trim()).filter(x => /^[a-z][a-z-]*$/.test(x))
  return { on: true, loaded }
}
// The engine's compaction summary, a user row that opens the history after a compaction. An
// organization's plugin may send `session.compact` on past this plugin's hook, so the summary
// itself is how the mode tells a compaction happened.
const SUMMARY_HEAD = 'This session is being continued from a previous conversation'
export const isSummary = (r: ModeRow): boolean =>
  r?.role === 'user' && typeof r.text === 'string' && !r.toolResults?.length && r.text.trimStart().startsWith(SUMMARY_HEAD)
/**
 * Where the newest compaction summary in `rows` stands and whether a mode note follows it:
 * null when there is no summary.
 */
export const summaryNoted = (rows: readonly ModeRow[]): { at: number; noted: boolean } | null => {
  let at = -1
  for (let i = rows.length - 1; i >= 0; i--) if (isSummary(rows[i]!)) { at = i; break }
  if (at < 0) return null
  const noted = rows.slice(at + 1).some(r => r?.role === 'user' && typeof r.text === 'string' && noteMode(r.text) !== null)
  return { at, noted }
}
/** What the summarizer is told while the mode is ON, after any instructions it already has. */
export const compactInstructions = (given: string | undefined, s: Skill): string =>
  [given?.trim(), `State in the summary that Hanahira Claude UI mode is ON (parts loaded: ${(s.loaded.length ? s.loaded : ['core']).join(', ')}).`]
    .filter(Boolean)
    .join('\n\n')

/** The last switch in a prompt, or null; code and quoted lines are not the person's switch. */
export const modeSwitch = (text: string): 'on' | 'off' | null => {
  // Another command's arguments (`/review Hanahira Claude UI off path`) are not a switch.
  if (/^\s*\/(?!hanahira)[\w:-]+(?:\s|$)/i.test(text)) return null
  const wrapped = /<command-name>\/?([^<\s]+)<\/command-name>/.exec(text)
  if (wrapped && hanahiraPart(wrapped[1]!) === null) return null
  const own = text.replace(/```[\s\S]*?(?:```|$)/g, ' ').replace(/`[^`\n]*`/g, ' ').replace(/^[ \t]*>.*$/gm, ' ')
  const last = (re: RegExp) => Math.max(-1, ...[...own.matchAll(re)].map(m => m.index ?? -1))
  const on = last(SWITCH_ON)
  const off = last(SWITCH_OFF)
  return on < 0 && off < 0 ? null : off > on ? 'off' : 'on'
}
const efforts = new Map<string, string>()

const tick = atom({ plugin: 'hanahira-claude-ui', key: 'tick' } as const, 0)

const runMs = atom({ plugin: 'hanahira-claude-ui', key: 'runMs' } as const, 0)
const seconds = atom({ plugin: 'hanahira-claude-ui', key: 'seconds' } as const, null)
const info = atom({ plugin: 'hanahira-claude-ui', key: 'info' } as const, null)

// Look and feel: edit these.



const THEME = {
  // FOUNDRY: one signal orange on warm black (palette in chat.ts, look in hud.ts).
  accent: HUE.signal, // the figures' rules and other calm gauges
  working: HUE.signal, // the status chip (and, without pictures, the dot) while Claude works
  bar: HUE.amber, // the loading bar's hazard stripes while Claude works
  done: HUE.bone, // both once the turn is done
  warm: HUE.signal, // frame, the context meter, the limit meters at rest
  muted: INK.detail, // the figures' icons: quiet, so the meter leads
  fallbackTitle: 'Hanahira',
  // The band's rounded frame; off since each cell is its own glass card.
  frame: false,
  // Two even rows of one-line stats (gauges over figures, in aligned columns) in place of
  // three-line tiles over tall cards: about half the height. false brings back the full band.
  compact: true,
  barPx: 2400, // widest the loading bar is drawn, in px: the surface clips it to its room
  barHeight: 10, // its height in px: leaning stripes
  barMin: 200, // the least the bar is drawn on the top line, in px: under that it takes its own line
  barGap: 4, // room under the bar, in px: keeps it off the rings below
  listAgents: 6, // cards on the strip (agents and background commands): running first, then the latest finished
  keepFinishedMs: 3000, // a finished agent's card stays this long (to show the check), then goes
  stripGap: 8, // room under the agent strip, in px: keeps it off the band's frame
  // Icons in front of each label: swap for any glyph or emoji.
}

type Word = { text: string; quoted: boolean; runs: boolean }

/**
 * A command line read the way the shell reads it: the simple commands it runs, each a list of
 * words with quotes and backslashes taken off. `;`, `|`, `&`, a newline, `(`, `)` and a backtick
 * end a command (`2>&1` and `&>` are redirections, not ends); a backslash-newline joins lines.
 * A quoted word remembers it was quoted, and `runs` marks a double-quoted one holding `$(` or a
 * backtick, which the shell runs even inside the quotes.
 */
const shellCommands = (line: string): Word[][] => {
  const s = line.replace(/\\\r?\n/g, ' ')
  const out: Word[][] = [[]]
  let word = ''
  let quoted = false
  let runs = false
  let has = false
  const end = () => {
    if (has) out[out.length - 1]!.push({ text: word, quoted, runs })
    word = ''
    quoted = runs = has = false
  }
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!
    if (c === "'") {
      const close = s.indexOf("'", i + 1)
      const to = close < 0 ? s.length : close
      word += s.slice(i + 1, to)
      quoted = has = true
      i = to
    } else if (c === '"') {
      let j = i + 1
      for (; j < s.length && s[j] !== '"'; j++) {
        if (s[j] === '\\' && j + 1 < s.length) j++
        else if (s[j] === '`' || (s[j] === '$' && s[j + 1] === '(')) runs = true
        word += s[j]
      }
      quoted = has = true
      i = j
    } else if (c === '\\') {
      word += s[i + 1] ?? ''
      has = true
      i++
    } else if (/\s/.test(c) && c !== '\n') {
      end()
    } else if (c === '&' && (s[i - 1] === '>' || s[i - 1] === '<' || s[i + 1] === '>')) {
      word += c
      has = true
    } else if (';&|\n()`'.includes(c)) {
      end()
      out.push([])
    } else {
      word += c
      has = true
    }
  }
  end()
  return out.filter(ws => ws.length)
}

const command = (w: string) => w.split('/').pop()!
const isVolumesFlag = (w: string) =>
  w === '--volumes' || (w.startsWith('--volumes=') && !/=(?:false|0)$/i.test(w)) || /^-[a-zA-Z]*v[a-zA-Z]*$/.test(w)

/** `docker compose … down … -v` (or `docker-compose`), with the flag in any spelling. */
const removesVolumes = (ws: string[]) => {
  const at = ws.findIndex((w, i) => command(w) === 'docker-compose' || (command(w) === 'docker' && ws.slice(i + 1).includes('compose')))
  if (at < 0) return false
  const down = ws.indexOf('down', at + 1)
  return down >= 0 && ws.slice(down + 1).some(isVolumesFlag)
}

/** `ufw enable`, whatever options come before the verb. */
const enablesFirewall = (ws: string[]) => {
  const at = ws.findIndex(w => command(w) === 'ufw')
  return at >= 0 && ws.slice(at + 1).find(w => !w.startsWith('-')) === 'enable'
}

/** Programs whose quoted argument is itself a command line they run. */
const RUNNERS = new Set(['sh', 'bash', 'zsh', 'dash', 'ksh', 'fish', 'eval', 'ssh', 'su', 'watch', 'xargs'])

// `down` removing volumes in any spelling (-v, a short-flag bundle with v, --volumes), and `ufw
// enable`, within one command: a later `ls -v` is not read as down's flag. Text in quotes is an
// argument, not a command (`git commit -m "… ufw enable"`), unless the shell or a runner
// (`bash -c`, `ssh host`) will run it.
export const dangerous = (line: string): boolean =>
  shellCommands(line).some(ws => {
    const words = ws.map(w => w.text)
    if (removesVolumes(words) || enablesFirewall(words)) return true
    const runner = words.some(w => RUNNERS.has(command(w)))
    return ws.some(w => w.quoted && (runner || w.runs) && dangerous(w.text))
  })

export const top = (byTool: Record<string, number>, n: number) =>
  Object.entries(byTool)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)



/** Context meter: ▰ filled, ▱ empty. */
export const meter = (percent: number, width: number) => {
  const filled = Math.max(0, Math.min(width, Math.round((percent / 100) * width)))
  return { filled: '▰'.repeat(filled), rest: '▱'.repeat(width - filled) }
}

/** Green while there is room, amber as it fills, red near the limit. */
export const tone = (percent: number) => (percent >= 85 ? '#f2879a' : percent >= 60 ? '#f3cf7a' : '#8fdcb9')

// A limit's colour says how near it is: calm fur, butter from 60%, rose from 85%.
export const ringColor = (percent: number) => (percent >= 85 ? HUE.ember : percent >= 60 ? HUE.amber : THEME.warm)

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
// The two commands the Bash guard refuses, seen without parsing: what stands in when `dangerous` cannot answer.
const CRUDE_RISK = /\bdown\b[\s\S]*(?:\s-\w*v|--volumes)|\bufw\b[\s\S]*\benable\b/

// The folder and its branch. Read again after every turn: a turn can switch the branch.
// One of Hanahira Claude UI's skills loaded: the mode is on, and the part is named. At the top
// of the file, as the engine lets `$` be handed only to a function declared here.
const loadPart = ($: EngineInterface, part: string) =>
  update($, skill, v => {
    const now = asSkill(v)
    return { ...now, on: true, loaded: now.loaded.includes(part) ? now.loaded : [...now.loaded, part] }
  })

// The mode, read again from the transcript: it outlives a reload, and a skill load whose event
// another plugin kept from this one.
// The person's last switch was `off`: it holds until they write again, so a skill loading
// (to say "off", or later) switches nothing back on.
let switchedOff = false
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
  await update($, skill, v => {
    const now = asSkill(v)
    const m = found || all.length >= 4096 || startedByDefault ? modeFrom(after, now, switchedOff) : modeFrom(after)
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

// The level the person saved for new chats (the band's Save), in the plugin's own store.
const DEFAULT_KEY = 'defaultLevel'
// This chat began ON from the saved default: the transcript holds no switch, so the mode kept
// so far is where a reading starts. `pendingDefault`: the level the model is still to be told.
let startedByDefault = false
let pendingDefault: Level | null = null
/** What the model reads beside the first prompt of a chat that the saved default switched on. */
export const defaultNote = (level: Level): string =>
  `<hanahira-claude-ui-mode state="on" level="${level}" source="saved-default">\n` +
  `Hanahira Claude UI mode is ON at the ${level} level: the user saved it as the default for new chats with the Save button on the plugin's band. ` +
  'Before replying, load the hanahira-claude-ui skill through the Skill tool (by the name the session lists; some installs prefix it) and follow it, opening every reply with its banner line.\n' +
  '</hanahira-claude-ui-mode>'
/** A new chat (no rows yet) starts at the saved level, unless that is OFF. */
const applyDefault = async ($: EngineInterface) => {
  const rows = await $.session.messages().catch(() => null)
  if (!Array.isArray(rows) || rows.length > 0) return
  const level = asLevel(await $.store.get(DEFAULT_KEY).catch(() => undefined))
  if (!level) return
  // Set again after a reload too: until the first prompt, the model has not been told.
  startedByDefault = true
  pendingDefault = level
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
/** The band's Save: the level showing now becomes where every new chat starts. */
export const saveDefault = async ($: EngineInterface) => {
  const s = asSkill(await read($, skill))
  const value: Level | 'off' = s.on ? (s.level ?? 'full') : 'off'
  await $.store.set(DEFAULT_KEY, value)
  $.ui.toast(value === 'off' ? 'Hanahira Claude UI: new chats start OFF' : `Hanahira Claude UI: new chats start at ${LEVEL_LABEL[value]}`)
  await update($, tick, n => (n ?? 0) + 1)
}
// The project and its branch at the left of the band, in the system's own greys: the project in a
// thin rounded outline with white text, the branch as a small branch mark and its name. Widths are
// estimated from the text, and the text is centred or placed inside, so a small error never clips it.
const CRUMB_H = 22
const crumbSvg = (kind: 'project' | 'branch', text: string) => {
  const font = 'font-family="ui-sans-serif,system-ui,sans-serif"'
  if (kind === 'project') {
    const w = Math.ceil(text.length * 8 + 26)
    return {
      w,
      svg:
        `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${CRUMB_H}" viewBox="0 0 ${w} ${CRUMB_H}">` +
        `<rect x="0.5" y="0.5" width="${w - 1}" height="${CRUMB_H - 1}" rx="10.5" fill="none" stroke="${INK.detail}"/>` +
        `<text x="${w / 2}" y="15" text-anchor="middle" ${font} font-size="13" font-weight="700" fill="${INK.value}">${esc(text)}</text></svg>`,
    }
  }
  const w = Math.ceil(text.length * 7.4 + 26)
  return {
    w,
    svg:
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${CRUMB_H}" viewBox="0 0 ${w} ${CRUMB_H}">` +
      `<g fill="none" stroke="${INK.label}" stroke-width="1.4" stroke-linecap="round"><circle cx="5" cy="5.5" r="2"/><circle cx="5" cy="16.5" r="2"/><circle cx="13" cy="8" r="2"/><path d="M5 7.5v7M13 10c0 3.2-5.5 2.8-8 5"/></g>` +
      `<text x="21" y="15" ${font} font-size="13" fill="${INK.label}">${esc(text)}</text></svg>`,
  }
}

// Every control on the band and the Board is a plain text button: quiet at rest, amber under the
// pointer, and the one in use a lit plate (the theme's orange, dark ink). They are real Buttons on
// every surface, so the pointer, the focus and the press need no picture laid over them.
// `swatch` puts a colour mark before the label (a project's colour).
type Kit = Pick<ReturnType<EngineInterface['ui']['resolve']>, 'Box' | 'Button' | 'Text'> & {
  Svg: ReturnType<EngineInterface['ui']['resolve']> extends infer T ? (T extends { Svg: infer S } ? S : never) | null : never
}
const PLATE = { lit: HUE.signal, litHover: HUE.amber, text: '#cfcac2' } as const
type PressArg = Parameters<Parameters<Kit['Button']>[0]['onPress']>[0]
const plateButton = (
  { Box, Button, Text, Svg }: Kit,
  o: { key: string; label: string; title: string; lit?: boolean; litColor?: string; tone?: string; swatch?: string; onPress: (press: PressArg) => void },
) => {
  // The one in use, on a desktop: a light rounded pill with dark text, and the press laid over it
  // (a Button holds text alone, so the pill is a picture and a chromeless Button of blanks covers it).
  if (Svg && o.lit && !o.swatch) {
    const w = Math.ceil(o.label.length * 7.6 + 24)
    const fill = o.litColor ?? INK.value
    const pill = themed(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="22" viewBox="0 0 ${w} 22"><rect width="${w}" height="22" rx="11" fill="${fill}"/>` +
        `<text x="${w / 2}" y="15.5" text-anchor="middle" font-family="ui-sans-serif,system-ui,sans-serif" font-size="13" font-weight="600" fill="${HUE.night}">${esc(o.label)}</text></svg>`,
    )
    return (
      <Box key={`${o.key}-plate`} position="relative" flexShrink={0}>
        <Svg source={pill} alt={`${o.label}, in use`} width={w} height={22} />
        <Box position="absolute" top={0} left={0} right={0} bottom={0} overflow="hidden">
          <Button key={o.key} label={o.title} plain onPress={o.onPress}>
            <Text color="#00000000">{'\u00a0'.repeat(Math.max(2, Math.floor(w / 10)))}</Text>
          </Button>
        </Box>
      </Box>
    )
  }
  const plate = o.lit ? (o.litColor ?? PLATE.lit) : null
  return (
    <Box key={`${o.key}-plate`} flexShrink={0}>
      <Button key={o.key} label={o.title} plain onPress={o.onPress}>
        {o.swatch ? <Text color={o.swatch}>{' ■'}</Text> : null}
        <Text
          color={plate ? HUE.night : (o.tone ?? PLATE.text)}
          bold={Boolean(plate)}
          {...(plate ? { backgroundColor: plate } : {})}
          hover={plate ? { backgroundColor: PLATE.litHover } : { color: HUE.amber }}
        >
          {` ${o.label} `}
        </Text>
      </Button>
    </Box>
  )
}

// The Board: every session's latest figures, kept across sessions, shown in a pane of its own.
// One store key a session (`board:<id>`): sessions share the store, and each writes only its own
// row, so two turns ending at once lose nothing. `board` holds the list an earlier version kept.
const BOARD_KEY = 'board'
const BOARD_ROW = 'board:'
/** Every row on the Board, read from the store. */
const readBoard = async ($: EngineInterface) => {
  const keys = (await $.store.keys().catch(() => [] as string[])).filter(k => k.startsWith(BOARD_ROW))
  const [legacy, ...rows] = await Promise.all([BOARD_KEY, ...keys].map(k => $.store.get(k).catch(() => undefined)))
  return { keys, rows: boardRows([...(Array.isArray(legacy) ? legacy : []), ...rows]) }
}
const BOARD_PANE = 'hanahira-board'
// What the Board shows: the range, one project or all, and the charted figure. Kept while the plugin runs.
const boardPick: { range: Range; project: string | null; metric: Metric } = { range: '30d', project: null, metric: 'ms' }
// The task the Board names a session by: the person's first prompt in it that is not a command.
const taskNames = new Map<string, string>()
/** This session's row on the Board, brought up to date as a main turn ends. */
const recordBoard = async ($: EngineInterface) => {
  const [where, useRaw, tkRaw, run, stRaw, mdl, skNow, id, nowMs] = await Promise.all([
    read($, info), read($, usage), read($, tokens), read($, runMs), read($, stats), read($, model), read($, skill), $.session.id(), $.clock.now(),
  ])
  const tk = (tkRaw ?? {}) as Partial<Tokens>
  const sk = asSkill(skNow)
  const row = {
    id,
    project: base(typeof where?.name === 'string' ? where.name : '') || THEME.fallbackTitle,
    branch: where?.branch ?? null,
    task: taskNames.get(id) ?? null,
    model: mdl ?? null,
    level: sk.on ? LEVEL_LABEL[sk.level ?? 'full'] : 'OFF',
    usd: typeof useRaw?.usd === 'number' ? useRaw.usd : null,
    tokens: (tk.input ?? 0) + (tk.output ?? 0) + (tk.cacheRead ?? 0) + (tk.cacheWrite ?? 0),
    out: tk.output ?? 0,
    runMs: run ?? 0,
    tools: typeof stRaw?.tools === 'number' ? stRaw.tools : 0,
    lastAt: nowMs,
  }
  // The list an earlier version kept moves to a key a session, once, so it is trimmed and carried on.
  const legacy = await $.store.get(BOARD_KEY).catch(() => undefined)
  if (Array.isArray(legacy)) {
    const had = new Set(await $.store.keys().catch(() => [] as string[]))
    for (const r of boardRows(legacy)) if (!had.has(`${BOARD_ROW}${r.id}`)) await $.store.set(`${BOARD_ROW}${r.id}`, r)
    await $.store.delete(BOARD_KEY)
  }
  await $.store.set(`${BOARD_ROW}${id}`, nextRow(await $.store.get(`${BOARD_ROW}${id}`).catch(() => undefined), row))
  // Past BOARD_MAX sessions, the oldest rows go.
  const { rows } = await readBoard($)
  for (const old of rows.slice(BOARD_MAX)) await $.store.delete(`${BOARD_ROW}${old.id}`).catch(() => undefined)
}
/** The band's Review, Audit and Debt: the skill's job, sent in the user's name like a level. */
export const runJob = ($: EngineInterface, job: 'review' | 'audit' | 'debt') => runSkill($, job)
const LEVEL_LABEL: Record<Level | 'off', string> = { off: 'OFF', lite: 'LITE', full: 'FULL', ultra: 'ULTRA' }

// The Detail grid's column widths in px, each the widest it has been while the column count held:
// a figure gaining a digit widens its column once and never makes the rows step back and forth.
let gridCols = 0
const gridW: number[] = []
// The summaries already given a note by this process, so one compaction gets one note.
const notedSummaries = new Set<string>()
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
  const key = rows[found.at]!.uuid ?? rows[found.at]!.text ?? ''
  if (notedSummaries.has(key)) return
  // Marked only once a note is there: a failed append is tried again on the next prompt.
  if (!found.noted) await $.session.append({ message: { type: 'user', content: [{ type: 'text', text: modeNote(s) }] } })
  notedSummaries.add(key)
}

const locate = async ($: EngineInterface) => {
  const cwd = await $.session.cwd()
  const git = await $.process
    .run(['git', 'rev-parse', '--abbrev-ref', 'HEAD'], { cwd })
    .catch(() => null)
  const branch = git !== null && git.exitCode === 0 ? git.stdout.trim() : null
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
    if (changed) $.clock.after(THEME.keepFinishedMs + 300, () => void update($, tick, n => (n ?? 0) + 1).catch(() => undefined))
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
  $.clock.after(THEME.keepFinishedMs + 300, () => void update($, tick, n => (n ?? 0) + 1).catch(() => undefined))
  await restAgentBeat($)
}

// A background command's card has no engine list to settle it, and a command stopped from the
// app's task list sends its notification only with the next prompt: so the host is asked which
// commands still hold their output file (`<session>/tasks/<id>.output`, the command's stdout).
// One whose file is there with nobody holding it has ended; its last line says if it was killed.
// Linux only (/proc): elsewhere the probe says nothing, and the notification settles the card.
const SHELL_PROBE =
  '[ -d /proc/self/fd ] || exit 0; ' +
  'find /proc/[0-9]*/fd -maxdepth 1 \\( -lname "*/$1/tasks/*.output" -o -lname "*/$1/tasks/*.output (deleted)" \\) -printf "H %l\\n" 2>/dev/null | sort -u; ' +
  'for f in "${TMPDIR:-/tmp}"/claude-*/*/"$1"/tasks/*.output; do [ -f "$f" ] || continue; ' +
  'if tail -c 64 "$f" | grep -q "\\[killed\\]"; then echo "K $f"; else echo "F $f"; fi; done; echo OK'

// When each running command's output file was first found missing on the host (ms).
const shellGone = new Map<string, number>()
// Cards stopped for that reason alone: a notification arriving later still names how they ended.
const goneSettled = new Map<string, string>()
const reconcileShells = async ($: EngineInterface) => {
  if (!asList(await read($, agents)).some(a => a.status === 'running' && a.kind === 'shell')) return
  const sid = await $.session.id()
  const out = await $.process.run(['sh', '-c', SHELL_PROBE, 'sh', sid]).catch(() => null)
  if (!out || out.exitCode !== 0) return
  const fates = shellFates(out.stdout)
  // A card the host no longer knows at all (no output file, held or not: the engine restarted,
  // the temp folder was cleaned) would run for good: named missing on two looks apart, it is stopped.
  const seen = shellSeen(out.stdout)
  const now = await $.clock.now()
  const running = asList(await read($, agents)).filter(a => a.status === 'running' && a.kind === 'shell')
  for (const id of [...shellGone.keys()]) if (!running.some(a => a.id === id)) shellGone.delete(id)
  if (seen) for (const a of running) {
    if (seen.has(a.id)) shellGone.delete(a.id)
    else if (!shellGone.has(a.id)) shellGone.set(a.id, now)
  }
  const gone = (id: string) => seen !== null && shellGone.has(id) && now - shellGone.get(id)! >= UNLISTED_MS
  for (const a of running) if (!fates.has(a.id) && gone(a.id)) remember(goneSettled, a.id, '1')
  await settleCards($, a => (a.kind === 'shell' ? (fates.get(a.id) ?? (gone(a.id) ? 'stopped' : null)) : null))
}

// Nothing running any more: the beat stops. Every path that settles a card ends here, so the
// beat never outlives the last running card (a background command settled by its notification).
const restAgentBeat = async ($: EngineInterface) => {
  if (asList(await read($, agents)).some(a => a.status === 'running')) return
  agentTicker?.cancel()
  agentTicker = null
  // The main turn ended while this card still ran: its clock stops now, with the agent's time in.
  if (trailing) await stopTurnClock($)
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

  on('session.start', async ($, e, next) => {
    await quiet(() => locate($))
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
      if (now.limits.some(l => l.kind === 'seven_day')) await refreshScoped($)
    })
    return next(e)
  })

  // Spend and context fill, as the status line has them.
  on('session.measure', async ($, e, next) => {
    await quiet(async () => {
      await learnCompact($)
      const now = toUsage(e)
      await update($, usage, () => now)
      // Only an account with a weekly limit has a week counted per model.
      if (now.limits.some(l => l.kind === 'seven_day')) await refreshScoped($)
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
    if (/^\s*\/(?:autocompact|config|model)\b/i.test(e.text)) $.clock.after(800, () => void relearnCompact($).catch(() => undefined))
    await quiet(async () => {
    // A background task's notification settles its card (an agent's or a command's) and,
    // being nobody's typing, switches nothing.
    const notice = taskNotice(e.text)
    if (notice) {
      const status = settledStatus(notice.status)
      const list = asList(await read($, agents))
      // Still running, or stopped only because the host lost sight of it: the notification is the real ending.
      const open = (a: Agent) => a.id === notice.id && (a.status === 'running' || goneSettled.has(a.id))
      if (status && list.some(open)) {
        const now = await $.clock.now()
        await update($, agents, l => asList(l).map(a => (open(a) ? { ...a, status, endedAt: a.endedAt ?? now } : a)))
        goneSettled.delete(notice.id)
        $.clock.after(THEME.keepFinishedMs + 300, () => void update($, tick, n => (n ?? 0) + 1).catch(() => undefined))
        await restAgentBeat($)
      }
    }
    // A prompt the person did not type (isMeta, newer engines) switches nothing.
    const typed = !(e as { isMeta?: true }).isMeta && !notice
    const cmd = typed ? skillCommand(e.text, (e as { command?: unknown }).command) : null
    // `status` asks and switches nothing: the mode, and an `off` that holds, stay as they were.
    if (cmd?.status) return
    const s = cmd ? (cmd.on ? 'on' : 'off') : typed ? modeSwitch(e.text) : null
    // Only the person's own prompt sets it: a notification arriving mid-turn must not clear an `off`.
    if (typed) switchedOff = s === 'off'
    if (typed && !cmd && s === null && e.text.trim() && !e.text.trimStart().startsWith('/')) {
      const sid = await $.session.id().catch(() => '')
      if (sid && !taskNames.has(sid)) taskNames.set(sid, clip(e.text.trim().replace(/\s+/g, ' '), 60))
    }
    // A switch the person types wins over a press still waiting for its row.
    if (typed && (s !== null || cmd)) pendingPress = null
    if (typed && pendingDefault) {
      // The person's first prompt: a switch of theirs says it all; another command (`/model`,
      // `/compact`) is not a prompt for the model, so the note waits for the first one that is.
      if (s !== null || cmd) pendingDefault = null
      else if (!e.text.trimStart().startsWith('/')) {
        told = defaultNote(pendingDefault)
        pendingDefault = null
      }
    }
    if (s === 'off') await update($, skill, () => ({ on: false, loaded: [] }))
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
      risky = CRUDE_RISK.test(String(e.command ?? ''))
    }
    if (risky) return { deny: `${$.plugin.name}: blocked (compose down -v / firewall enable)` }
    return next(e)
  })
    // A guard that overran its budget must not pass what it guards: the crude look decides.
    .catch(($, e, next) => (next.called || !CRUDE_RISK.test(String(e.command ?? '')) ? next(e) : { deny: `${$.plugin.name}: blocked (compose down -v / firewall enable)` }))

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
      // Any tool passes here, an MCP one included: its `command` may be a list, its `pattern` an object.
      const args = e as unknown as { file_path?: unknown; command?: unknown; pattern?: unknown }
      const filePath = str(args.file_path)
      const target = filePath ? base(filePath) : str(args.command) || str(args.pattern)
      const isWrite = name === 'Edit' || name === 'Write' || name === 'NotebookEdit'
      await update($, stats, s => ({
        tools: s.tools + 1,
        byTool: { ...s.byTool, [name]: (s.byTool[name] ?? 0) + 1 },
        files: isWrite && filePath && !s.files.includes(filePath) ? [...s.files, filePath] : s.files,
        last: target ? `${name} ${clip(target.replace(/\s+/g, ' '), 38)}` : name,
      }))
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
      const out = (result as { result?: unknown } | null)?.result as { task_id?: string } | undefined
      const input = e as unknown as { task_id?: string; shell_id?: string }
      const id = out?.task_id ?? input.task_id ?? input.shell_id
      if (id) await settleCards($, a => (a.id === id ? 'stopped' : null))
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
          }
          return keepCards([...rest, rec])
        })
        if (!finished) agentBeat($)
        if (finished) $.clock.after(THEME.keepFinishedMs + 300, () => void update($, tick, n => (n ?? 0) + 1).catch(() => undefined))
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
    if (tps !== null) {
      pendingSpeed = null
      await quiet(() => update($, speed, s => ({ tps, peak: Math.max(s?.peak ?? 0, tps) })))
    }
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
      $.clock.after(THEME.keepFinishedMs + 300, () => void update($, tick, n => (n ?? 0) + 1).catch(() => undefined))
      await restAgentBeat($)
      })
      return next(e)
    }
    const reason = (e as unknown as { reason?: string }).reason
    await quiet(() => update($, outcome, () => (reason === 'error' || reason === 'refusal' ? 'error' : e.isAborted || reason === 'aborted' ? 'stopped' : 'done')))
    // An agent or background command the turn started still works: the clock runs on until the
    // last one settles (restAgentBeat), so the time it takes is counted. Otherwise it stops here,
    // at the turn's length as the engine reports it.
    // The clock first, and on its own: whatever else fails below, the turn's beat does not run on.
    const stillRunning = await read($, agents).then(l => asList(l).some(a => a.status === 'running'), () => false)
    if (stillRunning) {
      trailing = true
      await quiet(() => agentBeat($))
    } else {
      await quiet(() => stopTurnClock($, Number.isFinite(e.durationMs) && e.durationMs >= 0 ? e.durationMs : null))
    }
    await quiet(() => locate($))
    await quiet(() => reconcileAgents($))
    await quiet(() => reconcileMode($, true))
    await quiet(() => relearnCompact($))
    await quiet(() => recordBoard($))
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
    const savedRaw = await $.store.get(DEFAULT_KEY).catch(() => undefined)
    const levelSaved: Level | 'off' = asLevel(savedRaw) ?? 'off'
    const live = (e.props.isWorking || trailing) && startedAt > 0
    const liveMs = live ? beatSecs * 1000 : 0
    // Time spent running: the finished turns, and the running one as it goes.
    const runShown = (run ?? 0) + liveMs
    const shownSecs = live ? beatSecs : secs
    const shownTools = fin(st.tools) ?? 0
    const { Box, Text, Button } = $.ui.resolve(e)
    const table = $.ui.resolve(e)
    const Svg = 'Svg' in table ? table.Svg : null
    const kit = { Box, Button, Text, Svg }

    // Long names are cut, so a deep folder or branch never pushes the controls off the line.
    const title = clip(base(typeof where?.name === 'string' ? where.name : '') || THEME.fallbackTitle, 32)
    const branch = where?.branch ? clip(where.branch, 28) : null
    const allTokens = (tk.input ?? 0) + (tk.output ?? 0) + (tk.cacheRead ?? 0) + (tk.cacheWrite ?? 0)
    const toolWord = shownTools === 1 ? 'tool' : 'tools'

    // Working in the accent; once the turn ends, how it went, or idle before the first turn.
    type Status = 'working' | Outcome | 'idle'
    const STATUS_INK: Record<Status, string> = { working: THEME.working, done: THEME.done, error: HUE.ember, stopped: INK.label, idle: INK.label }
    const status: Status = e.props.isWorking ? 'working' : (endedAs ?? 'idle')
    const statusWord = status === 'done' ? 'Success' : status[0]!.toUpperCase() + status.slice(1)

    // The agent strip: running agents first, then the ones that finished lately.
    const crew = visibleAgents(asList(roster), nowMs, { max: THEME.listAgents, keepMs: THEME.keepFinishedMs })
    // A running agent's ring turns by its own state, not the session's: a background agent works on
    // while the session sits idle, and a ring that stopped then would read as stuck.
    const crewCards = crew.shown.map(a => {
      const moving = e.props.isWorking || a.status === 'running'
      return { a, moving, art: agentChipParts(a, { padBottom: THEME.stripGap, motion: moving }) }
    })

    // A week counted for one model alone (`seven_day_fable`) is no column of its own: it is named
    // under the week's. With no 7-day window it stays a column.
    const weekly = use.limits.some(l => l.kind === 'seven_day')
    const limitTiles = use.limits
      .filter(l => !(weekly && weeklyModel(l.kind)))
      .map(l => ({ ...l, models: l.kind === 'seven_day' ? use.limits.filter(m => weeklyModel(m.kind)) : [] }))

    // The mode's level as one small segmented switch: chromeless Buttons (a desktop's native
    // button is taller than the band's chips), the level in use an orange plate, the rest quiet,
    // then one glyph for Save. What the level means is in the MODE cell, not repeated here.
    const press = (l: Level | 'off') => () => void pressLevel($, l).catch(err => $.ui.log(`band: level ${l}: ${err instanceof Error ? err.message : String(err)}`))
    const saved = levelSaved === levelNow
    const modeRow = (
      // Held whole on its line: the quiet line after it is what gives way on a narrow pane.
      <Box flexDirection="row" flexWrap="nowrap" alignItems="center" columnGap={1} flexShrink={0}>
        {(['off', 'lite', 'full', 'ultra'] as const).map(l =>
          plateButton(kit, { key: `level-${l}`, label: LEVEL_LABEL[l].toLowerCase(), title: `Hanahira Claude UI ${LEVEL_LABEL[l]}`, tone: INK.detail, lit: levelNow === l, litColor: l === 'off' ? INK.detail : undefined, onPress: press(l) }),
        )}
        {saved ? (
          <Text color={INK.detail}>{' ✓'}</Text>
        ) : (
          plateButton(kit, { key: 'level-save', label: '⤓ SAVE', title: `Save ${LEVEL_LABEL[levelNow]} for new chats (now ${LEVEL_LABEL[levelSaved]})`, tone: HUE.amber, onPress: () => void saveDefault($).catch(err => $.ui.log(`band: save: ${err instanceof Error ? err.message : String(err)}`)) })
        )}
      </Box>
    )
    const crewEl = crewCards.length > 0 ? (
      <Box columnGap={1} rowGap={0} alignItems="center" flexWrap="wrap">
        {crewCards.map(({ a, moving, art }) =>
          Svg ? (
            <Box key={`agent-${a.id}`} flexDirection="row">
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
    const fail = (what: string) => (err: unknown) => $.ui.log(`band: ${what}: ${err instanceof Error ? err.message : String(err)}`)
    // One quiet text button on the right of the top line: the Dashboard.
    const action = (key: string, label: string, title: string, onPress: (press: PressArg) => void) => plateButton(kit, { key, label, title, onPress })
    const actions = (
      <Box flexDirection="row" alignItems="center" columnGap={1} flexShrink={0}>
        {action('board', 'Dashboard', 'Open the Dashboard: every session, its spend and its time', () =>
          void $.ui.open({ id: BOARD_PANE, title: 'Hanahira Board' }).then(r => (r.isPlaced ? undefined : $.ui.toast(`Board: ${'reason' in r ? r.reason : 'no place to show it'}`))).catch(fail('board')),
        )}
      </Box>
    )

    // The Detail band: one line of controls, one strip of figures, the rail. Every figure the
    // HUD shows is here, each as a caption, the value and one line under it.
    const pctText = (p: number | null | undefined) => (typeof p === 'number' && Number.isFinite(p) ? `${Math.round(p)}%` : '—')
    const cols: { key: string; label: string; value: string; sub?: string; percent?: number | null; color?: string; more?: { percent: number | null; color: string }[] }[] = [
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
        sub: [fmtReset(l.resetsAt, nowMs)?.replace(/^resets in /, 'resets '), ...l.models.map(m => `${weeklyModel(m.kind)} ${pctText(m.percentUsed)}`)].filter(Boolean).join(' · '),
        percent: l.percentUsed,
        color: ringColor(l.percentUsed),
        more: l.models.map(m => ({ percent: m.percentUsed, color: m.percentUsed >= 60 ? ringColor(m.percentUsed) : HUE.steel })),
      })),
      { key: 'cost', label: 'Cost', value: use.usd === null ? '—' : fmtCost(use.usd), sub: 'this session' },
      { key: 'tokens', label: 'Tokens', value: fmtTokens(allTokens), sub: `${fmtTokens(tk.output ?? 0)} out · ${fmtTokens(tk.cacheRead ?? 0)} cached` },
      { key: 'time', label: 'Run time', value: fmtClock(Math.floor(runShown / 1000) * 1000), sub: `${shownSecs === null ? 'no turn yet' : `turn ${fmtElapsed(shownSecs)}`} · ${shownTools} ${toolWord}` },
      { key: 'speed', label: 'Speed', value: sp.tps === null ? '—' : `${fmtSpeed(sp.tps)}`, sub: sp.peak > 0 ? `tok/s · peak ${fmtSpeed(sp.peak)}` : 'tok/s' },
      { key: 'model', label: 'Model', value: mdl ? prettyModel(mdl) : '—', sub: sk.on ? `UI V${SKILLS_VERSION} · ${sk.loaded.filter(p => p !== 'core').length} companions` : `UI V${SKILLS_VERSION} · off` },
    ]
    // Gauges (context, limits, speed) over figures (cost, tokens, run time, model).
    const GAUGE = new Set(['context', 'speed', ...limitTiles.map(l => l.kind)])
    const grid = [cols.filter(c => GAUGE.has(c.key)), cols.filter(c => !GAUGE.has(c.key))]
    const k = Math.max(...grid.map(r => r.length))
    if (gridCols !== k) {
      gridCols = k
      gridW.length = 0
    }
    const colW = Array.from({ length: k }, (_, j) => {
      const w = Math.max(gridW[j] ?? 0, ...grid.map(r => (r[j] ? detailColSvg(r[j]!.label, r[j]!.value, { sub: r[j]!.sub }).width : 0)))
      gridW[j] = w
      return w
    })
    return (
      <Box flexDirection="column">
        {crewEl}
        <Box flexDirection="column" paddingX={1} {...(THEME.frame ? { borderStyle: 'round', borderColor: THEME.warm } : {})}>
          {/* The project's slab at the far left with its branch, then the level switch, the quiet line
              of state and version (it gives way first), and the jobs on the right. */}
          <Box flexDirection="row" flexWrap="nowrap" alignItems="center" columnGap={2}>
            <Box flexShrink={0}>
              {Svg ? (() => { const c = crumbSvg('project', title); return <Svg source={themed(c.svg)} alt={title} width={c.w} height={CRUMB_H} /> })() : <Text bold color={INK.value}>{title}</Text>}
            </Box>
            {branch ? (
              <Box flexShrink={0}>
                {Svg ? (() => { const c = crumbSvg('branch', branch); return <Svg source={themed(c.svg)} alt={`branch ${branch}`} width={c.w} height={CRUMB_H} /> })() : <Text color={INK.detail}>{`// ${branch}`}</Text>}
              </Box>
            ) : null}
            {modeRow}
            <Box flexShrink={1} minWidth={0}>
              <Text color={INK.detail} wrap="truncate-end">
                <Text color={STATUS_INK[status]}>{statusWord.toLowerCase()}</Text>
                {` · UI V${VERSION} · ${SKILLS_FROM}`}
              </Text>
            </Box>
            <Box flexGrow={1} />
            {actions}
          </Box>
          {Svg ? (
            // Two fixed rows, gauges over figures, k columns each: a column is as wide as the
            // wider of its two cells (and never narrows while the session lasts), and every
            // column grows by the same share, so the rows line up and nothing jumps between them.
            <Box flexDirection="column" marginTop={1} rowGap={1}>
              {grid.map((row, r) => (
                <Box key={`row-${r}`} flexDirection="row" flexWrap="nowrap">
                  {Array.from({ length: k }, (_, j) => {
                    const c = row[j]
                    const w = colW[j]!
                    if (!c)
                      return (
                        // An empty place as wide as the column, so the row's shares match the other's.
                        <Box key={`gap-${r}-${j}`} flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
                          <Svg source={`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="1" viewBox="0 0 ${w} 1"/>`} alt="gap" width={w} height={1} />
                        </Box>
                      )
                    const art = detailColSvg(c.label, c.value, { sub: c.sub, percent: c.percent, color: c.percent === undefined ? undefined : c.color, more: c.more, minWidth: w })
                    return (
                      <Box key={`col-${c.key}`} flexGrow={1} flexShrink={1} minWidth={0} overflow="hidden">
                        <Svg source={art.svg} alt={`${c.label} ${c.value}${c.sub ? `, ${c.sub}` : ''}`} width={art.width} height={art.height} />
                      </Box>
                    )
                  })}
                </Box>
              ))}
            </Box>
          ) : (
            <Box flexDirection="row" flexWrap="wrap" columnGap={2}>
              {cols.map(c => (
                <Box key={`col-${c.key}`} flexDirection="column">
                  <Text dimColor>{c.label}</Text>
                  <Text bold color={c.color}>{c.value}</Text>
                  {c.sub ? <Text dimColor wrap="truncate-end">{c.sub}</Text> : null}
                </Box>
              ))}
            </Box>
          )}
        </Box>
      </Box>
    )
    } catch (err) {
      $.ui.log(`band: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`)
      return next(e)
    }
  })

  // The Board: a dashboard of every kept session. The range, project and figure buttons on top
  // steer the cards, the chart, the session list and the calendar under them.
  on('ui.render', { component: 'Pane', requestId: BOARD_PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const table = $.ui.resolve(e)
    // The terminal has no pictures: it gets the figures as a line and the session list.
    const Svg = 'Svg' in table ? table.Svg : null
    // `tick` too: each turn's end, a pick and Clear bump it, so the pane redraws.
    const [{ keys, rows }, , now] = await Promise.all([readBoard($), read($, tick), $.clock.now()])
    const redraw = () => void update($, tick, n => (n ?? 0) + 1).catch(() => undefined)
    const pick = (patch: Partial<typeof boardPick>) => () => {
      Object.assign(boardPick, patch)
      redraw()
    }
    if (boardPick.project && !rows.some(r => r.project === boardPick.project)) boardPick.project = null
    const colors = projectColors(rows)
    const view = boardView(rows, { ...boardPick, now })
    const shown = boardPick.project ? rows.filter(r => r.project === boardPick.project) : rows
    const since = rows.length ? fmtWhen(Math.min(...rows.map(r => r.firstAt))).replace(/ \d\d:\d\d$/, '') : ''
    const kit = { Box, Button, Text, Svg }
    const chip = (key: string, label: string, lit: boolean, title: string, press: () => void) => plateButton(kit, { key, label, title, lit, onPress: press })
    const counts = new Map<string, number>()
    for (const r of rows) counts.set(r.project, (counts.get(r.project) ?? 0) + 1)
    const COLS = [
      { head: 'WHEN', w: 13 },
      { head: 'PROJECT', w: 22 },
      { head: 'SESSION', w: 34 },
      { head: 'RUN', w: 8 },
      { head: 'COST', w: 9 },
      { head: 'TOKENS', w: 8 },
      { head: 'TURNS', w: 6 },
    ] as const
    const line = (key: string, cells: string[], head = false, mark?: string) => (
      <Box key={key} flexDirection="row" columnGap={1}>
        {cells.map((c, i) => (
          <Box key={`${key}-${i}`} width={COLS[i]!.w} flexShrink={i === 2 ? 1 : 0} flexDirection="row">
            {i === 1 && mark ? <Text color={mark}>{'■ '}</Text> : null}
            <Text wrap="truncate-end" {...(head ? { dimColor: true } : i === 4 ? { color: HUE.signal } : {})}>{c}</Text>
          </Box>
        ))}
      </Box>
    )
    const LIST = 12
    if (rows.length === 0)
      return (
        <Box flexDirection="column">
          <Text bold color={HUE.signal}>HANAHIRA BOARD</Text>
          <Text dimColor>No sessions yet: a session joins the Board as its first turn ends.</Text>
        </Box>
      )
    const heat = activity(shown, now)
    // The pane's width in cells (7.4px each on Desktop) sets the pictures' width; a narrow pane drops the side column.
    const columns = e.viewport?.columns ?? 110
    const wide = columns >= 80
    const W = boardWidth(columns, wide)
    const words = rangeWords(boardPick.range)
    const item = (key: string, name: string, count: number, lit: boolean, swatch: string | undefined, project: string | null) =>
      plateButton(kit, {
        key,
        label: `${(name.length > 14 ? `${name.slice(0, 13)}…` : name).padEnd(15)}${String(count).padStart(4)}`,
        title: project ? `Only ${project}` : 'Every project',
        lit,
        ...(swatch ? { swatch: lit ? HUE.night : swatch } : {}),
        onPress: pick({ project: lit ? null : project }),
      })
    const projectItems = [
      item('project-all', 'All projects', rows.length, !boardPick.project, undefined, null),
      ...[...colors.keys()].map(p => item(`project-${p}`, p, counts.get(p) ?? 0, boardPick.project === p, colors.get(p), p)),
    ]
    const side = (
      <Box flexDirection="column" width={24} flexShrink={0} rowGap={1}>
        <Text bold color={HUE.signal}>HANAHIRA</Text>
        <Text dimColor>PROJECTS</Text>
        <Box flexDirection="column">{projectItems}</Box>
        <Box flexGrow={1} />
        <Text dimColor>Local board</Text>
        {plateButton(kit, {
          key: 'board-clear',
          label: 'Clear',
          title: 'Clear the Board: forget every session',
          tone: INK.label,
          onPress: () => void Promise.all([BOARD_KEY, ...keys].map(k => $.store.delete(k))).then(redraw).catch(() => undefined),
        })}
      </Box>
    )
    const header = (
      <Box flexDirection="row" flexWrap="wrap" columnGap={2} rowGap={1} alignItems="flex-end">
        <Box flexDirection="column">
          <Text dimColor>{`Board / ${boardPick.project ?? 'All projects'}`}</Text>
          <Text bold color={INK.value}>{boardPick.project ?? 'All projects'}</Text>
          <Text dimColor>{`${shown.length} ${shown.length === 1 ? 'session' : 'sessions'} since ${since}`}</Text>
        </Box>
        <Box flexGrow={1} />
        <Box flexDirection="row" columnGap={1} alignItems="center">
          {RANGES.map(r => chip(`range-${r}`, r === 'all' ? 'All' : r, boardPick.range === r, `Show ${r === 'all' ? 'all time' : `the last ${r}`}`, pick({ range: r })))}
        </Box>
      </Box>
    )
    const tabs = (
      <Box flexDirection="row" columnGap={1}>
        {METRICS.map(m => chip(`metric-${m}`, METRIC_LABEL[m], boardPick.metric === m, `Chart ${METRIC_LABEL[m].toLowerCase()}`, pick({ metric: m })))}
      </Box>
    )
    const main = Svg ? (
      <Box flexDirection="column" rowGap={1} flexGrow={1} flexShrink={1} minWidth={0}>
        {header}
        <Svg source={kpiSvg(view.kpis, words, W)} alt={view.kpis.map(k => `${k.label} ${k.value}`).join(' · ')} width={W} height={kpiHeight(W)} isInteractive />
        <Box flexDirection="row" justifyContent="flex-end">{tabs}</Box>
        <Svg
          source={areaSvg(view, boardPick.metric, boardPick.range, W)}
          width={W}
          height={chartHeight(W)}
          alt={`${METRIC_LABEL[boardPick.metric]} by project, daily: ${view.stacks.map(l => `${l.name} ${fmtMetric(boardPick.metric, l.values.reduce((a, b) => a + b, 0))}`).join(', ') || 'no activity'}`}
          isInteractive
        />
        <Svg
          source={lowerSvg(view, colors, heat, W)}
          alt={`Sessions in this range: ${view.sessions.length}. Activity, last 12 weeks: ${heat.activeDays} active days of ${heat.windowDays}, streak ${heat.streak}, average session ${fmtSpan(heat.avgMs)}`}
          width={W}
          height={lowerHeight(W, view.sessions.length)}
          isInteractive
        />
      </Box>
    ) : (
      <Box flexDirection="column" rowGap={1}>
        {header}
        <Box flexDirection="row" columnGap={1}>{METRICS.map(m => chip(`metric-${m}`, METRIC_LABEL[m], boardPick.metric === m, `Chart ${METRIC_LABEL[m].toLowerCase()}`, pick({ metric: m })))}</Box>
        <Text>{view.kpis.map(k => `${k.label} ${k.value}${k.change === null ? '' : ` (${k.change >= 0 ? '+' : ''}${Math.round(k.change)}%)`}`).join('  ·  ')}</Text>
        <Box flexDirection="column">
          {line('head', COLS.map(c => c.head), true)}
          {view.sessions.slice(0, LIST).map(({ row: r, use }) =>
            line(r.id, [fmtWhen(r.lastAt), r.project, r.task ?? '—', fmtSpan(use.ms), fmtCost(use.usd), fmtTokens(use.tokens), String(use.turns)], false, colors.get(r.project)),
          )}
          {view.sessions.length === 0 ? <Text dimColor>No sessions in this range.</Text> : null}
          {view.sessions.length > LIST ? <Text dimColor>{`+${view.sessions.length - LIST} more in this range`}</Text> : null}
        </Box>
      </Box>
    )
    return (
      <Box flexDirection={wide ? 'row' : 'column'} columnGap={3} rowGap={1}>
        {wide ? side : <Box flexDirection="row" flexWrap="wrap" columnGap={1}>{projectItems}</Box>}
        {main}
      </Box>
    )
  })

  // A `Client` that failed on a surface says why in the log; the engine draws the site again.
  on('ui.fault', ($, e, next) => {
    $.ui.log(`${e.surface} ${e.component} ${e.module} [${e.element}] ${e.phase}: ${e.reason}`)
    return next(e)
  })
}
