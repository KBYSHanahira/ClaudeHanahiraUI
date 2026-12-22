import { describe, expect, test } from 'claude-code/testing'

import { keepCards, addUsage, asList, clip, limitLabel, shortLimitLabel, sameLimits, scopedLimits, streamChars, toUsage, learnCompact, weeklyModel } from './register'

describe('clip', () => {
  test('clip shortens with an ellipsis', () => {
    expect(clip('abcdef', 4)).toBe('abc…')
    expect(clip('abc', 4)).toBe('abc')
  })

  test('clip cuts between whole characters and never runs past n', () => {
    expect(clip('🚀'.repeat(20), 4)).toBe('🚀🚀🚀…')
    expect(clip('👩‍💻'.repeat(5), 3)).toBe('👩‍💻👩‍💻…')
    expect(clip('ที่นี่ที่นี่', 3)).toBe('ที่นี่…')
    expect(clip('🚀🚀', 2)).toBe('🚀🚀')
    expect(clip('abcdef', 0)).toBe('')
  })
})

describe('limit names', () => {
  test('limitLabel names the windows', () => {
    expect(limitLabel('five_hour')).toBe('5-hour limit')
    expect(limitLabel('seven_day')).toBe('7-day limit')
    expect(limitLabel('other')).toBe('other')
    expect(shortLimitLabel('five_hour')).toBe('5h limit')
    expect(shortLimitLabel('seven_day')).toBe('7d limit')
    expect(shortLimitLabel('spend_limit')).toBe('spend limit')
  })
})


describe('asList', () => {
  test('passes a real list through', () => {
    const a = [{ id: 'x' }]
    expect(asList(a)).toEqual(a as never)
    // An element that is no card (null, no id) is dropped, so no reader of the list can throw on it.
    expect(asList([null, { id: 'x' }, { name: 'n' }, 3])).toEqual([{ id: 'x' }] as never)
  })

  test('turns anything else a stored value might be into an empty list', () => {
    for (const bad of [undefined, null, 0, 5, 'x', {}, { length: 2 }, true]) expect(asList(bad)).toEqual([])
  })
})

describe('addUsage', () => {
  test('adds a response to the running counts', () => {
    const u = { input_tokens: 10, output_tokens: 20, cache_read_input_tokens: 30, cache_creation_input_tokens: 40 }
    expect(addUsage({ input: 1, output: 2, cacheRead: 3, cacheWrite: 4 }, u)).toEqual({ input: 11, output: 22, cacheRead: 33, cacheWrite: 44 })
  })

  test('a field the response leaves out adds nothing, so the total never turns NaN', () => {
    const t = addUsage({ input: 5, output: 5, cacheRead: 5, cacheWrite: 5 }, { input_tokens: 1, output_tokens: 2 })
    expect(t).toEqual({ input: 6, output: 7, cacheRead: 5, cacheWrite: 5 })
    expect(addUsage({}, { input_tokens: 1, output_tokens: 1, cache_read_input_tokens: null, cache_creation_input_tokens: NaN })).toEqual({ input: 1, output: 1, cacheRead: 0, cacheWrite: 0 })
    expect(addUsage({ input: 3 }, null)).toEqual({ input: 3, output: 0, cacheRead: 0, cacheWrite: 0 })
  })

  test('keeps the other fields of what it adds to', () => {
    expect(addUsage({ id: 'a1', input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }, { input_tokens: 2 })).toEqual({ id: 'a1', input: 2, output: 0, cacheRead: 0, cacheWrite: 0 })
  })
})

describe('scopedLimits', () => {
  const body = (limits: unknown) => JSON.stringify({ five_hour: { utilization: 10 }, seven_day: { utilization: 29 }, limits })
  test('reads each week counted for one model as a seven_day_<model> limit', () => {
    expect(scopedLimits(body([{ kind: 'weekly_scoped', group: 'weekly', percent: 35, resets_at: '2026-11-15T18:00:00.000Z', scope: { model: { display_name: 'Fable' } } }]))).toEqual([
      { kind: 'seven_day_fable', percentUsed: 35, resetsAt: '2026-11-15T18:00:00.000Z' },
    ])
    expect(weeklyModel('seven_day_fable')).toBe('fable')
    expect(weeklyModel('seven_day')).toBeNull()
  })
  test('takes a reset in seconds, rounds to a decimal, and names a model with spaces', () => {
    const [l] = scopedLimits(body([{ kind: 'weekly_scoped', percent: 12.345, resets_at: 1_800_000_000, scope: { model: { display_name: 'Fable 5.2' } } }]))
    expect(l).toEqual({ kind: 'seven_day_fable_5_2', percentUsed: 12.3, resetsAt: new Date(1_800_000_000_000).toISOString() })
    expect(weeklyModel(l!.kind)).toBe('fable 5 2')
  })
  test('gives none for anything that is not that answer, and never a guessed figure', () => {
    expect(scopedLimits('')).toEqual([])
    expect(scopedLimits('<html>')).toEqual([])
    expect(scopedLimits('null')).toEqual([])
    expect(scopedLimits(JSON.stringify({ seven_day: { utilization: 29 } }))).toEqual([])
    expect(scopedLimits(body('x'))).toEqual([])
    expect(scopedLimits(body([null, 1, { kind: 'weekly' }, { kind: 'weekly_scoped', percent: 'x', scope: { model: { display_name: 'Fable' } } }, { kind: 'weekly_scoped', percent: NaN, scope: { model: { display_name: 'Fable' } } }, { kind: 'weekly_scoped', percent: 5, scope: {} }]))).toEqual([])
  })
  test('keeps one reading a model, and none without a reset is refused', () => {
    const rows = [{ kind: 'weekly_scoped', percent: 5, scope: { model: { display_name: 'Fable' } } }, { kind: 'weekly_scoped', percent: 9, scope: { model: { display_name: 'fable' } } }]
    expect(scopedLimits(body(rows))).toEqual([{ kind: 'seven_day_fable', percentUsed: 5 }])
  })
})

describe('sameLimits', () => {
  const a = [{ kind: 'five_hour', percentUsed: 19, resetsAt: 'x' }, { kind: 'seven_day', percentUsed: 30 }]
  test('the same reading is the same, whatever list holds it', () => {
    expect(sameLimits(a, a.map(l => ({ ...l })))).toBe(true)
    expect(sameLimits([], [])).toBe(true)
  })
  test('a moved share, a new reset or another window is a change', () => {
    expect(sameLimits(a, [{ ...a[0]!, percentUsed: 20 }, a[1]!])).toBe(false)
    expect(sameLimits(a, [{ ...a[0]!, resetsAt: 'y' }, a[1]!])).toBe(false)
    expect(sameLimits(a, a.slice(0, 1))).toBe(false)
  })
})


describe('agent cards kept', () => {
  const card = (id: string, status: 'running' | 'done') => ({ id, name: id, type: 'x', model: '', effort: null, background: true, status, startedAt: 0, endedAt: null, tools: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0 })
  test('a running card is never trimmed, however many newer ones finished', () => {
    const list = [card('long', 'running'), ...Array.from({ length: 15 }, (_, i) => card(`s${i}`, 'done'))]
    const kept = keepCards(list as never)
    expect(kept.length).toBe(12)
    expect(kept[0]!.id).toBe('long')
    expect(kept.at(-1)!.id).toBe('s14')
  })
  test('more running cards than the cap: all of them stay', () => {
    const list = Array.from({ length: 14 }, (_, i) => card(`r${i}`, 'running'))
    expect(keepCards(list as never).length).toBe(14)
  })
})

describe('streamChars', () => {
  test('counts text, thinking and tool input', () => {
    expect(streamChars({ kind: 'text', text: 'abc' })).toBe(3)
    expect(streamChars({ kind: 'thinking', text: 'ab' })).toBe(2)
    expect(streamChars({ kind: 'input', json: '{"a":1}' })).toBe(7)
  })
  test('a piece with no string adds 0 and does not throw (Mythos thinking)', () => {
    expect(streamChars({ kind: 'thinking' })).toBe(0)
    expect(streamChars({ kind: 'thinking', text: undefined })).toBe(0)
    expect(streamChars({ kind: 'input', json: null })).toBe(0)
  })
  test('other pieces are not counted', () => {
    expect(streamChars({ kind: 'tool-done' })).toBeNull()
  })
})

describe('toUsage', () => {
  test('a missing field is null, never a throw or NaN', () => {
    expect(toUsage(null)).toEqual({ usd: null, percent: null, tokens: null, window: null, limits: [] })
    // A compaction window below the model's is the one the context is measured against.
    expect(toUsage({ context: { tokens: 225_000, window: 1_000_000, percent: 23 } }, 400_000)).toMatchObject({ tokens: 225_000, window: 400_000, percent: 56 })
    expect(toUsage({ context: { tokens: 225_000, window: 200_000, percent: 100 } }, 400_000)).toMatchObject({ window: 200_000, percent: 100 })
    expect(toUsage({ context: { tokens: 225_000, window: 1_000_000, percent: 23 } }, null)).toMatchObject({ window: 1_000_000, percent: 23 })
  })

  test('the compaction window is read again when it changes, at once when forced', async () => {
    let raw = 400_000
    let t = 1_000_000
    let asks = 0
    const $ = { clock: { now: async () => t }, session: { usage: async () => (asks++, { context: { window: 1_000_000, breakdown: { rawMaxTokens: raw } } }) } } as never
    expect(await learnCompact($, true)).toBe(true)
    expect(toUsage({ context: { tokens: 200_000, window: 1_000_000 } }).window).toBe(400_000)
    raw = 500_000
    expect(await learnCompact($)).toBe(false) // within 10 s: not asked
    expect(asks).toBe(1)
    expect(await learnCompact($, true)).toBe(true) // a change of setting forces it
    expect(toUsage({ context: { tokens: 200_000, window: 1_000_000 } })).toMatchObject({ window: 500_000, percent: 40 })
    t += 10_000
    expect(await learnCompact($)).toBe(false) // asked again, unchanged
    expect(asks).toBe(3)
    expect(toUsage({ context: { percent: 40, tokens: 80_000 }, rateLimits: [null, { kind: 'five_hour', percentUsed: 12 }, { percentUsed: 3 }] })).toEqual({
      usd: null, percent: 40, tokens: 80_000, window: null, limits: [{ kind: 'five_hour', percentUsed: 12 }],
    })
  })
  test('scopedLimits takes a reset in seconds, milliseconds or ISO, and drops one it cannot read', () => {
    const row = (resets_at: unknown) => JSON.stringify({ limits: [{ kind: 'weekly_scoped', percent: 5, resets_at, scope: { model: { display_name: 'Mythos' } } }] })
    expect(scopedLimits(row(1_800_000_000))[0]?.resetsAt).toBe('2027-01-15T08:00:00.000Z')
    expect(scopedLimits(row(1_800_000_000_000))[0]?.resetsAt).toBe('2027-01-15T08:00:00.000Z')
    expect(scopedLimits(row(1.8e19))[0]).toEqual({ kind: 'seven_day_mythos', percentUsed: 5 })
  })
})
