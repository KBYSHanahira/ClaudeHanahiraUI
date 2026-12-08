// The Board's dashboard: figures summed from each session's day buckets, and the pictures drawn
// from them. Pure, no engine calls, so tests run them as is.
import { type BoardRow, DAYS_KEPT, dayKey } from './board'
import { INK, fmtCost, fmtTokens } from './chat'
import { FACE, esc } from './hud'

export type Range = '7d' | '30d' | '90d' | 'all'
export type Metric = 'ms' | 'usd' | 'tokens'
export const RANGES: readonly Range[] = ['7d', '30d', '90d', 'all']
export const METRICS: readonly Metric[] = ['ms', 'usd', 'tokens']
export const METRIC_LABEL: Record<Metric, string> = { ms: 'Run time', usd: 'Cost', tokens: 'Tokens' }
const RANGE_DAYS: Record<Exclude<Range, 'all'>, number> = { '7d': 7, '30d': 30, '90d': 90 }

/** Project colours, in this order by the project's first session; checked for colour-blind and
 *  dark-surface separation. A seventh project on shares `OTHER`. */
export const SERIES = ['#ea6a1c', '#338ced', '#d28e05', '#00a888', '#9887ef', '#e24d8b'] as const
export const OTHER = '#6f6962'
const SURFACE = '#121110'
const CARD = '#1a1816'
/** Activity, none to most: one orange, dark to bright on the dark ground. */
export const HEAT = ['#24201c', '#4d2a12', '#7f3a0f', '#b8500d', '#ff7a1a'] as const

/** Run time as a person says it: 45s, 12m, 3h 05m, 120h. */
export const fmtSpan = (ms: number) => {
  if (!Number.isFinite(ms) || ms <= 0) return '0m'
  if (ms < 60_000) return `${Math.round(ms / 1000)}s`
  const m = Math.round(ms / 60_000)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  return h >= 100 ? `${h}h` : `${h}h ${String(m % 60).padStart(2, '0')}m`
}
export const fmtMetric = (metric: Metric, v: number) => (metric === 'ms' ? fmtSpan(v) : metric === 'usd' ? fmtCost(v) : fmtTokens(v))

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const atNoon = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y!, m! - 1, d!, 12)
}
/** `Dec 8` for a day key. */
export const fmtDay = (key: string) => {
  const d = atNoon(key)
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`
}
/** `count` day keys ending on `last`, oldest first (calendar days, so a clock change skips none). */
export const daysBack = (last: string, count: number) => {
  const d = atNoon(last)
  d.setDate(d.getDate() - (count - 1))
  const out: string[] = []
  for (let i = 0; i < count; i++) {
    out.push(dayKey(d.getTime()))
    d.setDate(d.getDate() + 1)
  }
  return out
}
const between = (a: string, b: string) => Math.round((atNoon(b).getTime() - atNoon(a).getTime()) / 86_400_000) + 1

/** Each project's colour, held to its project: the order is by first session, so a filter or a new
 *  range never repaints one. */
export const projectColors = (rows: readonly BoardRow[]) => {
  const first = new Map<string, number>()
  for (const r of rows) first.set(r.project, Math.min(first.get(r.project) ?? Infinity, r.firstAt))
  const order = [...first.entries()].sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).map(([p]) => p)
  return new Map(order.map((p, i) => [p, SERIES[i] ?? OTHER] as const))
}

type Use = { ms: number; usd: number; tokens: number; turns: number }
const zero = (): Use => ({ ms: 0, usd: 0, tokens: 0, turns: 0 })
const useOn = (rows: readonly BoardRow[], keys: ReadonlySet<string>) => {
  const sum = zero()
  let sessions = 0
  for (const r of rows) {
    let any = false
    for (const [k, u] of Object.entries(r.days)) {
      if (!keys.has(k)) continue
      any = true
      sum.ms += u.ms
      sum.usd += u.usd
      sum.tokens += u.tokens
      sum.turns += u.turns
    }
    if (any) sessions++
  }
  return { ...sum, sessions }
}

export type Kpi = { key: 'sessions' | Metric; label: string; value: string; change: number | null; spark: number[] }
export type BoardView = {
  days: string[]
  kpis: Kpi[]
  stacks: { name: string; color: string; values: number[] }[]
  sessions: { row: BoardRow; use: Use }[]
}

/** The dashboard's figures for one range, one project (or all) and one charted metric. */
export const boardView = (all: readonly BoardRow[], opts: { range: Range; project: string | null; metric: Metric; now: number }): BoardView => {
  const today = dayKey(opts.now)
  const rows = opts.project ? all.filter(r => r.project === opts.project) : all
  let count: number
  if (opts.range === 'all') {
    const earliest = rows.flatMap(r => Object.keys(r.days)).sort()[0] ?? today
    count = Math.min(DAYS_KEPT, Math.max(7, between(earliest, today)))
  } else count = RANGE_DAYS[opts.range]
  const days = daysBack(today, count)
  const now = new Set(days)
  const before = opts.range === 'all' ? null : new Set(daysBack(days[0]!, count + 1).slice(0, count))
  const cur = useOn(rows, now)
  const prev = before ? useOn(rows, before) : null
  const change = (a: number, b: number | undefined) => (b === undefined || b <= 0 ? null : ((a - b) / b) * 100)
  const perDay = (pick: (u: Use, sessions: number) => number) =>
    days.map(k => {
      const u = useOn(rows, new Set([k]))
      return pick(u, u.sessions)
    })
  const kpis: Kpi[] = [
    { key: 'sessions', label: 'Sessions', value: String(cur.sessions), change: change(cur.sessions, prev?.sessions), spark: perDay((_, s) => s) },
    { key: 'ms', label: 'Run time', value: fmtSpan(cur.ms), change: change(cur.ms, prev?.ms), spark: perDay(u => u.ms) },
    { key: 'usd', label: 'Cost', value: fmtCost(cur.usd), change: change(cur.usd, prev?.usd), spark: perDay(u => u.usd) },
    { key: 'tokens', label: 'Tokens', value: fmtTokens(cur.tokens), change: change(cur.tokens, prev?.tokens), spark: perDay(u => u.tokens) },
  ]
  // One layer a project in its colour order; the projects past the sixth fold into one grey "Other".
  const colors = projectColors(all)
  const layers = new Map<string, { name: string; color: string; values: number[] }>()
  for (const [p, color] of colors) {
    const name = color === OTHER ? 'Other' : p
    if (!layers.has(name)) layers.set(name, { name, color, values: days.map(() => 0) })
  }
  for (const r of rows) {
    const layer = layers.get(colors.get(r.project) === OTHER ? 'Other' : r.project)
    if (!layer) continue
    days.forEach((k, i) => (layer.values[i]! += r.days[k]?.[opts.metric] ?? 0))
  }
  const stacks = [...layers.values()].filter(l => l.values.some(v => v > 0))
  const sessions = rows
    .map(row => ({ row, use: useOn([row], now) }))
    .filter(s => s.use.sessions > 0)
    .sort((a, b) => b.row.lastAt - a.row.lastAt)
  return { days, kpis, stacks, sessions }
}

/** A round step for an axis of four steps: 1, 2 or 5 times a power of ten. */
export const niceStep = (v: number) => {
  if (!(v > 0)) return 1
  const p = 10 ** Math.floor(Math.log10(v))
  return [1, 2, 5, 10].map(m => m * p).find(m => m >= v - 1e-9) ?? 10 * p
}
/** The axis top for a metric's largest day: four round steps, run time in whole minutes or hours. */
export const axisTop = (metric: Metric, max: number) => {
  if (metric !== 'ms') return 4 * niceStep(max / 4)
  const quarter = max / 4 / 60_000
  const minutes = [1, 2, 5, 10, 15, 20, 30].find(m => m >= quarter)
  return 4 * (minutes ?? 60 * niceStep(quarter / 60)) * 60_000
}

const txt = (x: number, y: number, size: number, fill: string, s: string, extra = '') =>
  `<text x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" ${FACE} font-size="${size}" fill="${fill}"${extra}>${esc(s)}</text>`
const open = (w: number, h: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">`
const fix = (n: number) => +n.toFixed(1)

export const BOARD_W = 960

/** The four headline cards: the range's figure, its change on the range before, and its days. */
export const kpiSvg = (kpis: readonly Kpi[], rangeLabel: string, w = BOARD_W) => {
  const gap = 12
  const h = 96
  const cw = (w - gap * (kpis.length - 1)) / kpis.length
  const cards = kpis.map((k, i) => {
    const x = i * (cw + gap)
    const max = Math.max(...k.spark, 0)
    const sw = 80
    const sx = x + cw - 16 - sw
    const pts = k.spark.map((v, j) => `${fix(sx + (k.spark.length > 1 ? (j / (k.spark.length - 1)) * sw : sw / 2))},${fix(56 - (max > 0 ? (v / max) * 26 : 0))}`).join(' ')
    const ch =
      k.change === null
        ? txt(x + 16, 82, 11, INK.detail, rangeLabel === 'All' ? 'all time' : `no ${rangeLabel} before`)
        : txt(x + 16, 82, 11, INK.label, `${k.change >= 0 ? '▲' : '▼'} ${Math.abs(k.change) >= 1000 ? '999+' : Math.round(Math.abs(k.change))}%`) +
          txt(x + 16 + 46, 82, 11, INK.detail, `vs ${rangeLabel} before`)
    return (
      `<rect x="${fix(x + 0.5)}" y="0.5" width="${fix(cw - 1)}" height="${h - 1}" rx="4" fill="${CARD}" stroke="${INK.line}"/>` +
      `<rect x="${fix(x)}" y="14" width="3" height="16" fill="#ff7a1a"/>` +
      txt(x + 16, 26, 11, INK.label, k.label.toUpperCase(), ' letter-spacing="1.2"') +
      txt(x + 16, 58, 26, INK.value, k.value, ' font-weight="700"') +
      ch +
      (max > 0 ? `<polyline points="${pts}" fill="none" stroke="#ff7a1a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : '') +
      `<title>${esc(`${k.label}: ${k.value}`)}</title>`
    )
  })
  return `${open(w, h)}${cards.join('')}</svg>`
}

/** Each project's daily figure stacked, one colour a project, with the legend over it. */
export const areaSvg = (whole: BoardView, metric: Metric, w = BOARD_W) => {
  // Past 120 days a point a week (its first day, the week's sum) keeps the drawing small and readable.
  const step = whole.days.length > 120 ? 7 : 1
  const bins = Array.from({ length: Math.ceil(whole.days.length / step) }, (_, b) => b * step)
  const sumBin = (vs: number[], b: number) => vs.slice(b, b + step).reduce((a, v) => a + v, 0)
  const view = { days: bins.map(b => whole.days[b]!), stacks: whole.stacks.map(l => ({ ...l, values: bins.map(b => sumBin(l.values, b)) })) }
  const h = 280
  const L = 64
  const R = 16
  const T = 44
  const B = 28
  const pw = w - L - R
  const ph = h - T - B
  const n = view.days.length
  const totals = view.days.map((_, i) => view.stacks.reduce((s, l) => s + l.values[i]!, 0))
  const top = axisTop(metric, Math.max(...totals, 0))
  const x = (i: number) => L + (n > 1 ? (i / (n - 1)) * pw : pw / 2)
  const y = (v: number) => T + ph - (v / top) * ph
  let out = open(w, h) + txt(0, 16, 12, INK.label, `${METRIC_LABEL[metric].toUpperCase()} BY PROJECT · ${step > 1 ? 'WEEKLY' : 'DAILY'}`, ' letter-spacing="1.2"')
  // The legend, right-aligned on the title's line.
  let lx = w - R
  const legend = [...view.stacks].reverse().map(l => {
    const name = l.name.length > 22 ? `${l.name.slice(0, 21)}…` : l.name
    lx -= name.length * 6.6 + 30
    return `<rect x="${fix(lx)}" y="7" width="10" height="10" rx="2" fill="${l.color}"/>` + txt(lx + 15, 16, 12, INK.value, name)
  })
  out += legend.join('')
  for (let g = 0; g <= 4; g++) {
    const v = (top / 4) * g
    out += `<line x1="${L}" x2="${w - R}" y1="${fix(y(v))}" y2="${fix(y(v))}" stroke="${INK.line}" stroke-width="1"/>`
    out += txt(L - 8, y(v) + 4, 11, INK.detail, metric === 'usd' && top < 10 ? `$${v.toFixed(Math.min(6, Math.max(2, Math.ceil(-Math.log10(top / 4)))))}` : fmtMetric(metric, v), ' text-anchor="end"')
  }
  const ticks = Math.min(n, 8)
  for (let t = 0; t < ticks; t++) {
    const i = ticks > 1 ? Math.round((t / (ticks - 1)) * (n - 1)) : 0
    out += txt(x(i), h - 8, 11, INK.detail, fmtDay(view.days[i]!), ` text-anchor="${t === 0 ? 'start' : t === ticks - 1 ? 'end' : 'middle'}"`)
  }
  if (!totals.some(v => v > 0)) return `${out}${txt(L + pw / 2, T + ph / 2, 13, INK.label, 'No activity in this range', ' text-anchor="middle"')}</svg>`
  const base = view.days.map(() => 0)
  for (const l of view.stacks) {
    const lower = base.slice()
    l.values.forEach((v, i) => (base[i]! += v))
    const upper = base.map((v, i) => `${fix(x(i))},${fix(y(v))}`)
    const back = lower.map((v, i) => `${fix(x(i))},${fix(y(v))}`).reverse()
    out += `<polygon points="${[...upper, ...back].join(' ')}" fill="${l.color}" fill-opacity="0.88"/>`
    // A thin line of the ground on each layer's top keeps two layers apart.
    out += `<polyline points="${upper.join(' ')}" fill="none" stroke="${SURFACE}" stroke-width="1.5" stroke-linejoin="round"/>`
  }
  // Hover: a column a day, its date and each project's figure.
  const col = n > 1 ? pw / (n - 1) : pw
  view.days.forEach((k, i) => {
    const lines = view.stacks.filter(l => l.values[i]! > 0).map(l => `${l.name}: ${fmtMetric(metric, l.values[i]!)}`)
    out +=
      `<rect x="${fix(x(i) - col / 2)}" y="${T}" width="${fix(col)}" height="${ph}" fill="transparent">` +
      `<title>${esc([`${step > 1 ? `Week of ${fmtDay(k)}` : fmtDay(k)} · ${fmtMetric(metric, totals[i]!)}`, ...lines].join('\n'))}</title></rect>`
  })
  return `${out}</svg>`
}

export type Activity = {
  weeks: string[][]
  ms: Map<string, number>
  activeDays: number
  windowDays: number
  streak: number
  longestStreak: number
  busiest: string | null
  longest: { row: BoardRow; ms: number } | null
  avgMs: number
  avgUsd: number
}

/** The last twelve weeks, Monday first, and what they add up to. */
export const activity = (rows: readonly BoardRow[], now: number, weeks = 12): Activity => {
  const today = atNoon(dayKey(now))
  const monday = new Date(today)
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7) - (weeks - 1) * 7)
  const grid: string[][] = []
  const d = new Date(monday)
  const todayKey = dayKey(now)
  for (let w = 0; w < weeks; w++) {
    const col: string[] = []
    for (let i = 0; i < 7; i++) {
      const k = dayKey(d.getTime())
      if (k <= todayKey) col.push(k)
      d.setDate(d.getDate() + 1)
    }
    grid.push(col)
  }
  const keys = grid.flat()
  const inWindow = new Set(keys)
  const ms = new Map<string, number>()
  const byWeekday = Array(7).fill(0) as number[]
  let longest: Activity['longest'] = null
  let sessions = 0
  let sumMs = 0
  let sumUsd = 0
  for (const r of rows) {
    let mine = 0
    let any = false
    for (const [k, u] of Object.entries(r.days)) {
      if (!inWindow.has(k)) continue
      any = true
      mine += u.ms
      sumUsd += u.usd
      ms.set(k, (ms.get(k) ?? 0) + u.ms)
      byWeekday[atNoon(k).getDay()]! += u.ms
    }
    if (!any) continue
    sessions++
    sumMs += mine
    if (!longest || mine > longest.ms) longest = { row: r, ms: mine }
  }
  const active = (k: string) => (ms.get(k) ?? 0) > 0
  let run = 0
  let longestStreak = 0
  for (const k of keys) {
    run = active(k) ? run + 1 : 0
    longestStreak = Math.max(longestStreak, run)
  }
  // Today not worked yet does not break the streak that ended yesterday.
  let streak = 0
  for (let i = keys.length - 1 - (active(todayKey) ? 0 : 1); i >= 0 && active(keys[i]!); i--) streak++
  const top = Math.max(...byWeekday)
  return {
    weeks: grid,
    ms,
    activeDays: keys.filter(active).length,
    windowDays: keys.length,
    streak,
    longestStreak,
    busiest: top > 0 ? WEEKDAYS[byWeekday.indexOf(top)]! : null,
    longest,
    avgMs: sessions ? sumMs / sessions : 0,
    avgUsd: sessions ? sumUsd / sessions : 0,
  }
}

/** The activity calendar on the left, its six figures on the right. */
/** The activity picture's height, so the pane sizes it without drawing it. */
export const HEAT_H = 200
/** A pointy-top hexagon round (cx, cy), `r` from its centre to a corner. */
const hex = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const t = (Math.PI / 3) * i - Math.PI / 2
    return `${fix(cx + r * Math.cos(t))},${fix(cy + r * Math.sin(t))}`
  }).join(' ')

/** The activity honeycomb on the left (a column a week, a row a weekday, every other row set in by
 *  half a cell), its six figures on the right. */
export const heatSvg = (a: Activity, w = BOARD_W) => {
  const r = 9
  const px = 17.5 // across: a hexagon is √3·r wide, the rest is the gap
  const py = 15.2 // down: rows nest by a quarter of a hexagon
  const pitch = 18 // the room each week takes, which places the figures
  const gx = 36
  const gy = 40
  const h = HEAT_H
  const at = (wi: number, di: number) => [gx + wi * px + (di % 2 ? px / 2 : 0) + px / 2, gy + di * py + r] as const
  const max = Math.max(...a.ms.values(), 0)
  const level = (v: number) => (v <= 0 || max <= 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((v / max) * 4))))
  let out = open(w, h) + txt(0, 16, 12, INK.label, 'ACTIVITY · LAST 12 WEEKS', ' letter-spacing="1.2"')
  ;['Mon', '', 'Wed', '', 'Fri', '', ''].forEach((l, i) => l && (out += txt(0, at(0, i)[1] + 4, 10, INK.detail, l)))
  let lastMonth = -1
  a.weeks.forEach((col, wi) => {
    const first = col[0]
    if (first) {
      const m = atNoon(first).getMonth()
      if (m !== lastMonth) out += txt(gx + wi * px, gy - 8, 10, INK.detail, MONTHS[m]!)
      lastMonth = m
    }
    col.forEach((k, di) => {
      const v = a.ms.get(k) ?? 0
      out +=
        `<polygon points="${hex(...at(wi, di), r)}" fill="${HEAT[level(v)]}" stroke-linejoin="round">` +
        `<title>${esc(`${fmtDay(k)} · ${v > 0 ? fmtSpan(v) : 'no activity'}`)}</title></polygon>`
    })
  })
  const ly = gy + 6 * py + 2 * r + 22
  out += txt(gx, ly + 4, 10, INK.detail, 'Less')
  HEAT.forEach((c, i) => (out += `<polygon points="${hex(gx + 38 + i * 15, ly, 7)}" fill="${c}"/>`))
  out += txt(gx + 38 + HEAT.length * 15, ly + 4, 10, INK.detail, 'More')
  // The figures: three across, two down, right of the calendar.
  const sx = gx + 12 * pitch + 48
  const tw = (w - sx) / 3
  const pct = a.windowDays ? Math.round((a.activeDays / a.windowDays) * 100) : 0
  const task = a.longest ? (a.longest.row.task ?? a.longest.row.project) : ''
  const stats: [string, string, string][] = [
    ['Active days', String(a.activeDays), `of ${a.windowDays} · ${pct}%`],
    ['Streak', `${a.streak} ${a.streak === 1 ? 'day' : 'days'}`, `longest ${a.longestStreak}`],
    ['Busiest day', a.busiest ?? '—', 'by run time'],
    ['Longest session', a.longest ? fmtSpan(a.longest.ms) : '—', task.length > 30 ? `${task.slice(0, 29)}…` : task],
    ['Average session', fmtSpan(a.avgMs), 'run time'],
    ['Average cost', fmtCost(a.avgUsd), 'per session'],
  ]
  stats.forEach(([label, value, sub], i) => {
    const x = sx + (i % 3) * tw
    const y = gy + Math.floor(i / 3) * 68
    out +=
      `<line x1="${fix(x)}" x2="${fix(x)}" y1="${y - 4}" y2="${y + 50}" stroke="${INK.line}"/>` +
      txt(x + 14, y + 8, 11, INK.label, label.toUpperCase(), ' letter-spacing="1.2"') +
      txt(x + 14, y + 32, 20, INK.value, value, ' font-weight="700"') +
      txt(x + 14, y + 48, 11, INK.detail, sub)
  })
  return `${out}</svg>`
}
