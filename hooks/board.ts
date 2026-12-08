// The band's Board: pure builders, no engine calls, so tests run them as is.

/** One session on the Board: its latest figures, kept across sessions in `$.store`. */
export type BoardRow = {
  id: string
  project: string
  branch: string | null
  task: string | null
  model: string | null
  level: string
  usd: number | null
  tokens: number
  out: number
  runMs: number
  tools: number
  turns: number
  firstAt: number
  lastAt: number
  /** What the session spent on each local day (`YYYY-MM-DD`): the Board's charts sum these. */
  days: Record<string, DayUse>
}

/** One session's use on one day. */
export type DayUse = { ms: number; usd: number; tokens: number; turns: number }

/** A local day as `YYYY-MM-DD`, the key of `days`. */
export const dayKey = (ms: number) => {
  const d = new Date(ms)
  if (!Number.isFinite(d.getTime())) return '1970-01-01'
  const two = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

/** How many days back a session keeps its day buckets. */
export const DAYS_KEPT = 400

/** How many sessions the Board keeps, newest first. */
export const BOARD_MAX = 100

/** A stored ledger as rows, whatever an older version or a hand edit left there: each field of the
 *  wrong type becomes its empty value, and an entry with no id or time is dropped. */
export const asRows = (v: unknown): BoardRow[] => {
  if (!Array.isArray(v)) return []
  const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : 0)
  const str = (x: unknown) => (typeof x === 'string' && x ? x : null)
  return v.flatMap(raw => {
    const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
    if (typeof r.id !== 'string' || !r.id || typeof r.lastAt !== 'number' || !Number.isFinite(r.lastAt)) return []
    const usd = typeof r.usd === 'number' && Number.isFinite(r.usd) ? r.usd : null
    // A row an earlier version kept has no days: all of it lands on its last day.
    const days: Record<string, DayUse> = {}
    if (r.days && typeof r.days === 'object' && !Array.isArray(r.days)) {
      for (const [k, raw] of Object.entries(r.days as Record<string, unknown>)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !raw || typeof raw !== 'object') continue
        const u = raw as Record<string, unknown>
        days[k] = { ms: num(u.ms), usd: num(u.usd), tokens: num(u.tokens), turns: num(u.turns) }
      }
    } else days[dayKey(r.lastAt)] = { ms: num(r.runMs), usd: usd ?? 0, tokens: num(r.tokens), turns: num(r.turns) }
    return [{
      id: r.id,
      project: str(r.project) ?? '—',
      branch: str(r.branch),
      task: str(r.task),
      model: str(r.model),
      level: str(r.level) ?? 'OFF',
      usd,
      tokens: num(r.tokens),
      out: num(r.out),
      runMs: num(r.runMs),
      tools: num(r.tools),
      turns: num(r.turns),
      firstAt: num(r.firstAt) || r.lastAt,
      lastAt: r.lastAt,
      days,
    }]
  })
}

/** This session's row brought up to date from the one it had: its first time and task kept, one more
 *  turn, and what it spent since then added to today's bucket. A figure lower than before means the
 *  counter started over (a reload), so all of it is new. */
export const nextRow = (had: unknown, row: Omit<BoardRow, 'turns' | 'firstAt' | 'days'>): BoardRow => {
  const old = asRows([had])[0]
  const same = old && old.id === row.id ? old : undefined
  const grew = (now: number, was: number | undefined) => (was === undefined ? now : now >= was ? now - was : now)
  const key = dayKey(row.lastAt)
  const days = { ...(same?.days ?? {}) }
  const had1 = days[key] ?? { ms: 0, usd: 0, tokens: 0, turns: 0 }
  days[key] = {
    ms: had1.ms + grew(row.runMs, same?.runMs),
    usd: had1.usd + grew(row.usd ?? 0, same ? (same.usd ?? 0) : undefined),
    tokens: had1.tokens + grew(row.tokens, same?.tokens),
    turns: had1.turns + 1,
  }
  const oldest = dayKey(row.lastAt - DAYS_KEPT * 86_400_000)
  for (const k of Object.keys(days)) if (k < oldest) delete days[k]
  return { ...row, task: row.task ?? same?.task ?? null, turns: (same?.turns ?? 0) + 1, firstAt: same?.firstAt ?? row.lastAt, days }
}

/** Every kept row, newest first, one per session (a later copy of a session replaces an earlier one). */
export const boardRows = (values: readonly unknown[]): BoardRow[] => {
  const byId = new Map<string, BoardRow>()
  for (const r of asRows(values)) if ((byId.get(r.id)?.lastAt ?? -Infinity) < r.lastAt) byId.set(r.id, r)
  return [...byId.values()].sort((a, b) => b.lastAt - a.lastAt)
}

/** The Board's totals: sessions, spend and tokens across every kept row. */
export const boardTotals = (rows: readonly BoardRow[]) => ({
  sessions: rows.length,
  usd: rows.reduce((s, r) => s + (r.usd ?? 0), 0),
  tokens: rows.reduce((s, r) => s + r.tokens, 0),
  runMs: rows.reduce((s, r) => s + r.runMs, 0),
})

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** A row's time, local and short: `Dec 8 04:57`. */
export const fmtWhen = (ms: number) => {
  const d = new Date(ms)
  if (!Number.isFinite(d.getTime())) return '—'
  const two = (n: number) => String(n).padStart(2, '0')
  return `${MONTHS[d.getMonth()]} ${d.getDate()} ${two(d.getHours())}:${two(d.getMinutes())}`
}
