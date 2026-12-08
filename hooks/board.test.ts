import { describe, expect, test } from 'claude-code/testing'
import { asRows, boardRows, boardTotals, fmtWhen, nextRow } from './board'

const row = (id: string, lastAt: number, extra: Partial<Parameters<typeof nextRow>[1]> = {}) => ({
  id, project: 'p', branch: 'main', task: null, model: 'claude-opus-5-5', level: 'FULL', usd: 1, tokens: 100, out: 10, runMs: 1000, tools: 2, lastAt, ...extra,
})

describe('the Board ledger', () => {
  test("a session's row keeps its first time and task, and counts each turn", () => {
    const first = nextRow(undefined, row('a', 10, { task: 'fix the login' }))
    const second = nextRow(first, row('a', 30, { usd: 2.5 }))
    expect(second).toMatchObject({ task: 'fix the login', turns: 2, firstAt: 10, lastAt: 30, usd: 2.5 })
    // Another session's row, or junk, is no history for this one.
    expect(nextRow(first, row('b', 40))).toMatchObject({ turns: 1, firstAt: 40, task: null })
    expect(nextRow('junk', row('a', 50)).turns).toBe(1)
  })

  test('the board is one row a session, newest first; an older copy of a session gives way', () => {
    const rows = boardRows([nextRow(undefined, row('a', 10)), nextRow(undefined, row('b', 20)), nextRow(undefined, row('a', 30))])
    expect(rows.map(r => [r.id, r.lastAt])).toEqual([['a', 30], ['b', 20]])
  })

  test('a broken stored row is mended or dropped, never NaN or a string sum', () => {
    expect(asRows([null, 1, { id: 'x' }, 'z', { id: '', lastAt: 1 }])).toEqual([])
    const [r] = asRows([{ id: 'y', lastAt: 5, turns: '3', tokens: 'many', model: 7, usd: 'x', runMs: Number.NaN }])
    expect(r).toMatchObject({ id: 'y', turns: 0, tokens: 0, model: null, usd: null, runMs: 0, project: '—', level: 'OFF', firstAt: 5 })
    expect(nextRow({ id: 'y', lastAt: 5, turns: '3' }, row('y', 9)).turns).toBe(1)
    expect(Number.isNaN(boardTotals(asRows([{ id: 'q', lastAt: 1 }])).tokens)).toBe(false)
    expect(asRows({ not: 'a list' })).toEqual([])
  })

  test('totals add every kept row; an unknown cost counts as none', () => {
    const t = boardTotals([nextRow(undefined, row('a', 1)), nextRow(undefined, row('b', 2, { usd: null, tokens: 50 }))])
    expect(t).toEqual({ sessions: 2, usd: 1, tokens: 150, runMs: 2000 })
  })

  test('a time reads short, and a broken one as a dash', () => {
    expect(fmtWhen(new Date(2026, 11, 8, 4, 7).getTime())).toBe('Dec 8 04:07')
    expect(fmtWhen(Number.NaN)).toBe('—')
  })
})
