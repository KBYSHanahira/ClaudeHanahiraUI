// The band in the engine itself: `claude plugin test <folder>` loads the plugin, draws it on each
// surface and presses it. `bun test` has no engine and leaves these out (scripts/test-preload.ts).
import type { On } from 'claude-code'
import { describe, expect, mock, test } from 'claude-code/testing'

const BAND = {
  plugin: 'hanahira-claude-ui',
  component: 'AbovePrompt',
  requestId: 'band',
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 40, bodyColumns: 160 },
} as never

const ROOT = '/srv/shop'
const USAGE = {
  cost: { usd: 1.25 },
  context: { tokens: 46_000, window: 200_000, percent: 23 },
  rateLimits: [{ kind: 'five_hour', percentUsed: 41, resetsAt: '2027-01-15T08:00:00.000Z' }],
}
/** What stands beneath the plugin, as a session has it. `sent` is every command the band ran. */
const host = (on: On, over: { store?: Record<string, unknown>; rows?: unknown[] } = {}) => {
  const sent: string[] = []
  const toasts: string[] = []
  const clock = mock.clock(on, { now: Date.parse('2027-01-15T05:00:00.000Z') })
  mock.store(on, over.store ?? {})
  on('session.root', () => ({ value: ROOT }))
  on('session.cwd', () => ({ value: ROOT }))
  on('session.id', () => ({ value: 's1' }))
  on('session.model', () => ({ value: 'claude-opus-5-6' }))
  on('session.messages', () => ({ value: over.rows ?? [] }) as never)
  on('session.usage', () => ({ value: USAGE }) as never)
  on('session.authorize', () => ({ value: null }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  // The kit has no conversation to swap: one that goes through is in handlers.spec.ts.
  on('session.load', () => ({ skip: 'on hold' }))
  on('agent.list', () => ({ value: [] }))
  on('process.run', (_, e) => ({ value: { exitCode: 0, stdout: JSON.stringify(e).includes('symbolic-ref') ? 'main\n' : '', stderr: '' } }) as never)
  on('command.run', (_, e) => {
    sent.push(JSON.stringify(e))
    return { text: '' }
  })
  on('prompt.submit', (_, e) => ({ text: e.text }) as never)
  on('ui.toast', (_, e) => {
    toasts.push(JSON.stringify(e))
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))
  return { clock, sent, toasts }
}
/** Whether the drawing says `what`, in words or in a picture's alt. */
const shows = async (ui: { drawn: () => Promise<unknown> }, what: string) => JSON.stringify(await ui.drawn()).includes(what)
const start = { cwd: ROOT, surface: 'desktop', isInteractive: true } as never

describe('the band in the engine', () => {
  test('draws its figures on every surface', async ($, on) => {
    host(on)
    await $.session.start(start)
    for (const surface of ['desktop', 'terminal', 'vscode', 'mobile'] as const) {
      const ui = await $.ui.mount({ ...(BAND as object), surface } as never)
      const seen = JSON.stringify(await ui.drawn())
      expect([surface, seen.includes('23%'), seen.includes('41%'), seen.includes('shop')]).toEqual([surface, true, true, true])
      await ui.unmount()
    }
  })

  test('a level pressed is sent as the command, shown at once, and saved for new chats', async ($, on) => {
    const { sent, toasts } = host(on)
    await $.session.start(start)
    const ui = await $.ui.mount({ ...(BAND as object), surface: 'desktop' } as never)
    expect(await ui.find({ key: 'level-save' })).toBe(undefined)
    await ui.press({ key: 'level-ultra' })
    expect(sent.length).toBe(1)
    expect(sent[0]).toContain('ultra')
    expect(await shows(ui, 'Ultra, in use')).toBe(true)
    await ui.press({ key: 'level-save' })
    expect(toasts.join()).toContain('shop start at')
    expect(await ui.find({ key: 'level-save' })).toBe(undefined)
    await ui.unmount()
  })

  test('on the terminal the same buttons are words, and the level in use is lit', async ($, on) => {
    host(on)
    await $.session.start(start)
    const ui = await $.ui.mount({ ...(BAND as object), surface: 'terminal' } as never)
    const lit = async (key: string) => JSON.stringify(await ui.find({ key })).includes('"backgroundColor":"#') && !JSON.stringify(await ui.find({ key })).includes('hover":{"color"')
    expect([await lit('level-off'), await lit('level-lite')]).toEqual([true, false])
    await ui.press({ key: 'level-lite' })
    expect([await lit('level-off'), await lit('level-lite')]).toEqual([false, true])
    expect((await ui.find({ key: 'level-save' }))?.text).toContain('Save')
    await ui.unmount()
  })

  test('a project saved at a level opens each new chat at it; another project does not', async ($, on) => {
    host(on, { store: { defaultLevels: { [ROOT]: 'lite', '/srv/other': 'ultra' } } })
    await $.session.start(start)
    const ui = await $.ui.mount({ ...(BAND as object), surface: 'desktop' } as never)
    expect(await shows(ui, 'Lite, in use')).toBe(true)
    await ui.unmount()
  })

  test("the person's own words switch it; another session's report, naming the same words, does not", async ($, on) => {
    host(on)
    await $.session.start(start)
    const ui = await $.ui.mount({ ...(BAND as object), surface: 'desktop' } as never)
    const say = (text: string, kind: string) => $.prompt.submit({ text, origin: { kind } } as never)
    await say('/Hanahira Claude UI ultra', 'composer')
    expect(await shows(ui, 'Ultra, in use')).toBe(true)
    await say('turn off Hanahira Claude UI', 'peer')
    expect(await shows(ui, 'Ultra, in use')).toBe(true)
    await say('ปิด Hanahira Claude UI ได้ไหม', 'composer')
    expect(await shows(ui, 'Off, in use')).toBe(true)
    await ui.unmount()
  })

  test('a refused /clear leaves the band as it was', async ($, on) => {
    host(on)
    await $.session.start(start)
    const ui = await $.ui.mount({ ...(BAND as object), surface: 'desktop' } as never)
    await $.prompt.submit({ text: '/Hanahira Claude UI ultra', origin: { kind: 'composer' } } as never)
    expect(await $.session.load({ messages: [] } as never)).toEqual({ skip: 'on hold' })
    expect(await shows(ui, 'Ultra, in use')).toBe(true)
    await ui.unmount()
  })

  test('the guard refuses a command before it runs, and lets the rest run', async ($, on) => {
    host(on)
    const ran: string[] = []
    on('tool.call', (_, e) => {
      ran.push(String((e as { command?: unknown }).command))
      return { result: {} } as never
    })
    await $.session.start(start)
    const refused = await $.tool.call({ tool: 'Bash', command: 'docker compose down -v' } as never)
    expect(JSON.stringify(refused)).toContain('blocked')
    await $.tool.call({ tool: 'Bash', command: 'docker compose down' } as never)
    expect(ran).toEqual(['docker compose down'])
  })

  test('a survey takes the band\'s place', async ($, on) => {
    host(on)
    on('ui.render', ($, e) => {
      const { Text } = $.ui.resolve(e)
      return <Text>survey</Text>
    })
    await $.session.start(start)
    const ui = await $.ui.mount({ ...(BAND as object), surface: 'desktop', props: { hasSurvey: true, isCollapsed: false, isWorking: false, maxRows: 40, bodyColumns: 160 } } as never)
    expect([await shows(ui, 'survey'), await shows(ui, '23%')]).toEqual([true, false])
    await ui.unmount()
  })

  test('what an older version stored, in any shape, costs a figure and not the band', async ($, on) => {
    host(on, { store: { defaultLevels: 'ultra', defaultLevel: 7 } })
    await $.session.start(start)
    const ui = await $.ui.mount({ ...(BAND as object), surface: 'desktop' } as never)
    expect(await shows(ui, 'Off, in use')).toBe(true)
    await ui.unmount()
  })
})
