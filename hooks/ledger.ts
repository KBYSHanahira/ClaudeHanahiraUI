// What the settings page counts: the chats Claude Code keeps on this machine, as hooks/usage.pl
// adds them up. Pure, like chat.ts and hud.ts.
import { agentUsd } from './agents'
import { clip, HUE, INK, labelWidth, motionStyle, themeStyle } from './chat'
import { esc, FACE } from './hud'

/** A chat's day: `d` the local date, `p` the project's folder, `s` the chat, `at` its last line (ms). */
export type LedgerRow = { d: string; p: string; s: string; at: number; ms: number; usd: number; tok: number; n: number }
export type Ledger = { rows: LedgerRow[]; titles: Map<string, string>; names: Map<string, string>; makers: Map<string, string>; /** Every chat on the machine by its project, those Claude never answered too. */ folders: Map<string, string> }
export type Metric = 'usd' | 'ms' | 'tok'

/** A worktree is its project's; a temporary folder is nobody's, so they all go under one name. */
export const TEMP = 'Temporary folders'
const projectOf = (folder: string) => (/^(\/private)?\/(tmp|var\/folders)(\/|$)/.test(folder) ? TEMP : folder.replace(/[\\/]\.claude[\\/]worktrees[\\/].*$/, ''))

/** usage.pl's lines as rows. A helper agent's file names no folder: it counts for its chat's. */
export const readLedger = (text: string): Ledger => {
  const names = new Map<string, string>()
  const topics = new Map<string, string>()
  const makers = new Map<string, string>()
  const folders = new Map<string, string>()
  const lines = text.split('\n').map(l => l.split('\t'))
  for (const [kind, chat, value] of lines) {
    if (kind === 'T' && chat && value) names.set(chat, value)
    if (kind === 'P' && chat && value) topics.set(chat, value)
    if (kind === 'W' && chat && value) makers.set(chat, value)
    if (kind === 'U' && chat && value && !folders.has(chat)) folders.set(chat, projectOf(value))
  }
  const rows = new Map<string, LedgerRow>()
  for (const [kind, s, , d, model, ...figures] of lines) {
    if (kind !== 'U' || !s || !d || figures.length !== 8) continue
    const f = figures.map(Number)
    if (!f.every(Number.isFinite)) continue
    const [input, output, cacheRead, write, writeLong, ms, n, at] = f as [number, number, number, number, number, number, number, number]
    const p = folders.get(s) ?? 'Unknown folder'
    const row = rows.get(`${s}\n${d}`) ?? { d, p, s, at: 0, ms: 0, usd: 0, tok: 0, n: 0 }
    // An hour's cache write costs twice the input price; the price table's own is the five-minute one.
    const cost = agentUsd(model ?? '', { input: input + writeLong * 2, output, cacheRead, cacheWrite: write })
    rows.set(`${s}\n${d}`, { ...row, at: Math.max(row.at, at * 1000), ms: row.ms + ms, usd: row.usd + (cost ?? 0), tok: row.tok + input + output + cacheRead + write + writeLong, n: row.n + n })
  }
  // A name one session has is its title. One that many share ("Shop") tells none of them apart:
  // there the topic is, and the name stands beside it.
  const shared = new Map<string, number>()
  for (const n of names.values()) shared.set(n, (shared.get(n) ?? 0) + 1)
  const titles = new Map([...topics, ...[...names].filter(([s, n]) => shared.get(n) === 1 || !topics.has(s))])
  return { rows: [...rows.values()].filter(r => r.tok > 0), titles, names, makers, folders }
}

/** Each project's short name: its folder's, with as many of the folders above as tell it from the others. */
export const projectNames = (folders: string[]) => {
  const parts = folders.map(f => f.split(/[\\/]/).filter(Boolean))
  const tail = (p: string[], n: number) => p.slice(-n).join('/')
  return new Map(folders.map((f, i) => {
    const own = parts[i]!
    let n = 1
    while (n < own.length && parts.some((p, j) => j !== i && tail(p, n) === tail(own, n))) n++
    return [f, tail(own, n) || f]
  }))
}

const pad = (n: number) => String(n).padStart(2, '0')
/** The last `count` local dates, oldest first; stepped at noon, so a clock change skips none. */
export const daysBack = (now: number, count: number) => {
  const t = new Date(now)
  return Array.from({ length: count }, (_, i) => {
    const x = new Date(t.getFullYear(), t.getMonth(), t.getDate() - (count - 1 - i), 12)
    return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`
  })
}

type Sums = { ms: number; usd: number; tok: number; n: number }
const sums = (rows: readonly LedgerRow[]): Sums => rows.reduce((t, r) => ({ ms: t.ms + r.ms, usd: t.usd + r.usd, tok: t.tok + r.tok, n: t.n + r.n }), { ms: 0, usd: 0, tok: 0, n: 0 })
const groupBy = (rows: readonly LedgerRow[], key: (r: LedgerRow) => string) => {
  const m = new Map<string, LedgerRow[]>()
  for (const r of rows) {
    const g = m.get(key(r))
    if (g) g.push(r)
    else m.set(key(r), [r])
  }
  return m
}

/**
 * Seven colours in a checked order (neighbours in a stack stay apart for colour-blind eyes, on dark
 * and on light: `LIGHT` in chat.ts holds the light ones); every project after them is `REST`.
 */
export const SERIES = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef'] as const
export const REST = INK.detail
/** A project keeps its colour whatever is picked: they go by what each has cost in all. */
export const projectColors = (rows: readonly LedgerRow[]) =>
  new Map([...groupBy(rows, r => r.p)].map(([p, g]) => [p, sums(g).usd] as const).sort((a, b) => b[1] - a[1]).map(([p], i) => [p, SERIES[i] ?? REST] as const))

export const ACTIVITY_DAYS = 84
/** Everything the page shows for the last `count` days (0: all there are), of one project or of all. */
export const summary = (all: readonly LedgerRow[], now: number, count: number, metric: Metric, project: string | null = null) => {
  const today = daysBack(now, 1)[0]!
  const first = all.reduce((a, r) => (r.d < a ? r.d : a), today)
  const noon = (d: string) => new Date(`${d}T12:00:00`).getTime()
  const span = count || Math.max(7, Math.round((noon(today) - noon(first)) / 86_400_000) + 1)
  const days = daysBack(now, span)
  const own = project === null ? all : all.filter(r => r.p === project)
  const within = (rows: readonly LedgerRow[], from: string, to: string) => rows.filter(r => r.d >= from && r.d <= to)
  const rows = within(own, days[0]!, today)
  // The stretch before it, only where the history reaches back over all of it.
  const past = daysBack(now, span * 2)
  const before = count && first <= past[0]! ? within(own, past[0]!, past[span - 1]!) : null
  const chatsOf = (r: readonly LedgerRow[]) => new Set(r.map(x => x.s)).size
  // Long stretches are drawn by the week, counted back from today.
  const size = span > 100 ? 7 : 1
  const slot = new Map(days.map((d, i) => [d, Math.floor((i + ((size - (span % size)) % size)) / size)]))
  const slots = slot.get(today)! + 1
  const colors = projectColors(all)
  const stacks = [...SERIES, REST].map(color => ({ color, values: new Array<number>(slots).fill(0) }))
  const spark = { usd: new Array<number>(slots).fill(0), ms: new Array<number>(slots).fill(0), tok: new Array<number>(slots).fill(0), chats: new Array<number>(slots).fill(0) }
  const bars = new Map<string, number[]>()
  for (const r of within(all, days[0]!, today)) {
    if (!bars.has(r.p)) bars.set(r.p, new Array<number>(slots).fill(0))
    bars.get(r.p)![slot.get(r.d)!]! += r[metric]
  }
  const met = new Set<string>()
  for (const r of rows) {
    const i = slot.get(r.d)!
    stacks.find(s => s.color === colors.get(r.p))!.values[i]! += r[metric]
    for (const k of ['usd', 'ms', 'tok'] as const) spark[k][i]! += r[k]
    // A chat over several days of one week is one there.
    if (!met.has(`${i}\n${r.s}`)) spark.chats[i]! += 1
    met.add(`${i}\n${r.s}`)
  }
  const chats = [...groupBy(rows, r => r.s)].map(([s, g]) => ({ s, p: g[0]!.p, at: Math.max(...g.map(r => r.at)), ...sums(g) })).sort((a, b) => b.at - a.at)
  const activityDays = daysBack(now, ACTIVITY_DAYS)
  const perDay = groupBy(within(own, activityDays[0]!, today), r => r.d)
  const activity = activityDays.map(d => sums(perDay.get(d) ?? [])[metric])
  let run = 0
  let longest = 0
  for (const v of activity) longest = Math.max(longest, (run = v > 0 ? run + 1 : 0))
  // A day not worked yet does not end the run that reached yesterday.
  let streak = 0
  for (let i = activity.length - (activity.at(-1)! > 0 ? 1 : 2); i >= 0 && activity[i]! > 0; i--) streak++
  const top = Math.max(0, ...activity)
  return {
    days,
    size,
    stacks: stacks.filter(s => s.values.some(v => v > 0)),
    spark,
    total: { ...sums(rows), chats: chats.length },
    before: before && { ...sums(before), chats: chatsOf(before) },
    // Every project of the stretch, whichever is picked: the list one picks from.
    projects: [...groupBy(within(all, days[0]!, today), r => r.p)].map(([p, g]) => ({ p, color: colors.get(p)!, bars: bars.get(p)!, chats: chatsOf(g), at: Math.max(...g.map(r => r.at)), ...sums(g) })).sort((a, b) => b[metric] - a[metric]),
    colors,
    chats,
    activity: { days: activityDays, values: activity, active: activity.filter(v => v > 0).length, streak, longest, busiest: top > 0 ? { d: activityDays[activity.indexOf(top)]!, value: top } : null },
  }
}

// The charts. Those with `none` stretch to their box, so they hold no words and no round marks.
const wideSvg = (height: number, body: string) => ({ svg: `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="${height}" viewBox="0 0 2400 ${height}" preserveAspectRatio="none">${body}${themeStyle(body)}</svg>`, width: 2400, height })
const px = (n: number) => n.toFixed(1)

/** A column a day (or week), each project's share in its colour with a gap between, over a half and a top line. */
export const stackSvg = (stacks: { color: string; values: number[] }[], height = 220) => {
  const n = stacks[0]?.values.length ?? 0
  const top = Math.max(0, ...Array.from({ length: n }, (_, i) => stacks.reduce((t, s) => t + s.values[i]!, 0)))
  const step = 2400 / Math.max(1, n)
  const room = height - 2
  const line = (y: number) => `<rect x="0" y="${y}" width="2400" height="1" fill="${INK.line}"/>`
  let body = line(0) + line(height / 2)
  for (let i = 0; i < n && top > 0; i++) {
    let y = height - 1
    for (const s of stacks) {
      const h = (s.values[i]! / top) * room
      if (h <= 0) continue
      y -= h
      body += `<rect x="${px(i * step + step * 0.12)}" y="${px(y)}" width="${px(step * 0.76)}" height="${px(Math.max(1, h - 2))}" fill="${s.color}"/>`
    }
  }
  return wideSvg(height, body + line(height - 1))
}

/** A figure's course over the stretch, under the figure. */
export const sparkSvg = (values: number[], height = 36) => {
  const top = Math.max(0, ...values)
  const at = (v: number, i: number) => `${px((i / Math.max(1, values.length - 1)) * 2400)} ${px(height - 2 - (top > 0 ? v / top : 0) * (height - 5))}`
  const line = values.map(at).join('L')
  return wideSvg(height, `<path d="M0 ${height}L${line}L2400 ${height}Z" fill="${HUE.clay}" fill-opacity=".14"/><path d="M${line}" fill="none" stroke="${HUE.clay}" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`)
}

/** A project's course in its row: a bar a day (or week), against its own highest. */
export const barsSvg = (values: number[], color: string) => {
  const [width, height] = [190, 24]
  const top = Math.max(0, ...values)
  const step = width / Math.max(1, values.length)
  const body = values.map((v, i) => (v > 0 ? `<rect x="${px(i * step)}" y="${px(height - Math.max(1.5, (v / top) * height))}" width="${px(Math.max(0.8, step * 0.68))}" height="${px(Math.max(1.5, (v / top) * height))}" fill="${color}"/>` : '')).join('') + `<rect y="${height - 0.5}" width="${width}" height="0.5" fill="${INK.detail}"/>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}${themeStyle(body)}</svg>`, width, height }
}

/** One cell of a honeycomb, its middle at x, y. */
const cell = (x: number, y: number, r: number, look: string) => {
  const [w, h] = [px(r * 0.866), px(r / 2)]
  return `<path d="M${px(x)} ${px(y - r)}l${w} ${h}v${px(r)}l-${w} ${h}l-${w} -${h}v${px(-r)}z" ${look}/>`
}

/** At work: a light that runs through a strip of honeycomb. With reduced motion the strip stands still. */
export const waitSvg = () => {
  const [cells, beat] = [11, 1600]
  const body = Array.from({ length: cells * 2 }, (_, i) => {
    const [col, row] = [i % cells, Math.floor(i / cells)]
    const at = col + row / 2
    return cell(10 + at * 20, 11 + row * 17.4, 10.4, `class="wait" fill="${HUE.clay}" style="animation-delay:-${Math.round(beat - (at / cells) * beat)}ms"`)
  }).join('')
  const [width, height] = [cells * 20 + 10, 40]
  const motion = motionStyle(`@keyframes wait{0%,45%,100%{opacity:.18}15%{opacity:1}}.wait{opacity:.35;animation:wait ${beat}ms ease-in-out infinite}`)
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}${motion}${themeStyle(body)}</svg>`, width, height }
}

/** Twelve weeks as a honeycomb: a row a weekday from Monday, a week a step to the right, brighter by the day's figure. */
export const activitySvg = (days: string[], values: number[]) => {
  // `pitch` from cell to cell; every other row sits half a cell in, so the rows close up.
  const [pitch, rise, left] = [20, 17.4, 32]
  const top = Math.max(0, ...values)
  const shift = (new Date(`${days[0]}T12:00:00`).getDay() + 6) % 7
  const cols = Math.ceil((days.length + shift) / 7)
  const hex = (x: number, y: number, r: number, level: number) =>
    cell(x, y, r, level ? `fill="${HUE.clay}" fill-opacity="${[0, 0.35, 0.55, 0.78, 1][level]}"` : `fill="${INK.track}" fill-opacity=".45"`)
  const word = (x: number, y: number, text: string, anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}" ${FACE} font-size="11.5" fill="${INK.detail}">${text}</text>`
  const width = left + cols * pitch + pitch / 2
  const middle = (row: number) => 11 + row * rise
  const foot = middle(6) + 30
  const body =
    [['Mon', 0], ['Wed', 2], ['Fri', 4]].map(([d, row]) => word(0, middle(row as number) + 4, d as string)).join('') +
    values
      .map((v, i) => {
        const [week, row] = [Math.floor((i + shift) / 7), (i + shift) % 7]
        return hex(left + (week + 0.5 + (row % 2) / 2) * pitch, middle(row), 10.4, v > 0 ? Math.min(4, Math.ceil((v / top) * 4)) : 0)
      })
      .join('') +
    word(width - 106, foot + 4, 'Less', 'end') +
    [0, 1, 2, 3, 4].map(l => hex(width - 94 + l * 14, foot, 6.8, l)).join('') +
    word(width, foot + 4, 'More', 'end')
  const height = Math.ceil(foot + 8)
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}${themeStyle(body)}</svg>`, width, height }
}

/** The mark that ties a name to its colour. */
export const dotSvg = (color: string) => {
  const body = `<circle cx="5" cy="10" r="4.5" fill="${color}"/>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="10" height="20" viewBox="0 0 10 20">${body}${themeStyle(body)}</svg>`, width: 10, height: 20 }
}

/** Who made a session, in gold: a picture, so that it stays readable on a light page too. */
export const makerSvg = (name: string) => {
  const text = clip(name, 24)
  const width = Math.ceil(labelWidth(text, 13, true)) + 4
  const body = `<text x="0" y="14.5" ${FACE} font-size="13" font-weight="700" fill="${HUE.sand}">${esc(text)}</text>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="20" viewBox="0 0 ${width} 20">${body}${themeStyle(body)}</svg>`, width, height: 20 }
}
