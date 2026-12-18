// The handlers themselves, run against a stand-in engine. What they count is tested elsewhere;
// here: whatever the engine or a tool hands over, the user's action goes through and its result
// comes back unchanged (the band's own failure is the band's alone).
import { describe, expect, test } from 'claude-code/testing'
import { noteMode, pressLevel, register, runJob, saveDefault, savedLevel } from './register'
import { accentFor, prettyModel } from './agents'

type Handler = (...a: any[]) => any
const handlers = new Map<string, Handler[]>()
const catches = new Map<string, Handler>()
register(((event: string, a: unknown, b?: unknown) => {
  const h = (typeof a === 'function' ? a : b) as Handler
  const key = typeof a === 'function' ? event : `${event}:${JSON.stringify(a)}`
  handlers.set(key, [...(handlers.get(key) ?? []), h])
  return { catch: (c: Handler) => void catches.set(key, c) }
}) as never, undefined as never)
const one = (key: string) => {
  const h = handlers.get(key)?.[0]
  if (!h) throw new Error(`no handler for ${key}: ${[...handlers.keys()].join(', ')}`)
  return h
}

const engine = (over: Record<string, unknown> = {}) => ({
  plugin: { name: 'band' },
  clock: { now: async () => 1_000_000, every: () => ({ cancel() {} }), after: () => ({ cancel() {} }) },
  session: { usage: async () => ({}), messages: async () => [null, { role: 'user', text: 7 }], cwd: async () => '/x', id: async () => 's', authorize: async () => null },
  agent: { list: async () => [] },
  process: { run: async () => ({ exitCode: 1, stdout: '' }) },
  http: { fetch: async () => ({ ok: false, status: 500, text: '' }) },
  ui: { log() {} },
  ...over,
})
// An engine whose every call fails: the worst the band can be handed.
const broken = () =>
  engine({
    clock: { now: async () => Promise.reject(new Error('clock')), every: () => { throw new Error('every') }, after: () => { throw new Error('after') } },
    session: { usage: async () => { throw new Error('usage') }, messages: async () => { throw new Error('rows') }, cwd: async () => { throw new Error('cwd') } },
  })

describe('handlers pass the action through', () => {
  test('tool.call with an MCP tool whose command is a list and whose result is null', async () => {
    const next = async () => null
    for (const $ of [engine(), broken()]) {
      expect(await one('tool.call')($, { tool: 'mcp__x__run', command: ['git', 'status'], pattern: { a: 1 }, file_path: 5, tool_use_id: 't' }, next)).toBe(null)
      expect(await one('tool.call')($, { tool: 'Bash', command: 5, tool_use_id: 't' }, async () => ({ result: null }))).toEqual({ result: null })
      expect(await one('tool.call')($, { tool: 'Agent', tool_use_id: 't' }, async () => undefined)).toBe(undefined)
    }
  })
  test('the Bash guard still refuses, and lets a non-string command through to the engine', async () => {
    const guard = one('tool.call:{"tool":"Bash"}')
    expect(await guard(engine(), { command: 'docker compose down -v' }, async () => 'ran')).toHaveProperty('deny')
    expect(await guard(engine(), { command: 'ls' }, async () => 'ran')).toBe('ran')
    expect(await guard(engine(), { command: undefined }, async () => 'ran')).toBe('ran')
  })
  test('prompt.submit, the Skill call, turn.start, turn.complete, agent.spawn, session events', async () => {
    for (const $ of [engine(), broken()]) {
      expect(await one('prompt.submit')($, { text: '/hanahira-claude-ui status' }, async () => 'p')).toBe('p')
      expect(await one('prompt.submit')($, { text: undefined }, async () => 'p')).toBe('p')
      expect(await one('tool.call:{"tool":"Skill"}')($, { skill: undefined }, async () => 's')).toBe('s')
      expect(await one('turn.start')($, {}, async () => 't')).toBe('t')
      expect(await one('turn.start')($, { agentId: 'a1' }, async () => 't')).toBe('t')
      expect(await one('turn.complete')($, { reason: 'end', durationMs: NaN }, async () => 'c')).toBe('c')
      expect(await one('turn.complete')($, { agentId: 'a1', reason: 'error' }, async () => 'c')).toBe('c')
      expect(await one('agent.spawn')($, { description: 'd', subagentType: 'x' }, async () => null)).toBe(null)
      expect(await one('agent.spawn')($, { description: 'd', subagentType: 'x', tool_use_id: 't' }, async () => ({ agentId: 'a1' }))).toEqual({ agentId: 'a1' })
      expect(await one('session.start')($, {}, async () => 'ss')).toBe('ss')
      expect(await one('session.measure')($, {}, async () => 'sm')).toBe('sm')
    }
  })
  test('turn.step yields every piece and returns the result, text or no text, usage or none', async () => {
    const pieces = [{ kind: 'thinking' }, { kind: 'thinking', text: undefined }, { kind: 'text', text: 'hi' }, { kind: 'input', json: null }, { kind: 'other' }]
    for (const $ of [engine(), broken()]) {
      for (const result of [{ usage: { output_tokens: 80, input_tokens: 1, model: 'claude-mythos-5-2' } }, { usage: null }, null]) {
        const stream = Object.assign((async function* () { yield* pieces })(), { result: Promise.resolve(result) })
        const gen = one('turn.step')($, {}, () => stream)
        const seen: unknown[] = []
        let step = await gen.next()
        while (!step.done) { seen.push(step.value); step = await gen.next() }
        expect(seen).toEqual(pieces)
        expect(step.value).toBe(result)
      }
    }
  })
  test('every gating hook has a fallback; the Bash guard refuses a risky command it never got to judge', async () => {
    for (const key of ['prompt.submit', 'tool.call:{"tool":"Skill"}', 'agent.spawn', 'tool.call']) {
      expect(await catches.get(key)!(engine(), {}, Object.assign(async () => 'through', { called: false }))).toBe('through')
    }
    const guard = catches.get('tool.call:{"tool":"Bash"}')!
    const next = (called: boolean) => Object.assign(async () => 'ran', { called })
    expect(await guard(engine(), { command: 'docker compose down --volumes' }, next(false))).toHaveProperty('deny')
    expect(await guard(engine(), { command: 'sudo ufw enable' }, next(false))).toHaveProperty('deny')
    expect(await guard(engine(), { command: 'ls -la' }, next(false))).toBe('ran')
    expect(await guard(engine(), { command: 'docker compose down -v' }, next(true))).toBe('ran')
  })
  test('an error from the engine itself still reaches the caller', async () => {
    await expect(one('tool.call')(engine(), { tool: 'Read', tool_use_id: 't' }, async () => { throw new Error('tool failed') })).rejects.toThrow('tool failed')
  })
})

describe('model names', () => {
  test('Mythos has its colour; a missing model or a suffixed alias does not throw', () => {
    expect(accentFor(null, 'claude-mythos-5-2')).toBe(accentFor(null, 'claude-fable-5-2'))
    expect(accentFor('constructor', 'opus')).toBe(accentFor(null, 'opus'))
    expect(prettyModel(undefined as never)).toBe('')
    expect(prettyModel('opus[1m]')).toBe('Opus')
    expect(prettyModel('claude-mythos-5-2')).toBe('Mythos 5.2')
  })
})

// State that is kept, a clock that moves, and timers that can be fired.
describe('handlers against kept state', () => {
  const state = new Map<string, unknown>()
  const timers: (() => unknown)[] = []
  let clock = 1_000_000
  const live = () => {
    ;(globalThis as { __bandState?: unknown }).__bandState = state
    return engine({
      clock: {
        now: async () => (clock += 500),
        every: (_ms: number, f: () => unknown) => (timers.push(f), { cancel() {} }),
        after: (_ms: number, f: () => unknown) => (timers.push(f), { cancel() {} }),
      },
      session: { usage: async () => ({ context: { percent: 12, tokens: 24_000, window: 200_000 }, rateLimits: [{ kind: 'five_hour', percentUsed: 3 }] }), messages: async () => [], cwd: async () => '/x', id: async () => 's', authorize: async () => null },
    })
  }
  const stream = (pieces: unknown[], result: unknown) => Object.assign((async function* () { yield* pieces })(), { result: Promise.resolve(result) })
  const drain = async (gen: AsyncGenerator<unknown, unknown>) => { let s = await gen.next(); while (!s.done) s = await gen.next(); return s.value }
  // The kept state is this block's alone: no other test file may find it set.
  const done = () => void ((globalThis as { __bandState?: unknown }).__bandState = undefined)

  test('a compaction keeps the mode: told to the summarizer, noted after the summary, read back by the band', async () => {
    state.clear()
    const $ = live()
    const compact = one('session.compact')
    const summary = { role: 'user', text: 'Summary: ...', toolUses: [], handle: 'h1' }
    let told: { instructions?: string } = {}
    const core = async (e: { instructions?: string }) => ((told = e), { messages: [summary] })
    // OFF: nothing changes on the way down or up.
    expect(await compact($, { trigger: 'manual', messages: [] }, core)).toEqual({ messages: [summary] })
    expect(told.instructions).toBeUndefined()
    // ON: the summarizer is told, and the note follows the summary, once.
    state.set('skill', { on: true, loaded: ['core', 'data'] })
    const out = await compact($, { trigger: 'auto', instructions: 'keep the plan', messages: [] }, core)
    expect(told.instructions).toContain('keep the plan')
    expect(told.instructions).toContain('mode is ON')
    expect(out.messages).toHaveLength(2)
    expect(out.messages[1].text).toContain('hanahira-claude-ui-data')
    // A subagent's compaction passes through untouched.
    told = {}
    expect(await compact($, { trigger: 'auto', agentId: 'a1', messages: [] }, core)).toEqual({ messages: [summary] })
    expect(told.instructions).toBeUndefined()
    // A precompute is told the same, so its summary can be used later, but gets no note.
    told = {}
    expect(await compact($, { trigger: 'precompute', messages: [] }, core)).toEqual({ messages: [summary] })
    expect(told.instructions).toContain('mode is ON')
    // A note already in the result (from an earlier compaction) is not doubled.
    const again = await compact($, { trigger: 'manual', messages: [] }, async () => ({ messages: [summary, { ...out.messages[1], handle: 'h2' }] }))
    expect(again.messages).toHaveLength(2)
    // The band reads the transcript after the compaction: still ON, the parts kept.
    state.set('skill', { on: false, loaded: [] })
    const after = engine({ ...live(), session: { ...live().session, messages: async () => out.messages } })
    await one('session.start')(after, {}, async () => 's')
    expect(state.get('skill')).toEqual({ on: true, loaded: ['core', 'data'] })
    done()
  })

  test('a compaction whose hook another plugin skipped: the mode holds, and the next prompt adds the note once', async () => {
    state.clear()
    const head = 'This session is being continued from a previous conversation that ran out of context. The user typed "/Hanahira Claude UI off" earlier.'
    const summary = (uuid: string) => ({ role: 'user', text: `${head} (${uuid})`, toolUses: [] })
    const appended: unknown[] = []
    const withRows = (rows: unknown[]) => {
      const $ = live()
      return engine({ ...$, session: { ...$.session, messages: async () => rows, append: async (a: unknown) => void appended.push(a) } })
    }
    state.set('skill', { on: true, loaded: ['core', 'mcp'] })
    // An append that fails is tried again on the next prompt.
    const failing = engine({ ...live(), session: { ...live().session, messages: async () => [summary('u0')], append: async () => { throw new Error('busy') } } })
    await one('prompt.submit')(failing, { text: 'first' }, async () => 'ok')
    await one('prompt.submit')(withRows([summary('u0')]), { text: 'second' }, async () => 'ok')
    expect(appended).toHaveLength(1)
    appended.length = 0
    // Rows before the summary are history it replaced: an old "off" there switches nothing.
    await one('session.start')(withRows([{ role: 'user', text: '/Hanahira Claude UI off', toolUses: [] }, summary('u9')]), {}, async () => 's')
    expect(state.get('skill')).toEqual({ on: true, loaded: ['core', 'mcp'] })
    // The band reads the compacted history: no switch is left in it, and the quoted "off" switches nothing.
    await one('session.start')(withRows([summary('u1'), { role: 'user', text: 'next', toolUses: [] }]), {}, async () => 's')
    expect(state.get('skill')).toEqual({ on: true, loaded: ['core', 'mcp'] })
    // The person's next prompt: the note goes in after the summary, once.
    const submit = one('prompt.submit')
    const $ = withRows([summary('u1')])
    expect(await submit($, { text: 'test the mcp skill' }, async () => 'ok')).toBe('ok')
    expect(appended).toHaveLength(1)
    const text = (appended[0] as { message: { content: { text: string }[] } }).message.content[0]!.text
    expect(noteMode(text)).toEqual({ on: true, loaded: ['core', 'mcp'] })
    await submit($, { text: 'and again' }, async () => 'ok')
    expect(appended).toHaveLength(1)
    // Read back inside a reminder under the plugin's line, it still counts as the note.
    expect(noteMode(`<system-reminder>\nhanahira-claude-ui-ssh:\n${text}\n</system-reminder>`)).toEqual({ on: true, loaded: ['core', 'mcp'] })
    // A summary the hook already noted gets no second note; nor does one while the mode is OFF.
    await submit(withRows([summary('u2'), { role: 'user', text, toolUses: [] }]), { text: 'go' }, async () => 'ok')
    state.set('skill', { on: false, loaded: [] })
    await submit(withRows([summary('u3')]), { text: 'go' }, async () => 'ok')
    expect(appended).toHaveLength(1)
    done()
  })

  test('Review, Audit and Debt send the job as the person, and the mode reads ON from it', async () => {
    state.clear()
    const sent: unknown[] = []
    const make = (rows: unknown[] = []) => {
      const $ = live()
      return engine({ ...$, session: { ...$.session, messages: async () => rows }, command: { run: async (a: unknown) => void sent.push(a) }, ui: { log() {}, toast() {} } })
    }
    for (const job of ['review', 'audit', 'debt'] as const) await runJob(make() as never, job)
    expect(sent).toEqual(['review', 'audit', 'debt'].map(j => ({ command: 'band:hanahira-claude-ui', args: j })))
    state.set('skill', { on: false, loaded: [] })
    await one('turn.complete')(make([{ role: 'user', text: '<command-name>/band:hanahira-claude-ui</command-name>\n<command-args>review</command-args>', toolUses: [] }]), {}, async () => 'ok')
    expect((state.get('skill') as { on: boolean }).on).toBe(true)
  })

  test('a press holds until its own row: an older press of that level, a cancelled queue and a typed switch', async () => {
    state.clear()
    const store = new Map<string, unknown>()
    const make = (rows: unknown[] = []) => {
      const $ = live()
      return engine({ ...$, session: { ...($.session as object), messages: async () => rows }, store: { get: async (k: string) => store.get(k), set: async (k: string, v: unknown) => void store.set(k, v) }, command: { run: async () => ({}) }, ui: { log() {}, toast() {} } })
    }
    const row = (args: string) => ({ role: 'user', text: `<command-name>/band:hanahira-claude-ui</command-name>\n<command-args>${args}</command-args>`, toolUses: [] })
    const end = (rows: unknown[]) => one('turn.complete')(make(rows), {}, async () => 'ok')
    const level = () => state.get('skill') as { on: boolean; level?: string }
    // FULL long ago, then off: a new FULL press waiting in the queue is not that old row.
    const history = [row('on'), row('off')]
    await pressLevel(make(history) as never, 'full')
    await end(history)
    expect(level()).toMatchObject({ on: true, level: 'full' })
    await end([...history, row('on')])
    expect(level()).toMatchObject({ on: true, level: 'full' })
    // Its row read, the press holds nothing: a later off in the transcript is read as off.
    await end([...history, row('on'), row('off')])
    expect(level().on).toBe(false)
    // A press whose command was taken off the queue stops holding after two turns.
    await pressLevel(make([]) as never, 'ultra')
    await end([])
    await end([])
    expect(level()).toMatchObject({ on: true, level: 'ultra' })
    await end([])
    expect(level().on).toBe(false)
    // A switch the person types wins over a press still waiting.
    await pressLevel(make([]) as never, 'lite')
    await one('prompt.submit')(make([]), { text: 'Hanahira Claude UI off' }, async () => 'ok')
    await end([{ role: 'user', text: 'Hanahira Claude UI off', toolUses: [] }])
    expect(level().on).toBe(false)
    done()
  })

  test('a level saved before projects had their own becomes the level of the first project it is read in, once', async () => {
    const store = new Map<string, unknown>([['defaultLevel', 'ultra']])
    let root = '/work/app'
    const make = () => engine({ ...live(), session: { ...live().session, root: async () => root }, store: { get: async (k: string) => store.get(k), set: async (k: string, v: unknown) => void store.set(k, v), delete: async (k: string) => void store.delete(k) } })
    expect(await savedLevel(make() as never)).toBe('ultra')
    expect(store.get('defaultLevels')).toEqual({ '/work/app': 'ultra' })
    expect(store.has('defaultLevel')).toBe(false)
    root = '/work/other'
    expect(await savedLevel(make() as never)).toBe('off')
  })

  test('the saved level waits past another command for the first real prompt', async () => {
    state.clear()
    const store = new Map<string, unknown>([['defaultLevels', { '/work/app': 'lite' }]])
    const make = () => {
      const $ = live()
      return engine({ ...$, session: { ...$.session, root: async () => '/work/app' }, store: { get: async (k: string) => store.get(k), set: async (k: string, v: unknown) => void store.set(k, v) }, ui: { log() {}, toast() {} } })
    }
    await one('session.start')(make(), {}, async () => 's')
    let seen: { context?: string[] } = {}
    await one('prompt.submit')(make(), { text: '/model' }, async (e: { context?: string[] }) => ((seen = e), 'ok'))
    expect(seen.context).toBeUndefined()
    await one('prompt.submit')(make(), { text: 'fix the bug' }, async (e: { context?: string[] }) => ((seen = e), 'ok'))
    expect(seen.context?.[0]).toContain('ON at the lite level')
    done()
  })

  test('while ON, each typed prompt carries the turn note; never while OFF, nor on a command or a notification', async () => {
    state.clear()
    const make = () => engine({ ...live(), session: { ...live().session, messages: async () => [] }, store: { get: async () => undefined, set: async () => undefined } })
    const ctx = async (text: string, extra: Record<string, unknown> = {}) => {
      let seen: { context?: string[] } = {}
      await one('prompt.submit')(make(), { text, ...extra }, async (e: { context?: string[] }) => ((seen = e), 'ok'))
      return seen.context
    }
    expect(await ctx('fix the bug')).toBeUndefined()
    // Switched on in words: the skill has not loaded, so this very prompt is told to load it first.
    expect((await ctx('Hanahira Claude UI lite, fix the bug'))?.[0]).toContain('ON at the lite level')
    expect((await ctx('and the logout'))?.[0]).toContain('first tool call')
    // The mode's own command loads its skill itself; another command is not a prompt for the model.
    expect(await ctx('/hanahira-claude-ui ultra')).toBeUndefined()
    expect(await ctx('/model')).toBeUndefined()
    expect((await ctx('next one'))?.[0]).toContain('ON at the ultra level')
    // Not typed by the person: nothing is said.
    expect(await ctx('a peer note', { isMeta: true })).toBeUndefined()
    expect(await ctx('Hanahira Claude UI off')).toBeUndefined()
    expect(await ctx('fix the bug')).toBeUndefined()
    done()
  })

  test('the band plays each one-shot once: a level picked springs its pill, the end of a turn makes the bot and the dot react', async () => {
    state.clear()
    const g = globalThis as { h?: unknown; Fragment?: unknown }
    const keep = { h: g.h, Fragment: g.Fragment }
    type Node = { type: unknown; props: Record<string, unknown> | null; children: unknown[] }
    g.h = (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): Node => ({ type, props, children })
    g.Fragment = 'Fragment'
    const pictures = (n: unknown, out: Record<string, unknown>[] = []): Record<string, unknown>[] => {
      if (Array.isArray(n)) n.forEach(c => pictures(c, out))
      else if (n && typeof n === 'object' && 'type' in n) {
        const node = n as Node
        if (node.type === 'Svg' && node.props) out.push(node.props)
        pictures(node.children, out)
      }
      return out
    }
    const draw = async (isWorking = false) => {
      const $ = engine({ ...live(), store: { get: async () => undefined, set: async () => undefined }, ui: { log() {}, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg' }) } })
      const tree = await one('ui.render:{"component":"AbovePrompt"}')($, { props: { isWorking, hasSurvey: false }, surface: 'desktop' }, async () => null)
      return pictures(tree)
    }
    const svgOf = (ps: Record<string, unknown>[], alt: string) => String(ps.find(p => String(p.alt).startsWith(alt))?.source ?? '')
    try {
      state.set('skill', { on: true, loaded: ['core'], level: 'full' })
      // The first drawing times nothing: a load never replays a motion.
      expect(svgOf(await draw(), 'Full, in use')).not.toContain('class="pick"')
      state.set('skill', { on: true, loaded: ['core'], level: 'ultra' })
      expect(svgOf(await draw(), 'Ultra, in use')).toContain('class="pick"')
      // The clock moves on (500 ms a reading here): the pick has played and is not sent again.
      expect(svgOf(await draw(), 'Ultra, in use')).not.toContain('class="pick"')
      // While Claude works the bot blinks, in a picture of its own that loops.
      await one('turn.start')(live(), {}, async () => 't')
      const working = await draw(true)
      expect(svgOf(working, 'Hanahira Claude UI')).toContain('class="blink"')
      expect(working.find(p => p.alt === 'Hanahira Claude UI')?.isInteractive).toBe(true)
      // The turn ends well: the bot cheers and the dot pops, once, in plain pictures.
      state.set('outcome', 'done')
      const ended = await draw()
      expect(svgOf(ended, 'Hanahira Claude UI')).toContain('class="cheer"')
      expect(ended.find(p => p.alt === 'Hanahira Claude UI')?.isInteractive).toBeUndefined()
      expect(svgOf(ended, 'Success')).toContain('class="pop"')
      await draw()
      const later = await draw()
      expect(svgOf(later, 'Hanahira Claude UI')).not.toContain('cheer')
      expect(svgOf(later, 'Success')).not.toContain('@keyframes')
      // The next turn ends the same way: it is a new end, and the bot cheers again.
      await one('turn.complete')(live(), { durationMs: 10, isAborted: false }, async () => 'ok')
      expect(svgOf(await draw(), 'Hanahira Claude UI')).toContain('class="cheer"')

      // A new turn: the coding crew types in the header and a light runs along the seam, both looping.
      await one('turn.start')(live(), {}, async () => 't')
      const busy = await draw(true)
      const crew = busy.find(p => String(p.alt).startsWith('Coding crew:'))
      expect(crew?.isInteractive).toBe(true)
      // Idle, its seats stay as wide, empty: the controls never take the crew's room.
      expect(ended.find(p => p.alt === 'Crew seats')?.width).toBe(crew?.width)
      expect(busy.find(p => p.alt === 'seam')?.isInteractive).toBe(true)
      // A tool that runs long: the bot keeps conducting through it, and after it.
      let during = ''
      await one('tool.call')(live(), { tool: 'Bash', command: 'make test', tool_use_id: 't1' }, async () => {
        for (let i = 0; i < 4; i++) await draw(true)
        during = svgOf(await draw(true), 'Hanahira Claude UI')
        return { result: null }
      })
      expect(during).toContain('<g class="baton">')
      expect(svgOf(await draw(true), 'Hanahira Claude UI')).toContain('<g class="baton">')
      // A skill loading pops its chip in, once.
      state.set('skill', { on: true, loaded: ['core', 'data'], level: 'ultra' })
      expect(svgOf(await draw(true), 'skill data')).toContain('class="chip"')
      expect(svgOf(await draw(true), 'skill data')).not.toContain('class="chip"')
      // The context crossing 80% pulses its meter once.
      state.set('usage', { usd: 1, percent: 50, tokens: 100_000, window: 200_000, limits: [] })
      expect(svgOf(await draw(true), 'Context')).not.toContain('class="alert"')
      state.set('usage', { usd: 1, percent: 85, tokens: 170_000, window: 200_000, limits: [] })
      expect(svgOf(await draw(true), 'Context')).toContain('class="alert"')
      for (let i = 0; i < 4; i++) await draw(true)
      expect(svgOf(await draw(true), 'Context')).not.toContain('class="alert"')
      // The turn ends; left idle a while, the bot falls asleep (a loop), and no beams fire.
      await one('turn.complete')(live(), { durationMs: 10, isAborted: false }, async () => 'ok')
      clock += 100_000
      const idle = await draw()
      expect(svgOf(idle, 'Hanahira Claude UI')).toContain('class="zee"')
      expect(idle.find(p => p.alt === 'Hanahira Claude UI')?.isInteractive).toBe(true)
      expect(idle.find(p => p.alt === 'context beams')).toBeUndefined()
    } finally {
      g.h = keep.h
      g.Fragment = keep.Fragment
      done()
    }
  })

  test('the level buttons: a press sets the level and says it as the person; Save makes new chats start there', async () => {
    state.clear()
    const store = new Map<string, unknown>()
    const sent: unknown[] = []
    const toasts: string[] = []
    let root = '/work/app'
    const make = (rows: unknown[] = []) => {
      const $ = live()
      return engine({
        ...$,
        session: { ...$.session, messages: async () => rows, root: async () => root },
        store: { get: async (k: string) => store.get(k), set: async (k: string, v: unknown) => void store.set(k, v) },
        command: { run: async (a: unknown) => void sent.push(a) },
        ui: { log() {}, toast: (t: string) => void toasts.push(t) },
      })
    }
    await pressLevel(make() as never, 'lite')
    expect(state.get('skill')).toEqual({ on: true, loaded: [], level: 'lite' })
    expect(sent).toEqual([{ command: 'band:hanahira-claude-ui', args: 'lite' }])
    await pressLevel(make() as never, 'full')
    expect((sent[1] as { args: string }).args).toBe('on')
    // A skill loading later keeps the level picked.
    await one('tool.call:{"tool":"Skill"}')(make(), { tool: 'Skill', skill: 'hanahira-claude-ui-data' }, async () => 'ok')
    expect(state.get('skill')).toEqual({ on: true, loaded: ['data'], level: 'full' })
    await pressLevel(make() as never, 'ultra')
    await saveDefault(make() as never)
    // Saved for this project alone: another project keeps its own, and one never saved starts OFF.
    expect(store.get('defaultLevels')).toEqual({ '/work/app': 'ultra' })
    expect(toasts.at(-1)).toContain('ULTRA')
    expect(toasts.at(-1)).toContain('in app')
    root = '/work/site'
    expect(await savedLevel(make() as never)).toBe('off')
    await pressLevel(make() as never, 'lite')
    await saveDefault(make() as never)
    expect(store.get('defaultLevels')).toEqual({ '/work/app': 'ultra', '/work/site': 'lite' })
    root = '/work/app'
    await pressLevel(make() as never, 'ultra')
    // The pressed command is read back from the transcript: nothing is held any more.
    await one('turn.complete')(make([{ role: 'user', text: '<command-name>/band:hanahira-claude-ui</command-name>\n<command-args>ultra</command-args>', toolUses: [] }]), {}, async () => 'ok')
    // A new chat (no rows) starts at the saved level; its first prompt tells Claude, once.
    state.set('skill', { on: false, loaded: [] })
    await one('session.start')(make([]), {}, async () => 's')
    expect(state.get('skill')).toEqual({ on: true, loaded: [], level: 'ultra' })
    let seen: { context?: string[] } = {}
    await one('prompt.submit')(make([]), { text: 'fix the login bug' }, async (e: { context?: string[] }) => ((seen = e), 'ok'))
    expect(seen.context?.[0]).toContain('ON at the ultra level')
    expect(seen.context?.[0]).toContain('source="saved-default"')
    // Every later prompt carries the turn note instead, so the mode holds for the whole chat.
    await one('prompt.submit')(make([]), { text: 'and the logout' }, async (e: { context?: string[] }) => ((seen = e), 'ok'))
    expect(seen.context).toHaveLength(1)
    expect(seen.context?.[0]).toContain('source="turn"')
    expect(seen.context?.[0]).toContain('ON at the ultra level')
    // A chat with rows already (a resume, a reload) is not switched by the default.
    state.set('skill', { on: false, loaded: [] })
    await one('session.start')(make([{ role: 'user', text: 'hi', toolUses: [] }]), {}, async () => 's')
    expect(state.get('skill')).toEqual({ on: false, loaded: [] })
    // OFF: the mode off, said as the person's command.
    await pressLevel(make() as never, 'off')
    expect((sent.at(-1) as { args: string }).args).toBe('off')
    // Pressed mid-turn: the turn's end reads a transcript without the press, and the press holds.
    const older = [{ role: 'user', text: 'Hanahira Claude UI ultra', toolUses: [] }]
    await one('turn.complete')(make(older), {}, async () => 'ok')
    expect(state.get('skill')).toEqual({ on: false, loaded: [] })
    await pressLevel(make() as never, 'lite')
    await one('turn.complete')(make(older), {}, async () => 'ok')
    expect((state.get('skill') as { level?: string }).level).toBe('lite')
    // Once its row is read back, the transcript decides again.
    await one('turn.complete')(make([...older, { role: 'user', text: '/Hanahira Claude UI lite', toolUses: [] }]), {}, async () => 'ok')
    expect((state.get('skill') as { level?: string }).level).toBe('lite')
    done()
  })

  test('a response is counted: tokens, model, speed and the usage reading', async () => {
    state.clear()
    const $ = live()
    const result = { usage: { input_tokens: 10, output_tokens: 100, cache_read_input_tokens: 5, cache_creation_input_tokens: 2, model: 'claude-mythos-5-2' } }
    expect(await drain(one('turn.step')($, {}, () => stream([{ kind: 'thinking' }, { kind: 'text', text: 'hello world' }], result)))).toBe(result)
    expect(state.get('tokens')).toMatchObject({ input: 10, output: 100, cacheRead: 5, cacheWrite: 2 })
    expect(state.get('model')).toBe('claude-mythos-5-2')
    expect((state.get('speed') as { tps: number }).tps).toBeGreaterThan(0)
    expect(state.get('usage')).toMatchObject({ percent: 12, tokens: 24_000, window: 200_000, limits: [{ kind: 'five_hour', percentUsed: 3 }] })
    done()
  })
  test('stored values of the wrong shape cost nothing of the user\'s', async () => {
    state.clear()
    for (const [k, v] of [['agents', [null, 7, { id: 'a1', name: 'x', status: 'running', kind: 'agent' }]], ['usage', null], ['speed', null], ['stats', null], ['tokens', 'x'], ['skill', 5], ['scoped', { limits: [null] }], ['outcome', 'weird']] as const) state.set(k, v)
    const $ = live()
    expect(await one('tool.call')($, { tool: 'Read', file_path: '/a/b.ts', tool_use_id: 't', agentId: 'a1' }, async () => 'r')).toBe('r')
    expect(await one('turn.start')($, {}, async () => 't')).toBe('t')
    expect(await drain(one('turn.step')($, { agentId: 'a1' }, () => stream([{ kind: 'text', text: 'x' }], { usage: { output_tokens: 5 } })))).toEqual({ usage: { output_tokens: 5 } })
    expect(await one('prompt.submit')($, { text: '<task-notification><task-id>a1</task-id><status>completed</status></task-notification>' }, async () => 'p')).toBe('p')
    expect(await one('turn.complete')($, { reason: 'end', durationMs: 1200 }, async () => 'c')).toBe('c')
    expect(await one('session.start')($, {}, async () => 's')).toBe('s')
    // ...and the band's own figures come out whole: the one real card counted and settled, the
    // junk dropped, the counts numbers (a stored string is not spread into them).
    expect(state.get('agents')).toMatchObject([{ id: 'a1', status: 'done', tools: 1, output: 5 }])
    expect(state.get('tokens')).toEqual({ input: 0, output: 5, cacheRead: 0, cacheWrite: 0 })
    expect(state.get('usage')).toMatchObject({ percent: 12, window: 200_000 })
    done()
  })
  test('a background command the host lost sight of is stopped, and one whose file was deleted but is still held is not', async () => {
    state.clear()
    clock = 5_000_000
    const card = (id: string) => ({ id, name: id, kind: 'shell', type: 'shell', status: 'running', startedAt: 1, endedAt: null, tools: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, model: '', effort: null, background: true })
    state.set('agents', [card('held'), card('lost')])
    const beats: (() => unknown)[] = []
    const $ = live()
    Object.assign($, {
      clock: { ...$.clock, every: (_ms: number, f: () => unknown) => (beats.push(f), { cancel() {} }) },
      process: { run: async () => ({ exitCode: 0, stdout: 'H /tmp/claude-1/p/s/tasks/held.output (deleted)\nOK\n' }) },
    })
    await one('session.start')($, {}, async () => 's') // starts the agents' beat
    const settle = async () => { for (let i = 0; i < 5; i++) for (const f of beats) await f(); await new Promise<void>(r => (globalThis as unknown as { setTimeout: (f: () => void, ms: number) => void }).setTimeout(r, 5)) }
    await settle() // first look: missing, noted
    clock += 10_000
    await settle() // a later look: still missing, stopped
    const cards = state.get('agents') as { id: string; status: string }[]
    expect(cards.find(a => a.id === 'held')?.status).toBe('running')
    expect(cards.find(a => a.id === 'lost')?.status).toBe('stopped')
    // Its notification, arriving later, still names how it really ended.
    await one('prompt.submit')($, { text: '<task-notification><task-id>lost</task-id><status>completed</status></task-notification>' }, async () => 'p')
    expect((state.get('agents') as { id: string; status: string }[]).find(a => a.id === 'lost')?.status).toBe('done')
    done()
  })
  test('every timer the handlers set can fire without an unhandled rejection', async () => {
    // Its own timers: a turn, a finished agent and a settled card each set one.
    state.clear()
    timers.length = 0
    const $ = live()
    await one('turn.start')($, {}, async () => 't')
    await one('agent.spawn')($, { description: 'd', subagentType: 'x', tool_use_id: 't' }, async () => ({ agentId: 'a9' }))
    await one('turn.complete')($, { agentId: 'a9', reason: 'end' }, async () => 'c')
    const seen: unknown[] = []
    const onReject = (err: unknown) => void seen.push(err)
    const host = globalThis as unknown as { process: { on: (e: string, f: (err: unknown) => void) => void; off: (e: string, f: (err: unknown) => void) => void }; setTimeout: (f: () => void, ms: number) => void }
    host.process.on('unhandledRejection', onReject)
    try {
      expect(timers.length).toBeGreaterThanOrEqual(2)
      // The store now refuses every write: what a timer does must still be caught.
      const refusing = new Map<string, unknown>()
      refusing.set = () => { throw new Error('store') }
      ;(globalThis as { __bandState?: unknown }).__bandState = refusing
      for (const f of timers.splice(0)) { try { await f() } catch (err) { seen.push(err) } }
      await new Promise<void>(r => host.setTimeout(r, 20))
      expect(seen).toEqual([])
    } finally {
      host.process.off('unhandledRejection', onReject)
      done()
    }
  })
})
