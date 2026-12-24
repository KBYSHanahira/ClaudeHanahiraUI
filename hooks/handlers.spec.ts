// The handlers themselves, run against a stand-in engine (`bun test` alone: it needs the state
// scripts/test-preload.ts keeps, so it is a *.spec.ts, which `claude plugin test` leaves out; the
// same handlers run in the engine itself in band.test.tsx). Whatever the engine or a tool hands
// over, the user's action goes through and its result comes back unchanged (the band's own failure
// is the band's alone).
import { describe, expect, test } from 'claude-code/testing'
import { noteMode } from './mode'
import { pressLevel, register, saveDefault, savedLevel } from './register'
import { accentFor, prettyModel } from './agents'

type Handler = (...a: any[]) => any
declare const setTimeout: (f: (value: unknown) => void, ms: number) => unknown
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

// `$.state` over the state scripts/test-preload.ts keeps, with a version that moves on every write.
let writes = 0
const versions = new Map<string, number>()
const kept = () => (globalThis as { __bandState?: Map<string, unknown> }).__bandState
const engine = (over: Record<string, unknown> = {}) => ({
  plugin: { name: 'band' },
  state: {
    get: async (r: { key: string }) => ({ value: kept()?.get(r.key), version: versions.get(r.key) ?? 0 }),
    set: async (r: { key: string }, value: unknown) => (kept()?.set(r.key, value), versions.set(r.key, ++writes), { isSet: true, version: writes }),
  },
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
    state: { get: async () => { throw new Error('state') }, set: async () => { throw new Error('state') } },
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
    for (const key of ['prompt.submit', 'session.load', 'tool.call:{"tool":"Skill"}', 'agent.spawn', 'tool.call']) {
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

  test('the theme\'s scene stirs while code is written, then settles', async () => {
    state.clear()
    timers.length = 0
    const $ = live()
    const themed = engine({ ...$, store: { get: async (k: string) => (k === 'theme:undefined' ? 'pine' : undefined) }, theme: { set: async () => ({ isDrawn: true }), clear: async () => ({ isDrawn: false }) } })
    await one('session.start')(themed, {}, async () => 's')
    const step = (name: string, json: string) => drain(one('turn.step')(themed, {}, () => stream([{ kind: 'tool', index: 0, id: 't', name }, { kind: 'input', index: 0, json }], null)))
    await step('Read', '{"file_path":"/x"}')
    await step('Bash', '{"command":"ls"}')
    expect(state.get('stir') ?? 'calm').toBe('calm')
    timers.length = 0
    await step('Write', '{"content":"let a"}')
    expect(state.get('stir')).toBe('busy')
    const seen: unknown[] = []
    for (let i = 0; i < 2; i++) {
      for (const f of timers.splice(0)) await f()
      await new Promise(r => setTimeout(r, 5))
      seen.push(state.get('stir'))
    }
    expect(seen).toEqual(['ebb', 'calm'])
    // Nobody at work for a while: it stands still, and a new turn sets it moving again.
    timers.length = 0
    await one('turn.complete')(themed, { reason: 'end', durationMs: 5 }, async () => 'c')
    for (const f of timers.splice(0)) await f()
    await new Promise(r => setTimeout(r, 5))
    expect(state.get('stir')).toBe('still')
    await one('turn.start')(themed, {}, async () => 't')
    expect(state.get('stir')).toBe('calm')
    // Words stir it in their own way, and code in the same answer goes before them.
    const words = { kind: 'text', index: 0, text: 'Hello there' }
    await drain(one('turn.step')(themed, {}, () => stream([words], null)))
    expect(state.get('stir')).toBe('say')
    // The reply just said arrives with the theme's effect behind its words, which stay whole.
    const g = globalThis as unknown as { h: unknown }
    const had = g.h
    g.h = (type: unknown, props: unknown, ...children: unknown[]) => ({ type, props, children })
    const reply = await one('ui.render:{"component":"AssistantMessage"}')(engine({ ...themed, ui: { log() {}, resolve: () => ({ Box: 'Box', Svg: 'Svg' }) } }), { surface: 'desktop', requestId: 'new', props: { text: 'Hello there', isFirstOfReply: true } }, async () => 'THE WORDS')
    g.h = had
    expect([JSON.stringify(reply).includes('@keyframes y'), JSON.stringify(reply).includes('THE WORDS')]).toEqual([true, true])
    await drain(one('turn.step')(themed, {}, () => stream([words, { kind: 'tool', index: 1, id: 't', name: 'Edit' }, { kind: 'input', index: 1, json: '{"a":1}' }, words], null)))
    expect(state.get('stir')).toBe('busy')
    // Back to the app's own look, for the tests that follow.
    await one('session.start')(engine({ ...themed, store: { get: async () => undefined } }), {}, async () => 's')
    done()
  })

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
    // Told by the kept state alone, which a reload leaves and a new conversation does not have.
    expect(String(state.get('noted'))).toContain('(u1)')
    state.delete('noted')
    await submit($, { text: 'elsewhere' }, async () => 'ok')
    expect(appended).toHaveLength(2)
    appended.pop()
    // Read back inside a reminder under the plugin's line, it still counts as the note.
    expect(noteMode(`<system-reminder>\nhanahira-claude-ui-ssh:\n${text}\n</system-reminder>`)).toEqual({ on: true, loaded: ['core', 'mcp'] })
    // A summary the hook already noted gets no second note; nor does one while the mode is OFF.
    await submit(withRows([summary('u2'), { role: 'user', text, toolUses: [] }]), { text: 'go' }, async () => 'ok')
    state.set('skill', { on: false, loaded: [] })
    await submit(withRows([summary('u3')]), { text: 'go' }, async () => 'ok')
    expect(appended).toHaveLength(1)
    done()
  })

  test('a job (review, audit, debt) sent as the person reads as the mode ON', async () => {
    state.clear()
    const $ = live()
    const row = { role: 'user', text: '<command-name>/band:hanahira-claude-ui</command-name>\n<command-args>review</command-args>', toolUses: [] }
    await one('turn.complete')(engine({ ...$, session: { ...$.session, messages: async () => [row] } }), {}, async () => 'ok')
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

  test('each person on a machine has levels of their own', async () => {
    state.clear()
    const store = storeOf({ defaultLevels: { '/work/app': 'ultra' } })
    let account = 'one'
    const make = () => engine({ ...live(), session: { ...live().session, root: async () => '/work/app' }, env: { get: async () => account }, store, ui: { log() {}, toast() {} } })
    // The levels kept for everybody before are the first one's.
    expect(await savedLevel(make() as never)).toBe('ultra')
    account = 'two'
    expect(await savedLevel(make() as never)).toBe('off')
    await saveDefault(make() as never, 'lite')
    account = 'one'
    expect(await savedLevel(make() as never)).toBe('ultra')
    await saveDefault(make() as never, 'off')
    expect(await savedLevel(make() as never)).toBe('off')
    account = 'two'
    expect(await savedLevel(make() as never)).toBe('lite')
    expect(store.kept('defaultLevels')).toEqual({ '/work/app': 'ultra' })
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

  test('the band plays each one-shot once: a level picked springs its pill, the end of a turn makes the octopus and the dot react', async () => {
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
      // While Claude works the octopus blinks, in a picture of its own that loops.
      await one('turn.start')(live(), {}, async () => 't')
      const working = await draw(true)
      expect(svgOf(working, 'Hanahira Claude UI')).toContain('class="blink"')
      expect(working.find(p => p.alt === 'Hanahira Claude UI')?.isInteractive).toBe(true)
      // The turn ends well: the octopus cheers and the dot pops, once, in plain pictures.
      state.set('outcome', 'done')
      const ended = await draw()
      expect(svgOf(ended, 'Hanahira Claude UI')).toContain('@keyframes cheer')
      expect(ended.find(p => p.alt === 'Hanahira Claude UI')?.isInteractive).toBeUndefined()
      expect(svgOf(ended, 'Success')).toContain('class="pop"')
      await draw()
      const later = await draw()
      expect(svgOf(later, 'Hanahira Claude UI')).not.toContain('cheer')
      expect(svgOf(later, 'Success')).not.toContain('@keyframes')
      // The next turn ends the same way: it is a new end, and the octopus cheers again.
      await one('turn.complete')(live(), { durationMs: 10, isAborted: false }, async () => 'ok')
      expect(svgOf(await draw(), 'Hanahira Claude UI')).toContain('@keyframes cheer')

      // A new turn: the coding crew types in the header and a light runs along the seam, both looping.
      // (The end of the turn read the mode again, from rows that hold no switch.)
      state.set('skill', { on: true, loaded: ['core'], level: 'ultra' })
      await one('turn.start')(live(), {}, async () => 't')
      const busy = await draw(true)
      const crewOf = (ps: Record<string, unknown>[]) => ps.filter(p => String(p.alt).startsWith('Coding crew:'))
      // One octopus for the one skill loaded, at Ultra too.
      expect(crewOf(busy).map(p => [p.alt, p.isInteractive])).toEqual([['Coding crew: core', true]])
      // Idle, nobody stands there; the struts keep the line as tall, so nothing moves as a turn starts.
      expect(crewOf(ended)).toEqual([])
      for (const ps of [busy, ended]) expect(new Set(ps.filter(p => p.alt === 'Header strut').map(p => p.height))).toEqual(new Set([crewOf(busy)[0]!.height]))
      expect(busy.find(p => p.alt === 'seam')?.isInteractive).toBe(true)
      // A tool that runs long: the octopus keeps working through it, and after it.
      let during = ''
      await one('tool.call')(live(), { tool: 'Bash', command: 'make test', tool_use_id: 't1' }, async () => {
        for (let i = 0; i < 4; i++) await draw(true)
        during = svgOf(await draw(true), 'Hanahira Claude UI')
        return { result: null }
      })
      expect(during).toContain('class="bubble b0"')
      expect(svgOf(await draw(true), 'Hanahira Claude UI')).toContain('class="bubble b0"')
      // A skill loading pops its chip in, once.
      state.set('skill', { on: true, loaded: ['core', 'data'], level: 'ultra' })
      const loading = await draw(true)
      expect(svgOf(loading, 'skill data')).toContain('class="chip"')
      // Its octopus sits down beside the core's, whose picture stays the same.
      expect(crewOf(loading).map(p => p.alt)).toEqual(['Coding crew: core', 'Coding crew: data'])
      expect(crewOf(loading)[0]!.source).toBe(crewOf(busy)[0]!.source)
      expect(svgOf(await draw(true), 'skill data')).not.toContain('class="chip"')
      // The mode off: one octopus, whatever was loaded.
      state.set('skill', { on: false, loaded: ['core', 'data'] })
      expect(crewOf(await draw(true)).map(p => p.alt)).toEqual(['Coding crew: Claude'])
      state.set('skill', { on: true, loaded: ['core', 'data'], level: 'ultra' })
      // The context crossing 80% pulses its meter once.
      state.set('usage', { usd: 1, percent: 50, tokens: 100_000, window: 200_000, limits: [] })
      expect(svgOf(await draw(true), 'Context')).not.toContain('class="alert"')
      state.set('usage', { usd: 1, percent: 85, tokens: 170_000, window: 200_000, limits: [] })
      expect(svgOf(await draw(true), 'Context')).toContain('class="alert"')
      for (let i = 0; i < 4; i++) await draw(true)
      expect(svgOf(await draw(true), 'Context')).not.toContain('class="alert"')
      // The turn ends; left idle a while, the octopus falls asleep (a loop), and no beams fire.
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
    // A chat with rows already, begun by hand (a resume, a reload), is not switched by the default.
    state.delete('begun')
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
  const card = (id: string, over: Record<string, unknown> = {}) => ({ id, name: id, type: 'x', status: 'running', startedAt: 1, endedAt: null, tools: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, model: '', effort: null, background: true, ...over })
  const cards = () => state.get('agents') as { id: string; status: string; tps?: number | null }[]
  const user = (text: string) => ({ role: 'user', text, toolUses: [] })
  /** A store as the engine's: every write of a key moves its version, `ifVersion` compares it. */
  const storeOf = (init: Record<string, unknown> = {}) => {
    const kept = new Map(Object.entries(init).map(([k, v]) => [k, { value: v, version: 1 }]))
    return {
      kept: (k: string) => kept.get(k)?.value,
      get: async (k: string, o?: { isVersioned?: boolean }) => (o?.isVersioned ? { value: kept.get(k)?.value, version: kept.get(k)?.version ?? 0 } : kept.get(k)?.value),
      set: async (k: string, value: unknown, o?: { ifVersion?: number }) => {
        const version = kept.get(k)?.version ?? 0
        if (o && o.ifVersion !== version) return { isSet: false, version }
        kept.set(k, { value, version: version + 1 })
        return { isSet: true, version: version + 1 }
      },
      delete: async (k: string) => void kept.delete(k),
    }
  }

  test('/clear starts the band afresh: the old chat\'s figures and mode go, the saved level is applied, running cards stay', async () => {
    state.clear()
    const store = storeOf({ defaultLevels: { '/work/app': 'lite' } })
    const make = (rows: unknown[]) => {
      const $ = live()
      return engine({ ...$, session: { ...$.session, messages: async () => rows, root: async () => '/work/app' }, store, ui: { log() {}, toast() {} } })
    }
    const old = () => {
      for (const [k, v] of Object.entries({
        tokens: { input: 9, output: 9, cacheRead: 9, cacheWrite: 9 }, runMs: 60_000, seconds: 12, outcome: 'done', stats: { tools: 4 },
        speed: { tps: 50, peak: 80 }, model: 'claude-opus-5-6', skill: { on: true, loaded: ['core', 'data'], level: 'ultra' }, agents: [card('a1')],
      })) state.set(k, v)
    }
    old()
    // The person switched it off just before: an `off` that held belongs to the old chat too.
    await one('prompt.submit')(make([]), { text: 'Hanahira Claude UI off' }, async () => 'ok')
    old()
    expect(await one('session.load')(make([]), { messages: [] }, async () => ({ id: 'new' }))).toEqual({ id: 'new' })
    expect(state.get('tokens')).toEqual({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 })
    expect([state.get('runMs'), state.get('seconds'), state.get('outcome'), state.get('model')]).toEqual([0, null, null, null])
    expect(state.get('speed')).toEqual({ tps: null, peak: 0 })
    expect(state.get('stats')).toMatchObject({ tools: 0 })
    expect(state.get('skill')).toEqual({ on: true, loaded: [], level: 'lite' })
    expect(cards().map(a => a.id)).toEqual(['a1'])
    // Claude is told of the saved level beside the new chat's first prompt.
    let seen: { context?: string[] } = {}
    await one('prompt.submit')(make([]), { text: 'fix the bug' }, async (e: { context?: string[] }) => ((seen = e), 'ok'))
    expect(seen.context?.[0]).toContain('source="saved-default"')
    // A resume reads the mode from the chat it opens, not from the one it left.
    old()
    await one('session.load')(make([user('hi')]), { id: 's2' }, async () => ({ id: 's2' }))
    expect(state.get('skill')).toEqual({ on: false, loaded: [] })
    expect(state.get('runMs')).toBe(0)
    // A rewind keeps the figures, and the mode is the one the rows left behind say.
    old()
    await one('session.load')(make([user('/Hanahira Claude UI on')]), { id: 's2', messages: [{ role: 'user', handle: 'h' }] }, async () => ({ id: 's2' }))
    expect(state.get('skill')).toMatchObject({ on: true, level: 'full' })
    expect(state.get('runMs')).toBe(60_000)
    // Refused: nothing was swapped, so nothing changes.
    await one('session.load')(make([]), { messages: [] }, async () => ({ skip: 'on hold' }))
    expect(state.get('runMs')).toBe(60_000)
    done()
  })

  test('a rewind behind the person\'s `off` in a chat the saved level started is ON again', async () => {
    state.clear()
    const store = storeOf({ defaultLevels: { '/work/app': 'ultra' } })
    const make = (rows: unknown[]) => {
      const $ = live()
      return engine({ ...$, session: { ...$.session, messages: async () => rows, root: async () => '/work/app' }, store, ui: { log() {}, toast() {} } })
    }
    await one('session.start')(make([]), {}, async () => 's')
    await one('prompt.submit')(make([]), { text: 'fix the bug' }, async () => 'ok')
    await one('prompt.submit')(make([user('fix the bug')]), { text: 'Hanahira Claude UI off' }, async () => 'ok')
    expect((state.get('skill') as { on: boolean }).on).toBe(false)
    // The engine puts back what stood there before the prompts taken away.
    const back = async () => (await make([]).state.set({ key: 'begun' }, 'ultra'), { id: 's' })
    await one('session.load')(make([user('fix the bug')]), { id: 's', messages: [{ role: 'user', handle: 'h' }] }, back)
    expect(state.get('skill')).toMatchObject({ on: true, level: 'ultra' })
    done()
  })

  test('a chat the saved level started stays ON at that level when it is resumed, though no row tells of it', async () => {
    const saved = storeOf({ defaultLevels: { '/work/app': 'lite' } })
    const make = (rows: unknown[]) => {
      const $ = live()
      return engine({ ...$, session: { ...$.session, messages: async () => rows, root: async () => '/work/app' }, store: saved, ui: { log() {}, toast() {} } })
    }
    const chat = [user('fix the bug'), { role: 'assistant', text: 'done', toolUses: [] }]
    const BEGUN = { key: 'begun' }
    const mode = () => state.get('skill') as { on: boolean; level?: string }
    const told = async (rows: unknown[]) => {
      let seen: { context?: string[] } = {}
      await one('prompt.submit')(make(rows), { text: 'go on' }, async (e: { context?: string[] }) => ((seen = e), 'ok'))
      return seen.context?.[0] ?? ''
    }
    // A new process: the engine puts the kept level back ahead of `session.start`.
    state.clear()
    await make([]).state.set(BEGUN, 'lite')
    await one('session.start')(make(chat), {}, async () => 's')
    expect(mode()).toMatchObject({ on: true, level: 'lite' })
    expect(await told(chat)).toContain('level="lite" source="turn"')
    // What the person said since still decides.
    state.delete('skill')
    await one('session.start')(make([...chat, user('/Hanahira Claude UI off')]), {}, async () => 's')
    expect(mode().on).toBe(false)
    state.delete('skill')
    await one('session.start')(make([...chat, user('/Hanahira Claude UI ultra')]), {}, async () => 's')
    expect(mode()).toMatchObject({ on: true, level: 'ultra' })
    // A summary replaced the rows, an `off` in them too: only the note after it speaks.
    state.delete('skill')
    await one('session.start')(make([user('This session is being continued from a previous conversation that ran out.'), user('next')]), {}, async () => 's')
    expect(mode().on).toBe(false)
    // Another chat opened in this process: its own level counts, never the one of the chat left.
    await one('session.load')(make(chat), { id: 's2' }, async () => (await make([]).state.set(BEGUN, 'ultra'), { id: 's2' }))
    expect(mode()).toMatchObject({ on: true, level: 'ultra' })
    await one('session.load')(make(chat), { id: 's3' }, async () => ({ id: 's3' }))
    expect(mode().on).toBe(false)
    // What stands there is marked as the other chat's where a reload of the band finds it too.
    expect(state.get('begunLeft')).toBe(versions.get('begun'))
    // Its turn over, the old level is gone for good, so a reload of the band cannot find it.
    await one('turn.complete')(make(chat), { durationMs: 10, isAborted: false }, async () => 'ok')
    expect([mode().on, state.get('begun')]).toEqual([false, null])
    // Brought back late, after the swap was answered: the next reading finds it.
    await make([]).state.set(BEGUN, 'full')
    await one('session.load')(make(chat), { id: 's4' }, async () => ({ id: 's4' }))
    await make([]).state.set(BEGUN, 'lite')
    await one('turn.complete')(make(chat), { durationMs: 10, isAborted: false }, async () => 'ok')
    expect(mode()).toMatchObject({ on: true, level: 'lite' })
    done()
  })

  test('OFF stays OFF in a chat the saved level started, though its command never becomes a row', async () => {
    const saved = storeOf({ defaultLevels: { '/work/app': 'lite' } })
    const make = (rows: unknown[], run: () => Promise<unknown> = async () => ({})) => {
      const $ = live()
      return engine({ ...$, session: { ...$.session, messages: async () => rows, root: async () => '/work/app' }, store: saved, command: { run }, ui: { log() {}, toast() {} } })
    }
    const isOn = () => (state.get('skill') as { on: boolean }).on
    const rows = [user('fix the bug'), { role: 'assistant', text: 'done', toolUses: [] }]
    const turn = async (text: string) => {
      let seen: { context?: string[] } = {}
      await one('prompt.submit')(make(rows), { text }, async (e: { context?: string[] }) => ((seen = e), 'ok'))
      rows.push(user(text))
      await one('turn.complete')(make(rows), { durationMs: 10, isAborted: false }, async () => 'ok')
      return seen.context ?? []
    }
    const begin = async () => {
      state.clear()
      rows.length = 0
      await one('session.load')(make(rows), { messages: [] }, async () => ({ id: 's' })) // `/clear`: nothing said before counts
      await turn('fix the bug')
      expect(isOn()).toBe(true)
    }
    // The command is refused.
    await begin()
    await pressLevel(make(rows, async () => { throw new Error('busy') }) as never, 'off').catch(() => undefined)
    for (const text of ['go on', 'and then', 'last']) expect([text, await turn(text), isOn()]).toEqual([text, [], false])
    // It waits, and is taken off the queue.
    await begin()
    await pressLevel(make(rows) as never, 'off')
    for (const text of ['go on', 'and then', 'one more', 'last']) expect([text, await turn(text), isOn()]).toEqual([text, [], false])
    // The band is reloaded before its row is there, or the chat is resumed by another process.
    await begin()
    await pressLevel(make(rows) as never, 'off')
    await one('prompt.submit')(make(rows), { text: 'x' }, async () => 'ok') // ends the hold, as a reload does
    await one('session.start')(make(rows), {}, async () => 's')
    expect([isOn(), state.get('begun')]).toEqual([false, null])
    // Typed, it is as final, with the window of rows long past it.
    await begin()
    await turn('/Hanahira Claude UI off')
    expect(state.get('begun')).toBe(null)
    await one('session.start')(make(Array.from({ length: 4096 }, () => user('x'))), {}, async () => 's')
    expect(isOn()).toBe(false)
    done()
  })

  test('a chat of thousands of rows, begun at the saved level, is still ON when a new process resumes it', async () => {
    state.clear()
    const $ = live()
    await one('prompt.submit')($, { text: 'hi' }, async () => 'ok') // no `off` of an earlier test holds
    const long = engine({ ...$, session: { ...$.session, messages: async () => Array.from({ length: 4096 }, () => user('x')) }, store: storeOf() })
    await long.state.set({ key: 'begun' }, 'lite')
    await one('session.start')(long, {}, async () => 's')
    expect(state.get('skill')).toMatchObject({ on: true, level: 'lite' })
    done()
  })

  test('the account is asked for its weeks after the event, never while `/clear`, a start or a measure waits', async () => {
    state.clear()
    timers.length = 0
    let asked = 0
    const $ = live()
    const limits = { usage: async () => ({ context: { percent: 1, tokens: 1, window: 2 }, rateLimits: [{ kind: 'seven_day', percentUsed: 3 }] }) }
    const slow = engine({ ...$, session: { ...$.session, ...limits, authorize: () => new Promise(() => void asked++) }, store: storeOf() })
    expect(await one('session.start')(slow, {}, async () => 's')).toBe('s')
    expect(await one('session.load')(slow, { messages: [] }, async () => ({ id: 'n' }))).toEqual({ id: 'n' })
    expect(await one('session.measure')(slow, await limits.usage(), async () => 'm')).toBe('m')
    expect(asked).toBe(0)
    done()
  })

  test('another agent\'s words switch nothing; the band\'s own press does', async () => {
    state.clear()
    const make = (rows: unknown[] = []) => engine({ ...live(), session: { ...live().session, messages: async () => rows }, store: storeOf() })
    const on = { on: true, loaded: ['core'], level: 'ultra' }
    const off = 'Report: I would turn off Hanahira Claude UI.'
    for (const origin of [{ kind: 'peer' }, { kind: 'peer-send-message' }, { kind: 'channel', server: 'slack' }, { kind: 'scheduled-trigger' }, { kind: 'coordinator' }, { kind: 'plugin', name: 'other' }]) {
      state.set('skill', on)
      await one('prompt.submit')(make(), { text: off, origin }, async () => 'ok')
      expect([origin.kind, state.get('skill')]).toEqual([origin.kind, on])
    }
    for (const origin of [{ kind: 'composer' }, { kind: 'bridge' }, { kind: 'sdk' }, undefined]) {
      state.set('skill', on)
      await one('prompt.submit')(make(), { text: 'Hanahira Claude UI off', origin }, async () => 'ok')
      expect((state.get('skill') as { on: boolean }).on).toBe(false)
    }
    await one('prompt.submit')(make(), { text: '/band:hanahira-claude-ui ultra', command: { name: 'band:hanahira-claude-ui', args: 'ultra' }, origin: { kind: 'plugin', name: 'band' } }, async () => 'ok')
    expect(state.get('skill')).toMatchObject({ on: true, level: 'ultra' })
    done()
  })

  test('a task stopped by hand settles its card only when it was stopped', async () => {
    state.clear()
    const $ = live()
    const stop = (result: unknown) => one('tool.call')($, { tool: 'TaskStop', task_id: 'b1', tool_use_id: 't' }, async () => result)
    state.set('agents', [card('b1', { kind: 'shell' })])
    for (const failed of [{ deny: 'not now' }, { isError: true, text: 'No task found' }, null, undefined]) {
      await stop(failed)
      expect(cards()[0]!.status).toBe('running')
    }
    await stop({ result: { task_id: 'b1' } })
    expect(cards()[0]!.status).toBe('stopped')
    done()
  })

  test('Save never costs another project its level: a read that fails saves nothing, a write from another session is kept', async () => {
    state.clear()
    state.set('skill', { on: true, loaded: [], level: 'ultra' })
    const toasts: string[] = []
    const make = (store: unknown) => {
      const $ = live()
      return engine({ ...$, session: { ...$.session, root: async () => '/work/app' }, store, ui: { log() {}, toast: (t: string) => void toasts.push(t) } })
    }
    const unread = storeOf({ defaultLevels: { '/work/site': 'lite' } })
    await expect(saveDefault(make({ ...unread, get: async () => { throw new Error('busy') } }) as never)).rejects.toThrow('busy')
    expect(unread.kept('defaultLevels')).toEqual({ '/work/site': 'lite' })
    expect(toasts).toEqual([])
    // Another session saves between this one's read and its write.
    const raced = storeOf({ defaultLevels: { '/work/site': 'lite' } })
    let once = true
    const get = async (k: string, o?: { isVersioned?: boolean }) => {
      const r = await raced.get(k, o)
      if (once) { once = false; await raced.set('defaultLevels', { '/work/site': 'lite', '/work/shop': 'full' }) }
      return r
    }
    await saveDefault(make({ ...raced, get }) as never)
    expect(raced.kept('defaultLevels')).toEqual({ '/work/site': 'lite', '/work/shop': 'full', '/work/app': 'ultra' })
    expect(toasts).toHaveLength(1)
    done()
  })

  test('an agent that ends in the foreground keeps the speed it was measured at', async () => {
    state.clear()
    state.set('agents', [card('a1', { tps: 42, background: false })])
    await one('tool.call')(live(), { tool: 'Agent', description: 'd', tool_use_id: 't' }, async () => ({ result: { agentId: 'a1', status: 'completed' } }))
    expect(cards()[0]).toMatchObject({ status: 'done', tps: 42 })
    done()
  })

  test('the branch beside the project: its name, a new repository\'s too, and the commit when none is checked out', async () => {
    state.clear()
    const git = (answers: Record<string, string>) => engine({
      ...live(),
      process: { run: async (argv: string[]) => { const out = answers[argv[1]!]; return out === undefined ? { exitCode: 128, stdout: '' } : { exitCode: 0, stdout: `${out}\n` } } },
    })
    const branch = async ($: unknown) => { await one('session.start')($, {}, async () => 's'); return (state.get('info') as { branch: string | null }).branch }
    expect(await branch(git({ 'symbolic-ref': 'main', 'rev-parse': 'a1b2c3d' }))).toBe('main')
    expect(await branch(git({ 'symbolic-ref': 'main' }))).toBe('main') // no commit yet
    expect(await branch(git({ 'rev-parse': 'a1b2c3d' }))).toBe('a1b2c3d')
    expect(await branch(git({}))).toBe(null)
    done()
  })

  test('a background command\'s card ends the way the command did, and its notification has the last word', async () => {
    state.clear()
    clock = 9_000_000
    state.set('agents', ['ok', 'bad', 'cut', 'held', 'bare'].map(id => card(id, { kind: 'shell' })))
    const beats: (() => unknown)[] = []
    let asked: string[] = []
    const $ = live()
    Object.assign($, {
      clock: { ...$.clock, every: (_ms: number, f: () => unknown) => (beats.push(f), { cancel() {} }) },
      process: { run: async (argv: string[]) => { if (argv[0] === 'sh') asked = argv.slice(4); return { exitCode: 0, stdout: 'D /t/tasks/ok.output\nX /t/tasks/bad.output\nK /t/tasks/cut.output\nF /t/tasks/held.output\nF /t/tasks/bare.output\nH /t/tasks/held.output\nOK\n' } } },
    })
    await one('session.start')($, {}, async () => 's')
    const settle = async () => { for (let i = 0; i < 5; i++) for (const f of beats) await f(); await new Promise<void>(r => (globalThis as unknown as { setTimeout: (f: () => void, ms: number) => void }).setTimeout(r, 5)) }
    const as = () => Object.fromEntries(cards().map(a => [a.id, a.status]))
    await settle()
    // A file nobody holds that names no ending is not called an end at the first look.
    expect(as()).toEqual({ ok: 'done', bad: 'error', cut: 'stopped', held: 'running', bare: 'running' })
    // Asked for by their own ids: a command started before a /clear has the old session's folder.
    expect(asked).toEqual(['ok', 'bad', 'cut', 'held', 'bare'])
    clock += 10_000
    await settle()
    expect(as()).toMatchObject({ held: 'running', bare: 'done' })
    await one('prompt.submit')($, { text: '<task-notification><task-id>bare</task-id><status>failed</status></task-notification>', origin: { kind: 'task-notification' } }, async () => 'p')
    expect(as()).toMatchObject({ bare: 'error' })
    done()
  })

  test('a prompt that quotes a notification is still the person\'s', async () => {
    state.clear()
    const $ = engine({ ...live(), store: storeOf() })
    state.set('agents', [card('a1')])
    state.set('skill', { on: true, loaded: ['core'], level: 'full' })
    await one('prompt.submit')($, { text: 'Hanahira Claude UI off\nwhat was this?\n<task-notification><task-id>a1</task-id><status>failed</status></task-notification>', origin: { kind: 'composer' } }, async () => 'ok')
    expect((state.get('skill') as { on: boolean }).on).toBe(false)
    expect(cards()[0]!.status).toBe('running')
    done()
  })

  test('an agent that outlives its turn: the octopus rests from the agent\'s end, and is not asleep at once', async () => {
    state.clear()
    const g = globalThis as { h?: unknown; Fragment?: unknown }
    const keep = { h: g.h, Fragment: g.Fragment }
    type Node = { type: unknown; props: Record<string, unknown> | null; children: unknown[] }
    g.h = (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): Node => ({ type, props, children })
    g.Fragment = 'Fragment'
    const bot = (n: unknown): string => {
      if (Array.isArray(n)) return n.map(bot).join('')
      const node = n as Node | null
      if (!node || typeof node !== 'object' || !('type' in node)) return ''
      return (node.type === 'Svg' && node.props?.alt === 'Hanahira Claude UI' ? String(node.props.source) : '') + bot(node.children)
    }
    const $ = engine({ ...live(), store: storeOf(), ui: { log() {}, resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button', Svg: 'Svg' }) } })
    const draw = async () => bot(await one('ui.render:{"component":"AbovePrompt"}')($, { props: { isWorking: false, hasSurvey: false }, surface: 'desktop' }, async () => null))
    try {
      await one('turn.start')($, {}, async () => 't')
      state.set('agents', [card('a1')])
      await one('turn.complete')($, { reason: 'end', durationMs: 10 }, async () => 'c')
      clock += 200_000
      await one('turn.complete')($, { agentId: 'a1', reason: 'end' }, async () => 'c')
      expect(await draw()).not.toContain('class="zee"')
      clock += 100_000
      expect(await draw()).toContain('class="zee"')
    } finally {
      g.h = keep.h
      g.Fragment = keep.Fragment
      done()
    }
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
