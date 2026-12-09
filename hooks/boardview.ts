// The Board's dashboard: figures summed from each session's day buckets, and the pictures drawn
// from them. Pure, no engine calls, so tests run them as is.
import { type BoardRow, DAYS_KEPT, dayKey, fmtWhen } from './board'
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

const MONO = 'font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace"'
const SANS = 'font-family="ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif"'
const txt = (x: number, y: number, size: number, fill: string, s: string, extra = '') =>
  `<text x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" ${FACE} font-size="${size}" fill="${fill}"${extra}>${esc(s)}</text>`
const num = (x: number, y: number, size: number, fill: string, s: string, extra = '') =>
  `<text x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" ${MONO} font-size="${size}" fill="${fill}"${extra}>${esc(s)}</text>`
const sans = (x: number, y: number, size: number, fill: string, s: string, extra = '') =>
  `<text x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" ${SANS} font-size="${size}" fill="${fill}"${extra}>${esc(s)}</text>`
const open = (w: number, h: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">`
const fix = (n: number) => +n.toFixed(1)
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)
const card = (w: number, h: number) => `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="14" fill="${CARD}" stroke="${INK.line}"/>`
const UP = '#3ddc97'
const DOWN = '#ef6a5a'

/** A smooth curve through the points (Catmull-Rom, each control held between its segment's two ends so
 *  a curve never dips under a flat run). */
const curve = (p: readonly (readonly [number, number])[]) => {
  if (p.length < 2) return ''
  const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, Math.min(a, b)), Math.max(a, b))
  let d = `M${fix(p[0]![0])},${fix(p[0]![1])}`
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i]!
    const p1 = p[i]!
    const p2 = p[i + 1]!
    const p3 = p[i + 2] ?? p2
    const c1y = clamp(p1[1] + (p2[1] - p0[1]) / 6, p1[1], p2[1])
    const c2y = clamp(p2[1] - (p3[1] - p1[1]) / 6, p1[1], p2[1])
    d += `C${fix(p1[0] + (p2[0] - p0[0]) / 6)},${fix(c1y)} ${fix(p2[0] - (p3[0] - p1[0]) / 6)},${fix(c2y)} ${fix(p2[0])},${fix(p2[1])}`
  }
  return d
}
const gradient = (id: string, color: string, top: number, bottom: number) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${top}"/><stop offset="1" stop-color="${color}" stop-opacity="${bottom}"/></linearGradient>`

/** The dashboard's width, and its pictures' sizes inside it. */
export const BOARD_W = 800
export const SESS_W = 490
export const ACT_W = 298
export const KPI_H = 150
export const CHART_H = 380
export const CARD_H = 490
export const SESSION_ROWS = 8
/** Under 680 wide the list shows fewer rows, so the stacked pair stays short. */
const NARROW_ROWS = 5
const narrowH = (sessions: number) => 92 + Math.max(2, Math.min(NARROW_ROWS, sessions)) * 46 + 36
const KPI_COLOR: Record<Kpi['key'], string> = { sessions: '#7b83ff', ms: UP, usd: '#ff9a3d', tokens: '#c06bff' }

/** `7d` as it reads in a sentence. */
export const rangeWords = (r: Range) => (r === 'all' ? 'All' : `${RANGE_DAYS[r]} days`)

/** The four headline cards: the range's figure, its change on the range before, and its days drawn
 *  as a soft curve along the card's foot. */
export const kpiSvg = (kpis: readonly Kpi[], rangeLabel: string, w = BOARD_W) => {
  const gap = 12
  // Four across when there is room, two by two when there is not.
  const compact = w < 640
  const H = compact ? 118 : KPI_H
  const fs = compact ? 22 : 30
  const across = w >= 440 ? kpis.length : 2
  const rowsN = Math.ceil(kpis.length / across)
  const total = rowsN * H + (rowsN - 1) * gap
  const cw = (w - gap * (across - 1)) / across
  const cards = kpis.map((k, i) => {
    const x = (i % across) * (cw + gap)
    const y0 = Math.floor(i / across) * (H + gap)
    const c = KPI_COLOR[k.key]
    const max = Math.max(...k.spark, 0)
    const top = compact ? 76 : 104
    const base = H - 6
    const pts = k.spark.map((v, j) => [x + (k.spark.length > 1 ? (j / (k.spark.length - 1)) * cw : cw / 2), base - (max > 0 ? (v / max) * (base - top) : 0)] as const)
    const line = curve(pts)
    const spark =
      max > 0 && pts.length > 1
        ? `<g clip-path="url(#kc${i})"><path d="${line}L${fix(x + cw)},${H}L${fix(x)},${H}Z" fill="url(#kg${i})"/><path d="${line}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`
        : ''
    const valueW = k.value.length * fs * 0.6
    const vy = compact ? 62 : 70
    const sy = compact ? 86 : 94
    const delta = k.change === null ? '' : `${k.change >= 0 ? '↑' : '↓'}${Math.abs(k.change) >= 1000 ? '999+' : Math.round(Math.abs(k.change))}%`
    // The change sits after the figure when it fits, else it leads the line under it.
    const fits = valueW + 20 + delta.length * 8 + 12 <= cw
    const chip = delta && fits ? sans(x + 20 + valueW + 6, vy, 12, k.change! >= 0 ? UP : DOWN, delta, ' font-weight="600"') : ''
    const sub = k.change === null ? (rangeLabel === 'All' ? 'all time' : compact ? 'no prior period' : `no ${rangeLabel} before`) : `vs ${compact ? 'prev' : 'previous'} ${rangeLabel}`
    return (
      `<g transform="translate(0,${y0})"><defs><clipPath id="kc${i}"><rect x="${fix(x)}" y="0" width="${fix(cw)}" height="${H}" rx="14"/></clipPath>${gradient(`kg${i}`, c, 0.38, 0.02)}</defs>` +
      `<rect x="${fix(x + 0.5)}" y="0.5" width="${fix(cw - 1)}" height="${H - 1}" rx="14" fill="${CARD}" stroke="${INK.line}"/>` +
      spark +
      `<circle cx="${fix(x + 24)}" cy="30" r="4" fill="${c}"/>` +
      sans(x + 36, 34, compact ? 13 : 14, INK.label, k.label) +
      num(x + 20, vy, fs, INK.value, k.value, ' font-weight="600"') +
      chip +
      (delta && !fits ? sans(x + 20, sy, 12, k.change! >= 0 ? UP : DOWN, `${delta} ${sub}`, ' font-weight="600"') : sans(x + 20, sy, 12, INK.detail, sub)) +
      `<title>${esc(`${k.label}: ${k.value}`)}</title></g>`
    )
  })
  return `${open(w, total)}${cards.join('')}</svg>`
}

/** Each project's daily figure as soft layers, one colour a project: the range's total on top, a dot a
 *  session on its day, the projects as chips along the foot. */
export const areaSvg = (whole: BoardView, metric: Metric, range: Range = '30d', w = BOARD_W) => {
  // Past 120 days a point a week (its first day, the week's sum) keeps the drawing small and readable.
  const step = whole.days.length > 120 ? 7 : 1
  const bins = Array.from({ length: Math.ceil(whole.days.length / step) }, (_, b) => b * step)
  const sumBin = (vs: number[], b: number) => vs.slice(b, b + step).reduce((a, v) => a + v, 0)
  const view = { days: bins.map(b => whole.days[b]!), stacks: whole.stacks.map(l => ({ ...l, values: bins.map(b => sumBin(l.values, b)) })) }
  const h = chartHeight(w)
  const L = 28
  const R = 28
  const T = 118
  const PB = h - 92
  const pw = w - L - R
  const ph = PB - T
  const n = view.days.length
  const totals = view.days.map((_, i) => view.stacks.reduce((s, l) => s + l.values[i]!, 0))
  const sum = totals.reduce((a, v) => a + v, 0)
  const top = axisTop(metric, Math.max(...totals, 0))
  const x = (i: number) => L + (n > 1 ? (i / (n - 1)) * pw : pw / 2)
  const y = (v: number) => PB - (v / top) * ph
  let out = open(w, h) + card(w, h)
  let labels = ''
  for (let g = 1; g <= 4; g += 1) {
    const v = (top / 4) * g
    labels += `<line x1="${L}" x2="${w - R}" y1="${fix(y(v))}" y2="${fix(y(v))}" stroke="${INK.line}" stroke-width="1" stroke-dasharray="2 5"/>`
    labels += txt(L, y(v) - 5, 11, INK.detail, metric === 'usd' && top < 10 ? `$${v.toFixed(Math.min(6, Math.max(2, Math.ceil(-Math.log10(top / 4)))))}` : fmtMetric(metric, v))
  }
  out += sans(28, 42, 14, INK.label, `${METRIC_LABEL[metric]}, ${range === 'all' ? 'all time' : `last ${rangeWords(range)}`}${step > 1 ? ' · weekly' : ''}`)
  out += num(28, 88, 36, INK.value, fmtMetric(metric, sum), ' font-weight="600"')
  const dotsY = h - 66
  const ticks = Math.min(n, 6)
  for (let t = 0; t < ticks; t++) {
    const i = ticks > 1 ? Math.round((t / (ticks - 1)) * (n - 1)) : 0
    out += txt(x(i), h - 46, 11, INK.detail, fmtDay(view.days[i]!), ` text-anchor="${t === 0 ? 'start' : t === ticks - 1 ? 'end' : 'middle'}"`)
  }
  if (!totals.some(v => v > 0)) return `${out}${labels}${sans(w / 2, T + ph / 2, 14, INK.label, 'No activity in this range', ' text-anchor="middle"')}</svg>`
  const base = view.days.map(() => 0)
  let defs = '<defs>'
  let layers = ''
  view.stacks.forEach((l, li) => {
    const lower = base.slice()
    l.values.forEach((v, i) => (base[i]! += v))
    const upper = base.map((v, i) => [x(i), y(v)] as const)
    const back = lower.map((v, i) => [x(i), y(v)] as const).reverse()
    defs += gradient(`ag${li}`, l.color, 0.95, 0.62)
    layers += `<path d="${curve(upper)}${curve(back).replace(/^M/, 'L')}Z" fill="url(#ag${li})"/>`
    // A thin line of the ground on each layer's top keeps two layers apart.
    layers += `<path d="${curve(upper)}" fill="none" stroke="${CARD}" stroke-width="1.2" stroke-linejoin="round"/>`
  })
  out += `${defs}</defs>${layers}${labels}`
  // The session strip: a dot on the day a session last ran, in its project's colour.
  const colorOf = new Map(view.stacks.map(l => [l.name, l.color]))
  out += `<line x1="${L}" x2="${w - R}" y1="${dotsY}" y2="${dotsY}" stroke="${INK.line}"/>`
  for (const { row } of whole.sessions) {
    const idx = whole.days.indexOf(dayKey(row.lastAt))
    if (idx < 0) continue
    out += `<circle cx="${fix(x(Math.floor(idx / step)))}" cy="${dotsY}" r="3.5" fill="${colorOf.get(row.project) ?? colorOf.get('Other') ?? OTHER}"><title>${esc(`${row.task ?? row.project} · ${fmtWhen(row.lastAt)}`)}</title></circle>`
  }
  // The projects, as chips.
  let cx = L
  for (const l of view.stacks) {
    const name = cut(l.name, 16)
    const cw = name.length * 7.2 + 40
    if (cx + cw > w - R) break
    out += `<rect x="${fix(cx)}" y="${h - 36}" width="${fix(cw)}" height="26" rx="9" fill="#211f1c" stroke="${INK.line}"/><circle cx="${fix(cx + 14)}" cy="${h - 23}" r="4" fill="${l.color}"/>` + sans(cx + 26, h - 18.5, 13, INK.value, name)
    cx += cw + 8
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

/** The session list: task and project, then the range's run time, cost, tokens and turns, a thin bar
 *  under each in its project's colour. */
export const sessionsSvg = (whole: BoardView, colors: ReadonlyMap<string, string>, w = SESS_W, rowsMax = SESSION_ROWS, h = CARD_H) => {
  const rowsH = 46
  const head = 92
  const shown = whole.sessions.slice(0, rowsMax)
  const maxMs = Math.max(...shown.map(s => s.use.ms), 1)
  const right = w - 22
  const room = Math.max(8, Math.floor((right - 172 - 64 - 22) / 7.6))
  const cols = [
    ['RUN', right - 172],
    ['COST', right - 110],
    ['TOKENS', right - 50],
    ['TURNS', right],
  ] as const
  let out = open(w, h) + card(w, h) + sans(22, 40, 16, INK.value, 'Sessions', ' font-weight="600"') + sans(22 + 86, 40, 15, INK.detail, String(whole.sessions.length))
  out += txt(22, 76, 10, INK.detail, 'SESSION')
  for (const [name, cx] of cols) out += txt(cx, 76, 10, INK.detail, name, ' text-anchor="end"')
  out += `<line x1="22" x2="${w - 22}" y1="${head - 6}" y2="${head - 6}" stroke="${INK.line}"/>`
  if (shown.length === 0) out += sans(w / 2, 220, 14, INK.label, 'No sessions in this range', ' text-anchor="middle"')
  shown.forEach(({ row, use }, i) => {
    const y0 = head + i * rowsH
    const c = colors.get(row.project) ?? OTHER
    out +=
      sans(22, y0 + 18, 14, INK.value, cut(row.task ?? '—', room)) +
      sans(22, y0 + 33, 12, INK.detail, cut(`${row.project} · ${fmtWhen(row.lastAt)}`, room + 4)) +
      `<rect x="22" y="${y0 + 38}" width="${fix(Math.max(4, (use.ms / maxMs) * 60))}" height="3" rx="1.5" fill="${c}"/>` +
      num(cols[0][1], y0 + 24, 13, INK.value, fmtSpan(use.ms), ' text-anchor="end"') +
      num(cols[1][1], y0 + 24, 13, INK.value, fmtCost(use.usd), ' text-anchor="end"') +
      num(cols[2][1], y0 + 24, 13, INK.value, fmtTokens(use.tokens), ' text-anchor="end"') +
      num(cols[3][1], y0 + 24, 13, INK.value, String(use.turns), ' text-anchor="end"') +
      (i < shown.length - 1 ? `<line x1="22" x2="${w - 22}" y1="${y0 + rowsH - 2}" y2="${y0 + rowsH - 2}" stroke="${INK.line}" stroke-opacity="0.55"/>` : '') +
      `<title>${esc(`${row.task ?? row.project}\n${row.project} · ${fmtWhen(row.lastAt)}`)}</title>`
  })
  if (whole.sessions.length > rowsMax) out += txt(22, h - 14, 11, INK.detail, `+${whole.sessions.length - rowsMax} more in this range`)
  return `${out}</svg>`
}

export type Activity = {
  weeks: string[][]
  ms: Map<string, number>
  activeDays: number
  windowDays: number
  streak: number
  longestStreak: number
  busiest: { day: string; ms: number } | null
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
  let busiest: Activity['busiest'] = null
  for (const [day, v] of ms) if (v > 0 && (!busiest || v > busiest.ms)) busiest = { day, ms: v }
  return {
    weeks: grid,
    ms,
    activeDays: keys.filter(active).length,
    windowDays: keys.length,
    streak,
    longestStreak,
    busiest,
    longest,
    avgMs: sessions ? sumMs / sessions : 0,
    avgUsd: sessions ? sumUsd / sessions : 0,
  }
}

/** A pointy-top hexagon round (cx, cy), `r` from its centre to a corner. */
const hex = (cx: number, cy: number, r: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const t = (Math.PI / 3) * i - Math.PI / 2
    return `${fix(cx + r * Math.cos(t))},${fix(cy + r * Math.sin(t))}`
  }).join(' ')

/** The activity card: the twelve-week honeycomb (a column a week, a row a weekday, every other row set
 *  in by half a cell), two headline figures, and four figures in rows. */
export const heatSvg = (a: Activity, w = ACT_W) => {
  const r = 9
  const px = 17.5 // across: a hexagon is √3·r wide, the rest is the gap
  const py = 15.2 // down: rows nest by a quarter of a hexagon
  const gx = 46
  const gy = 104
  const at = (wi: number, di: number) => [gx + wi * px + (di % 2 ? px / 2 : 0) + px / 2, gy + di * py + r] as const
  const max = Math.max(...a.ms.values(), 0)
  const level = (v: number) => (v <= 0 || max <= 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((v / max) * 4))))
  let out = open(w, CARD_H) + card(w, CARD_H) + sans(22, 40, 16, INK.value, 'Activity', ' font-weight="600"') + sans(22, 60, 12, INK.detail, 'Run time per day, last 12 weeks')
  ;['Mon', '', 'Wed', '', 'Fri', '', ''].forEach((l, i) => l && (out += txt(22, at(0, i)[1] + 4, 10, INK.detail, l)))
  let lastMonth = -1
  a.weeks.forEach((col, wi) => {
    const first = col[0]
    if (first) {
      const m = atNoon(first).getMonth()
      if (m !== lastMonth) out += txt(gx + wi * px, gy - 10, 10, INK.detail, MONTHS[m]!)
      lastMonth = m
    }
    col.forEach((k, di) => {
      const v = a.ms.get(k) ?? 0
      out +=
        `<polygon points="${hex(...at(wi, di), r)}" fill="${HEAT[level(v)]}" stroke-linejoin="round">` +
        `<title>${esc(`${fmtDay(k)} · ${v > 0 ? fmtSpan(v) : 'no activity'}`)}</title></polygon>`
    })
  })
  const ly = gy + 6 * py + 2 * r + 20
  out += txt(gx, ly + 4, 10, INK.detail, 'Less')
  HEAT.forEach((c, i) => (out += `<polygon points="${hex(gx + 36 + i * 15, ly, 6)}" fill="${c}"/>`))
  out += txt(gx + 36 + HEAT.length * 15, ly + 4, 10, INK.detail, 'More')
  const pct = a.windowDays ? Math.round((a.activeDays / a.windowDays) * 100) : 0
  const sy = ly + 40
  out +=
    txt(22, sy, 11, INK.label, 'ACTIVE DAYS', ' letter-spacing="1"') +
    num(22, sy + 30, 26, INK.value, String(a.activeDays), ' font-weight="600"') +
    sans(22, sy + 48, 12, UP, `${pct}%`, ' font-weight="600"') +
    sans(22 + String(pct).length * 7.4 + 22, sy + 48, 12, INK.detail, `of ${a.windowDays} days`) +
    txt(w / 2 + 14, sy, 11, INK.label, 'STREAK', ' letter-spacing="1"') +
    num(w / 2 + 14, sy + 30, 26, INK.value, `${a.streak} ${a.streak === 1 ? 'day' : 'days'}`, ' font-weight="600"') +
    sans(w / 2 + 14, sy + 48, 12, INK.detail, `longest ${a.longestStreak} ${a.longestStreak === 1 ? 'day' : 'days'}`)
  const rows: [string, string][] = [
    ['Busiest day', a.busiest ? `${fmtDay(a.busiest.day)} · ${fmtSpan(a.busiest.ms)}` : '—'],
    ['Longest session', a.longest ? fmtSpan(a.longest.ms) : '—'],
    ['Average per session', fmtSpan(a.avgMs)],
    ['Average cost per session', fmtCost(a.avgUsd)],
  ]
  const ry = sy + 66
  rows.forEach(([label, value], i) => {
    const y = ry + i * 34
    out += `<line x1="22" x2="${w - 22}" y1="${y}" y2="${y}" stroke="${INK.line}"/>` + sans(22, y + 22, 13, INK.label, label) + num(w - 22, y + 22, 13, INK.value, value, ' text-anchor="end"')
  })
  return `${out}</svg>`
}

/** The session list and the activity card as one picture, so the pair scales as a unit: side by side
 *  from 680 wide, one over the other below. */
export const lowerSvg = (whole: BoardView, colors: ReadonlyMap<string, string>, a: Activity, w = BOARD_W) => {
  const at = (svg: string, x: number, y: number) => svg.replace('<svg xmlns="http://www.w3.org/2000/svg"', `<svg x="${x}" y="${y}"`)
  if (w >= 680) return `${open(w, CARD_H)}${at(sessionsSvg(whole, colors, w - ACT_W - 12), 0, 0)}${at(heatSvg(a, ACT_W), w - ACT_W, 0)}</svg>`
  const nh = narrowH(whole.sessions.length)
  return `${open(w, nh + CARD_H + 12)}${at(sessionsSvg(whole, colors, w, NARROW_ROWS, nh), 0, 0)}${at(heatSvg(a, w), 0, nh + 12)}</svg>`
}

/** The picture width, in px, for a pane `columns` cells wide with or without the project column. */
export const boardWidth = (columns: number, side: boolean) => Math.min(1000, Math.max(320, Math.floor((columns - (side ? 31 : 4)) * 7.2)))

/** The heights of the two pictures whose size follows their width. */
export const kpiHeight = (w: number) => {
  const h = w < 640 ? 118 : KPI_H
  return w >= 440 ? h : h * 2 + 12
}
export const lowerHeight = (w: number, sessions: number) => (w >= 680 ? CARD_H : narrowH(sessions) + CARD_H + 12)
export const chartHeight = (w: number) => Math.round(Math.min(CHART_H, Math.max(300, w * 0.5)))
