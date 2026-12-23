import { describe, expect, test } from 'claude-code/testing'

import type { Agent } from '../types'
import { fmtClock, HUE, INK, LIGHT, labelWidth, MOTION } from './chat'
import { AGENT_CHIP, agentSpec, SHELL_COLOR, accentFor, agentChipParts, kindLabel, settledStatus, shellFates, taskNotices, agentStats, agentUsd, prettyModel, totalTokens, usd, visibleAgents } from './agents'

/** Rounded to cents: the engine's test kit has no toBeCloseTo. */
const cents = (v: number | null) => (v === null ? null : Math.round(v * 100) / 100)

const mk = (over: Partial<Agent> = {}): Agent => ({
  id: 'a1',
  name: 'Build the landing page',
  type: 'general-purpose',
  model: 'claude-opus-5-5',
  effort: null,
  background: true,
  status: 'running',
  startedAt: 1000,
  endedAt: null,
  tools: 0,
  input: 0,
  output: 0,
  cacheRead: 0,
  cacheWrite: 0,
  ...over,
})

describe('accent and model name', () => {
  test('the accent follows the effort when it is known, else the model family, else grey', () => {
    expect(accentFor('low', 'x')).toBe(HUE.sky)
    expect(accentFor('medium', 'x')).toBe(HUE.sand)
    expect(accentFor('high', 'x')).toBe(HUE.clay)
    expect(accentFor('xhigh', 'x')).toBe(HUE.brick)
    expect(accentFor('max', 'x')).toBe(HUE.brick)
    expect(accentFor(null, 'claude-haiku-5-5')).toBe(HUE.sky)
    expect(accentFor(null, 'claude-sonnet-5-5')).toBe(HUE.sand)
    expect(accentFor(null, 'claude-opus-5-5')).toBe(HUE.clay)
    expect(accentFor(null, 'claude-fable-5-2')).toBe(HUE.brick)
    expect(accentFor(null, 'mystery')).toBe(INK.label)
  })

  test('prettyModel reads the current naming', () => {
    expect(prettyModel('claude-opus-5-5')).toBe('Opus 5.5')
    expect(prettyModel('claude-sonnet-4-6')).toBe('Sonnet 4.6')
    expect(prettyModel('claude-fable-5-1')).toBe('Fable 5.1')
    expect(prettyModel('claude-haiku-4-5-20251001')).toBe('Haiku 4.5')
    expect(prettyModel('claude-opus-4-20250514')).toBe('Opus 4')
  })

  test('prettyModel reads the older naming order and ignores a date', () => {
    expect(prettyModel('claude-3-5-haiku-20241022')).toBe('Haiku 3.5')
    expect(prettyModel('claude-3-opus-20240229')).toBe('Opus 3')
  })

  test('a bare alias is the family; anything unreadable is shown exactly as given', () => {
    expect(prettyModel('haiku')).toBe('Haiku')
    expect(prettyModel('Sonnet')).toBe('Sonnet')
    expect(prettyModel('gpt-x-9')).toBe('gpt-x-9')
    expect(prettyModel('claude-haiku-20241022')).not.toContain('20241022 ')
  })
})

describe('cost', () => {
  const c = { input: 1_000_000, output: 1_000_000, cacheRead: 0, cacheWrite: 0 }

  test('an unknown model has no price: null, never another model\'s', () => {
    expect(agentUsd('mystery-model', c)).toBeNull()
    expect(agentUsd('', c)).toBeNull()
  })

  test('prices by version, as the pricing page lists them', () => {
    expect(cents(agentUsd('claude-sonnet-5-5', c))).toBe(12)
    expect(cents(agentUsd('claude-haiku-5-5', c))).toBe(0.6)
    expect(cents(agentUsd('claude-opus-5-5', c))).toBe(24)
    expect(cents(agentUsd('claude-opus-4-5', c))).toBe(30)
    expect(cents(agentUsd('claude-opus-4-1', c))).toBe(90)
    expect(cents(agentUsd('claude-fable-5-1', c))).toBe(60)
    expect(cents(agentUsd('claude-3-5-haiku-20241022', c))).toBe(4.8)
    expect(cents(agentUsd('claude-mythos-5-1', c))).toBe(60)
  })

  test('Opus 5.6 and Sonnet 5.6 have a price of their own: input, output, cache reads, cache writes', () => {
    const each = (model: string) => (['input', 'output', 'cacheRead', 'cacheWrite'] as const).map(k => cents(agentUsd(model, { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, [k]: 1_000_000 })))
    expect(each('claude-opus-5-6')).toEqual([4, 20, 0.2, 5])
    expect(each('claude-sonnet-5-6')).toEqual([2, 10, 0.1, 2.5])
  })

  test('a bare alias is the newest version; a version the table lacks is null', () => {
    expect(cents(agentUsd('opus', c))).toBe(24)
    expect(agentUsd('claude-opus-9-9', c)).toBeNull()
  })

  test('cache tokens use their own rates, and totals add up', () => {
    expect(cents(agentUsd('claude-fable-5-1', { input: 0, output: 0, cacheRead: 1_000_000, cacheWrite: 1_000_000 }))).toBe(12.75)
    // Sonnet 5.5 cache reads are $0.10/MTok, half of Opus 5.5's.
    expect(cents(agentUsd('claude-sonnet-5-5', { input: 0, output: 0, cacheRead: 1_000_000, cacheWrite: 0 }))).toBe(0.1)
    // Fable 5.2 and Mythos 5.2: $8 in, $40 out, $0.20 cache reads, $10 cache writes.
    expect(cents(agentUsd('claude-fable-5-2', { input: 1_000_000, output: 1_000_000, cacheRead: 1_000_000, cacheWrite: 1_000_000 }))).toBe(58.2)
    expect(cents(agentUsd('claude-mythos-5-2', { input: 1_000_000, output: 0, cacheRead: 0, cacheWrite: 0 }))).toBe(8)
    // The bare alias means the newest version.
    expect(cents(agentUsd('fable', { input: 1_000_000, output: 0, cacheRead: 0, cacheWrite: 0 }))).toBe(8)
    expect(totalTokens({ input: 1, output: 2, cacheRead: 3, cacheWrite: 4 })).toBe(10)
    expect(usd(0.29)).toBe('$0.29')
    expect(usd(0.001)).toBe('$0.00')
    expect(usd(null)).toBe('—')
  })
})

describe('visibleAgents', () => {
  test('running first, then recently finished, newest first, capped', () => {
    const list = [
      mk({ id: 'old', status: 'done', endedAt: 1000 }),
      mk({ id: 'fresh', status: 'done', endedAt: 290_000 }),
      mk({ id: 'run', status: 'running' }),
      mk({ id: 'fresher', status: 'done', endedAt: 295_000 }),
    ]
    const { shown, more } = visibleAgents(list, 300_000, { max: 3, keepMs: 120_000 })
    expect(shown.map(a => a.id)).toEqual(['run', 'fresher', 'fresh'])
    expect(more).toBe(0)
    expect(visibleAgents(list, 300_000, { max: 2 }).more).toBe(1)
  })

  test('nothing running and nothing recent is an empty strip', () => {
    expect(visibleAgents([mk({ status: 'done', endedAt: 1 })], 999_999).shown).toEqual([])
  })

  test('a finished card still leaves after the clock steps back past it', () => {
    expect(visibleAgents([mk({ status: 'done', endedAt: 1000 })], -1e6, { keepMs: 3000 }).shown).toEqual([])
    expect(visibleAgents([mk({ status: 'done', endedAt: 1000 })], 999, { keepMs: 3000 }).shown.length).toBe(1)
  })

  test('a max below zero shows nothing and counts every agent as more', () => {
    const list = Array.from({ length: 5 }, (_, i) => mk({ id: `a${i}` }))
    expect(visibleAgents(list, 0, { max: -1 })).toMatchObject({ shown: [], more: 5 })
  })
})

describe('agent card', () => {

  test('a running card carries no ticking clock, so its stats line holds still between events', () => {
    expect(agentStats(mk({ startedAt: 0 }))).toBe(agentStats(mk({ startedAt: 0 })))
    expect(agentStats(mk({ startedAt: 0 }))).toContain('working')
  })

  test('a long stats line is cut in its figures, never in the time', () => {
    const line = agentStats(mk({ status: 'done', startedAt: 0, endedAt: 36_000_000, tools: 12345, output: 1e10 }))
    expect(line.length).toBeLessThanOrEqual(40)
    expect(line.endsWith(` · ${fmtClock(36_000_000)}`)).toBe(true)
  })

  test('counts that are no reading show a dash, not NaN or a cost', () => {
    expect(agentStats(mk({ input: NaN }))).toBe('0 tools · — · — · working')
    expect(agentUsd('claude-opus-5-5', mk({ output: -5 }))).toBeNull()
  })

  test('a time that is no reading shows a dash, not NaN', () => {
    const line = agentStats(mk({ status: 'done', startedAt: NaN, endedAt: 5000 }))
    expect(line.endsWith(' · —')).toBe(true)
    expect(line).not.toContain('NaN')
    expect(usd(NaN)).toBe('—')
    expect(usd(Infinity)).toBe('—')
  })
})

/** The name as the card shows it. */
const nameOf = (svg: string) => /y="19"[^>]*>([^<]*)</.exec(svg)![1]!

describe('the card as drawn', () => {
  test('its three pictures are the chip height and lie edge to edge', () => {
    const p = agentChipParts(mk(), { padBottom: 4 })
    expect(p.lead.width + p.body.width + p.mark.width).toBe(AGENT_CHIP.W)
    expect(p.lead.height).toBe(AGENT_CHIP.H + 4)
    expect(p.body.height).toBe(AGENT_CHIP.H + 4)
    expect(p.mark.height).toBe(AGENT_CHIP.H + 4)
  })

  test('the same agent draws the same card', () => {
    expect(agentChipParts(mk()).body.svg).toBe(agentChipParts(mk()).body.svg)
  })

  test('a running mark is one picture whatever the figures do: no figure, no clock in it', () => {
    const at = (tools: number, tps: number) => agentChipParts(mk({ tools, tps, input: tools * 1000 }), { motion: true })
    expect(at(1, 20).mark.svg).toBe(at(9, 140).mark.svg)
    const mark = at(1, 20).mark.svg
    expect(mark).toContain('infinite')
    expect(mark).toContain('class="spin"')
    expect(mark).toContain('prefers-reduced-motion: reduce')
  })

  test('the frame and the stage are one drawing under every picture, so the cuts never show', () => {
    const { W, H, stageW } = AGENT_CHIP
    const p = agentChipParts(mk())
    const under = (svg: string) => /<svg[^>]*>(<rect[^>]*>.*?<\/g><path[^>]*>)/.exec(svg)![1]!
    expect(under(p.lead.svg)).toContain(`width="${W - 1}" height="${H - 1}"`)
    expect(under(p.body.svg)).toBe(under(p.lead.svg))
    expect(under(p.mark.svg)).toBe(under(p.lead.svg))
    expect(p.lead.width).toBe(stageW)
  })

  test('an agent is an octopus in its effort colour; a background command is a terminal', () => {
    const lead = (o: Partial<Agent>) => agentChipParts(mk(o)).lead.svg
    expect(lead({ effort: 'low' })).toContain('class="blink"')
    expect(lead({ effort: 'low' })).toContain(`<path fill="${HUE.sky}"`)
    expect(lead({ kind: 'shell', model: '' })).toContain('class="cursor"')
    expect(lead({ kind: 'shell', model: '' })).not.toContain('class="blink"')
  })

  test('every colour it draws in follows the light theme', () => {
    const swapped = new Set(Object.keys(LIGHT))
    for (const a of [mk(), mk({ effort: 'low' }), mk({ effort: 'medium', status: 'done', endedAt: 5 }), mk({ effort: 'xhigh', status: 'error', endedAt: 5 }), mk({ status: 'stopped', endedAt: 5 }), mk({ kind: 'shell', model: '' }), mk({ model: 'mystery' })]) {
      const p = agentChipParts(a, { motion: true })
      for (const svg of [p.body.svg, p.mark.svg]) {
        for (const m of svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/gi)) expect(swapped.has(m[1]!)).toBe(true)
      }
    }
  })

  test('the stage is in the accent while the card runs, then in the colour of how it ended', () => {
    const under = (o: Partial<Agent>) => agentChipParts(mk({ effort: 'low', ...o })).mark.svg
    expect(under({})).toContain(`fill="${HUE.sky}" fill-opacity="0.13"`)
    for (const [status, color] of [['done', HUE.moss], ['error', HUE.brick], ['stopped', HUE.sand]] as const) {
      const svg = under({ status, endedAt: 5 })
      expect(svg).toContain(`fill="${color}" fill-opacity="0.13"`)
      expect(svg).not.toContain(HUE.sky)
    }
  })

  test('a long name is fitted to its room before the state, and escaped', () => {
    const name = 'Research competitor launches & write up a long report'
    const shown = nameOf(agentChipParts(mk({ name })).body.svg)
    expect(shown.length).toBeLessThan(name.length)
    expect(shown.endsWith('…')).toBe(true)
    expect(agentChipParts(mk({ name: 'a<b' })).body.svg).toContain('a&lt;b')
  })
  test('a stored record with no name, or a status it does not know, still draws a card', () => {
    for (const o of [{ name: undefined }, { name: null }, { name: 5 }, { status: 'constructor' }, { status: 'weird' }]) {
      const p = agentChipParts(mk(o as never))
      for (const svg of [p.lead.svg, p.body.svg, p.mark.svg]) expect(svg).not.toContain('undefined')
    }
  })
  test('Thai marks over and under a letter take no room, so a Thai name is not cut early', () => {
    const name = 'ตรวจหน้าตั้งค่าที่ปรับใหม่'
    expect(nameOf(agentChipParts(mk({ name })).body.svg)).toBe(name)
  })
  test('the chip says how fast the agent answers, once that is measured', () => {
    expect(agentChipParts(mk({ tps: 142 })).body.svg).toContain('142 tok/s')
    expect(agentChipParts(mk({ tps: null })).body.svg).not.toContain('tok/s')
    expect(agentChipParts(mk({ kind: 'shell', tps: 90 })).body.svg).not.toContain('tok/s')
  })

  test('the chip says the model and the effort; unknown parts are left out, never guessed', () => {
    const full = agentChipParts(mk({ model: 'claude-haiku-5-5', effort: 'low' })).body.svg
    expect(full).toContain('>Haiku 5.5<')
    expect(full).toContain('>low<')
    const bare = agentChipParts(mk({ model: '', effort: null, tps: null })).body.svg
    expect(bare).toContain('>model pending<')
    expect(bare).not.toContain('>low<')
  })

  test('what it runs on is whole however long the name; a model too long for the line is cut, never the rest', () => {
    const svg = agentChipParts(mk({ name: 'Research competitor launches and write up a very long report', model: 'claude-haiku-5-5', effort: 'medium', tps: 120 })).body.svg
    for (const t of ['>Haiku 5.5<', '>medium<', '>120 tok/s<']) expect(svg).toContain(t)
    const odd = agentChipParts(mk({ model: 'vendor/some-very-long-model-name-2026', effort: 'medium', tps: 120 })).body.svg
    expect(odd).toMatch(/>vendor[^<]*…</)
    for (const t of ['>medium<', '>120 tok/s<']) expect(odd).toContain(t)
  })

  test('a running card turns its ring only with motion; a finished one shows a check', () => {
    expect(agentChipParts(mk(), { motion: true }).mark.svg).toContain('class="spin"')
    expect(agentChipParts(mk()).mark.svg).not.toContain('class="spin"')
    const done = agentChipParts(mk({ status: 'done', endedAt: 5 })).mark.svg
    expect(done).toContain(HUE.moss)
    expect(done).not.toContain('class="spin"')
  })

  test('a running card\'s octopus works in a picture of its own, the same whatever the figures do', () => {
    const at = (tools: number, tps: number) => agentChipParts(mk({ tools, tps, input: tools * 1000 }), { motion: true })
    expect(at(1, 20).leadLoop).toBe(true)
    expect(at(1, 20).lead.svg).toBe(at(9, 140).lead.svg)
    expect(at(1, 20).lead.svg).toContain('.hold{transform-origin')
    // No loop while it comes in (a one-shot never sits in a looping picture), nor once it has finished.
    expect(agentChipParts(mk(), { motion: true, entered: 10 }).leadLoop).toBe(false)
    expect(agentChipParts(mk({ status: 'done', endedAt: 5 }), { motion: true }).leadLoop).toBe(false)
  })

  test('a finished card draws its check once, from its age, and a card come in slides in once', () => {
    const done = mk({ status: 'done', endedAt: 5 })
    expect(agentChipParts(done, { finished: 100 }).mark.svg).toContain(`tick ${MOTION.checkMs}ms`)
    expect(agentChipParts(done, { finished: 100 }).mark.svg).toContain(' -100ms both')
    // Past its length, or with no age, the check is drawn still: a new turn no longer replays it.
    expect(agentChipParts(done, { finished: MOTION.checkMs }).mark.svg).not.toContain('class="tick"')
    expect(agentChipParts(done, { motion: true }).mark.svg).not.toContain('class="tick"')
    expect(agentChipParts(mk({ status: 'error', endedAt: 5 }), { finished: 10 }).mark.svg).not.toContain('class="tick"')
    expect(agentChipParts(mk(), { entered: 50 }).body.svg).toContain('<g class="enter">')
    expect(agentChipParts(mk(), { entered: MOTION.enterMs }).body.svg).toBe(agentChipParts(mk()).body.svg)
  })

  test('two lines: the name, and under it the model and the effort', () => {
    const svg = agentChipParts(mk({ name: 'Research', model: 'claude-haiku-5-5', effort: 'medium' })).body.svg
    expect(svg).toMatch(/y="19"[^>]*>Research<\/text><text [^>]*y="34"[^>]*>.*Haiku 5\.5.*medium/)
  })
})

describe('agent or background app', () => {
  test('a card says what it is: an agent, or a background command (older records are agents)', () => {
    expect(kindLabel(mk())).toBe('Agent')
    expect(kindLabel(mk({ kind: 'agent' }))).toBe('Agent')
    expect(kindLabel(mk({ kind: 'shell' }))).toBe('Bg app')
    expect(agentChipParts(mk()).mark.svg).toContain('>Agent<')
    const shell = agentChipParts(mk({ kind: 'shell', model: '' })).mark.svg
    expect(shell).toContain('>Bg app<')
    expect(shell).toContain(SHELL_COLOR)
  })

  test('a task notification gives its id and how it ended; other text gives nothing', () => {
    const text = '<task-notification>\n<task-id>bq7x2</task-id>\n<status>completed</status>\n<summary>done</summary>\n</task-notification>'
    expect(taskNotices(text)).toEqual([{ id: 'bq7x2', status: 'completed' }])
    expect(taskNotices(`${text}\n${text.replace('bq7x2', 'c1').replace('completed', 'failed')}`)).toEqual([{ id: 'bq7x2', status: 'completed' }, { id: 'c1', status: 'failed' }])
    expect(taskNotices('please show <task-id>x</task-id>')).toEqual([])
    expect(taskNotices('<task-notification><status>completed</status></task-notification>')).toEqual([])
  })

  test("the notification's word settles a card, or leaves it running", () => {
    expect(settledStatus('completed')).toBe('done')
    expect(settledStatus('failed')).toBe('error')
    expect(settledStatus('killed')).toBe('stopped')
    expect(settledStatus('running')).toBeNull()
  })
})

describe('shellFates', () => {
  const dir = '/tmp/claude-0/proj/sid/tasks'
  test('each file nobody holds ended as its last line says; a held one is left running', () => {
    const seen = shellFates(`D ${dir}/ok.output\nX ${dir}/bad.output\nK ${dir}/cut.output\nF ${dir}/bare.output\nK ${dir}/held.output\nH ${dir}/held.output\nH ${dir}/gone.output (deleted)\nOK\n`)!
    expect([...seen.ended]).toEqual([['ok', 'done'], ['bad', 'error'], ['cut', 'stopped']])
    expect([...seen.held]).toEqual(['held', 'gone'])
    expect(seen.files.has('bare')).toBe(true)
  })
  test('a probe that did not finish says nothing', () => {
    expect(shellFates(`D ${dir}/bbb.output\n`)).toBeNull()
    expect(shellFates('')).toBeNull()
    expect(shellFates(undefined as never)).toBeNull()
  })
})

describe('model names a gateway or an alias writes', () => {
  const million = { input: 1e6, output: 1e6, cacheRead: 0, cacheWrite: 0 }
  test('a version with a dot is that version, and `4-0` is 4: each at its own price', () => {
    expect(prettyModel('claude-opus-4.5')).toBe('Opus 4.5')
    expect(prettyModel('anthropic/claude-3.5-haiku')).toBe('Haiku 3.5')
    expect(agentUsd('claude-opus-4.5', million)).toBe(30)
    expect(prettyModel('claude-opus-4-0')).toBe('Opus 4')
    expect(agentUsd('claude-sonnet-4-0', million)).toBe(18)
    expect(prettyModel('claude-opus-4-20250514')).toBe('Opus 4')
  })
  test('one tool is one tool', () => {
    expect(agentStats(mk({ tools: 1 }))).toContain('1 tool ·')
    expect(agentStats(mk({ tools: 2 }))).toContain('2 tools ·')
  })
})
