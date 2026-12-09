import { describe, expect, test } from 'claude-code/testing'
import { asRows, dayKey, nextRow } from './board'
import { OTHER, SERIES, activity, areaSvg, axisTop, boardView, daysBack, fmtSpan, heatSvg, kpiSvg, lowerSvg, projectColors, sessionsSvg } from './boardview'

const DAY = 86_400_000
const NOW = new Date(2026, 11, 8, 15).getTime()
const row = (id: string, project: string, lastAt: number, runMs: number, usd = 1, tokens = 100) => ({
  id, project, branch: null, task: `task ${id}`, model: null, level: 'FULL', usd, tokens, out: 0, runMs, tools: 0, lastAt,
})

describe('the Board day buckets', () => {
  test("each turn adds only what grew since the last one to that day's bucket", () => {
    const a = nextRow(undefined, row('a', 'p', NOW - DAY, 60_000, 1, 100))
    const b = nextRow(a, row('a', 'p', NOW, 90_000, 1.5, 300))
    expect(b.days[dayKey(NOW - DAY)]).toEqual({ ms: 60_000, usd: 1, tokens: 100, turns: 1 })
    expect(b.days[dayKey(NOW)]).toEqual({ ms: 30_000, usd: 0.5, tokens: 200, turns: 1 })
    // A counter that started over (a reload) counts whole, never negative.
    const c = nextRow(b, row('a', 'p', NOW + 1000, 5_000, 0.2, 50))
    expect(c.days[dayKey(NOW)]).toMatchObject({ ms: 35_000, tokens: 250, turns: 2 })
  })

  test('a row an earlier version kept puts all of it on its last day', () => {
    const [r] = asRows([{ id: 'old', lastAt: NOW, runMs: 5000, usd: 2, tokens: 9, turns: 3 }])
    expect(r!.days).toEqual({ [dayKey(NOW)]: { ms: 5000, usd: 2, tokens: 9, turns: 3 } })
    expect(asRows([{ id: 'x', lastAt: NOW, days: { 'not-a-day': { ms: 1 }, '2026-12-01': { ms: 'x' } } }])[0]!.days).toEqual({
      '2026-12-01': { ms: 0, usd: 0, tokens: 0, turns: 0 },
    })
  })
})

describe('the Board dashboard', () => {
  const rows = [
    nextRow(undefined, row('a', 'alpha', NOW, 600_000, 2)),
    nextRow(undefined, row('b', 'beta', NOW - 10 * DAY, 300_000, 1)),
    nextRow(undefined, row('c', 'alpha', NOW - 40 * DAY, 100_000, 4)),
  ]

  test('a range sums its own days and compares with the range before', () => {
    const v = boardView(rows, { range: '7d', project: null, metric: 'ms', now: NOW })
    expect(v.days).toHaveLength(7)
    expect(v.days.at(-1)).toBe(dayKey(NOW))
    expect(v.kpis.map(k => k.value)).toEqual(['1', '10m', '$2.00', '100'])
    expect(v.kpis[1]!.change).toBe(100) // 10m this week against 5m the week before
    const all = boardView(rows, { range: 'all', project: null, metric: 'usd', now: NOW })
    expect(all.kpis[0]!.value).toBe('3')
    expect(all.kpis.every(k => k.change === null)).toBe(true)
    expect(all.days[0]).toBe(dayKey(NOW - 40 * DAY))
  })

  test('a project filter keeps each colour on its project', () => {
    const colors = projectColors(rows)
    expect(colors.get('alpha')).toBe(SERIES[0]) // alpha's first session is the oldest
    const v = boardView(rows, { range: '30d', project: 'beta', metric: 'ms', now: NOW })
    expect(v.stacks.map(l => [l.name, l.color])).toEqual([['beta', SERIES[1]]])
    expect(v.sessions.map(s => s.row.id)).toEqual(['b'])
  })

  test('a seventh project shares the grey Other', () => {
    const many = Array.from({ length: 8 }, (_, i) => nextRow(undefined, row(`s${i}`, `p${i}`, NOW - (8 - i) * 1000, 1000)))
    expect(projectColors(many).get('p7')).toBe(OTHER)
    const v = boardView(many, { range: '7d', project: null, metric: 'ms', now: NOW })
    expect(v.stacks.map(l => l.name)).toEqual(['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'Other'])
    expect(v.stacks.at(-1)!.values.at(-1)).toBe(2000)
  })

  test('streaks, busiest day and averages over twelve weeks', () => {
    const r = [0, 1, 2, 5].map(d => nextRow(undefined, row(`d${d}`, 'p', NOW - d * DAY, 60_000 * (d + 1), 1)))
    const a = activity(r, NOW)
    expect(a.activeDays).toBe(4)
    expect(a.streak).toBe(3)
    expect(a.longestStreak).toBe(3)
    expect(a.longest!.ms).toBe(360_000)
    expect(a.busiest).toEqual({ day: dayKey(NOW - 5 * DAY), ms: 360_000 })
    expect(a.avgUsd).toBe(1)
    expect(a.weeks.flat().at(-1)).toBe(dayKey(NOW))
    // Nothing yet today leaves yesterday's streak standing.
    expect(activity(r.slice(1), NOW).streak).toBe(2)
  })

  test('the pictures draw, empty or full, and escape names', () => {
    const v = boardView([nextRow(undefined, row('x', '<b>&', NOW, 1000))], { range: '7d', project: null, metric: 'ms', now: NOW })
    for (const svg of [kpiSvg(v.kpis, '7 days'), areaSvg(v, 'ms'), sessionsSvg(v, projectColors([])), heatSvg(activity([], NOW)), lowerSvg(v, projectColors([]), activity([], NOW))]) {
      expect(svg.startsWith('<svg')).toBe(true)
      expect(svg.length).toBeLessThan(131072)
    }
    expect(areaSvg(v, 'ms')).toContain('&lt;b&gt;&amp;')
    expect(areaSvg(boardView([], { range: '7d', project: null, metric: 'ms', now: NOW }), 'ms')).toContain('No activity')
    // Eight projects busy every day for 400 days still fit the engine's limit, a point a week.
    const busy = Array.from({ length: 8 }, (_, p) => {
      let r: ReturnType<typeof nextRow> | undefined
      for (let d = 399; d >= 0; d--) r = nextRow(r, row(`b${p}`, `proj${p}`, NOW - d * DAY, (400 - d) * 60_000, (400 - d) * 0.37, (400 - d) * 1234))
      return r!
    })
    for (const m of ['ms', 'usd', 'tokens'] as const) {
      const svg = areaSvg(boardView(busy, { range: 'all', project: null, metric: m, now: NOW }), m)
      expect(svg.length).toBeLessThan(131072)
      expect(svg).toContain('weekly')
    }
    // Tiny costs still label the axis apart.
    const tiny = boardView([nextRow(undefined, row('t', 'p', NOW, 1, 0.003))], { range: '7d', project: null, metric: 'usd', now: NOW })
    expect(areaSvg(tiny, 'usd')).toContain('$0.004')
  })

  test('axis tops and spans are round', () => {
    expect(axisTop('ms', 90 * 60_000)).toBe(120 * 60_000)
    expect(axisTop('ms', 7 * 3_600_000)).toBe(8 * 3_600_000)
    expect(axisTop('usd', 3.3)).toBe(4)
    expect(fmtSpan(45_000)).toBe('45s')
    expect(fmtSpan(185 * 60_000)).toBe('3h 05m')
    expect(daysBack('2026-03-01', 3)).toEqual(['2026-02-27', '2026-02-28', '2026-03-01'])
  })
})
