// The band in the engine itself: `claude plugin test <folder>` loads the plugin, draws it on each
// surface and presses it. `bun test` has no engine and leaves these out (scripts/test-preload.ts).
import type { On } from 'claude-code'
import { describe, expect, mock, test } from 'claude-code/testing'

import { tagOf } from './mode'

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
const host = (on: On, over: { account?: string; store?: Record<string, unknown>; rows?: unknown[]; history?: string; ran?: string[] } = {}) => {
  const sent: string[] = []
  const toasts: string[] = []
  // Every theme the app was told to wear, by its name.
  const worn: string[] = []
  // And whether each came with a scene, and with message shapes.
  const parts: string[] = []
  const clock = mock.clock(on, { now: Date.parse('2027-01-15T05:00:00.000Z') })
  mock.store(on, over.store ?? {})
  on('session.root', () => ({ value: ROOT }))
  on('session.cwd', () => ({ value: ROOT }))
  on('session.id', () => ({ value: 's1' }))
  on('session.model', () => ({ value: 'claude-opus-5-6' }))
  on('session.messages', () => ({ value: over.rows ?? [] }) as never)
  on('session.usage', () => ({ value: USAGE }) as never)
  on('session.authorize', () => ({ value: null }) as never)
  // As the real engine: a plugin is refused the account, which stands in the session's environment.
  on('session.identity', () => ({ value: { deny: 'not for plugins' } }) as never)
  on('env.get', () => ({ value: over.account }) as never)
  on('theme.set', (_, e) => (parts.push(`${'backdrop' in e ? 'scene' : '-'} ${'style' in e ? 'shapes' : '-'}`), worn.push((e as { colors?: { label: string } }).colors?.label ?? '?'), { value: { isDrawn: true, requestId: 'theme' } }) as never)
  on('theme.clear', () => (worn.push('own'), { value: { isDrawn: false, reason: 'cleared' } }) as never)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  // The kit has no conversation to swap: one that goes through is in handlers.spec.ts.
  on('session.load', () => ({ skip: 'on hold' }))
  on('agent.list', () => ({ value: [] }))
  on('process.run', (_, e) => {
    over.ran?.push(JSON.stringify(e))
    return { value: { exitCode: 0, stdout: JSON.stringify(e).includes('usage.pl') ? (over.history ?? '') : JSON.stringify(e).includes('symbolic-ref') ? 'main\n' : '', stderr: '' } } as never
  })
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
  return { clock, sent, toasts, worn, parts }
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

  const PAGE = { plugin: 'hanahira-claude-ui', component: 'Pane', requestId: 'hanahira-board', surface: 'desktop', props: { title: 'x', isFocused: true, bodyColumns: 160, placement: 'full', scroll: { offset: 0, bodyRows: 40 }, view: {} } } as never
  test('a theme pressed is worn at once and kept for that account', async ($, on) => {
    const { worn } = host(on, { account: 'me', store: { [`theme:${tagOf('you')}`]: 'pine' } })
    await $.session.start(start)
    // Another person's choice on the same machine is not this one's, and no theme of anybody's is cleared.
    expect(worn).toEqual([])
    const page = await $.ui.mount(PAGE)
    await page.press({ key: 'tab-theme' })
    await page.press({ key: 'theme-cherry' })
    expect(worn).toEqual(['Cherry blossom'])
    // A reply that was there before anybody spoke comes with nothing behind it.
    const old = await $.ui.mount({ plugin: 'hanahira-claude-ui', component: 'AssistantMessage', requestId: 'm0', surface: 'desktop', props: { text: 'Said before', isFirstOfReply: true } } as never)
    expect(await shows(old, '@keyframes')).toBe(false)
    await old.unmount()
    for (const [component, props] of [['Backdrop', { scene: 'cherry', plugin: 'hanahira-claude-ui', glass: false }], ['Spinner', { word: 'Working', message: null, suffix: '…', mode: 'thinking' }]] as const) {
      const drawn = await $.ui.mount({ plugin: 'hanahira-claude-ui', component, requestId: 'x', surface: 'desktop', props } as never)
      expect([component, await shows(drawn, '@keyframes')]).toEqual([component, true])
      await drawn.unmount()
    }
    expect(await shows(page, 'Cherry blossom, in use')).toBe(true)
    // The festivals are a group of their own on the same page.
    await page.press({ key: 'looks-festivals' })
    await page.press({ key: 'theme-christmas' })
    expect(worn.at(-1)).toBe('Christmas night')
    for (const [key, theme] of [['looks-skies', 'theme-aurora'], ['looks-stories', 'theme-dragon']] as const) {
      await page.press({ key })
      await page.press({ key: theme })
    }
    expect(worn.splice(2)).toEqual(['Northern lights', 'Dragon castle'])
    await page.press({ key: 'looks-places' })
    await page.press({ key: 'theme-own' })
    expect(worn).toEqual(['Cherry blossom', 'Christmas night', 'own'])
  })
  test('the effects: each is worn at once, kept for the account, and read again by a new session', async ($, on) => {
    const { parts } = host(on, { account: 'me', store: { [`theme:${tagOf('me')}`]: 'pine', [`look:${tagOf('me')}`]: { fps: 60, shapes: false, scene: 'odd' } } })
    await $.session.start(start)
    expect(parts).toEqual(['scene -'])
    const scene = async () => {
      const drawn = await $.ui.mount({ plugin: 'hanahira-claude-ui', component: 'Backdrop', requestId: 'x', surface: 'desktop', props: { scene: 'pine', plugin: 'hanahira-claude-ui', glass: false } } as never)
      const has = await shows(drawn, 'steps(')
      await drawn.unmount()
      return has
    }
    const page = await $.ui.mount(PAGE)
    await page.press({ key: 'tab-effects' })
    expect(await shows(page, '60, in use')).toBe(true)
    await page.press({ key: 'fx-fps-0' })
    expect([await shows(page, 'Unlimited, in use'), await scene()]).toEqual([true, false])
    await page.press({ key: 'fx-fps-30' })
    expect(await scene()).toBe(true)
    // The petals, rain or here the fireflies alone: gone from the picture, which stays; another theme keeps its own.
    const flies = async (scene = 'pine') => {
      const drawn = await $.ui.mount({ plugin: 'hanahira-claude-ui', component: 'Backdrop', requestId: 'x', surface: 'desktop', props: { scene, plugin: 'hanahira-claude-ui', glass: false } } as never)
      const has = [await shows(drawn, scene === 'pine' ? 'animation:fly' : 'animation:rain'), await shows(drawn, '<svg')]
      await drawn.unmount()
      return has
    }
    expect([await flies(), await shows(page, 'Fireflies')]).toEqual([[true, true], true])
    await page.press({ key: 'fx-loose-off' })
    expect([await flies(), await flies('hydrangea'), parts.length]).toEqual([[false, true], [true, true], 1])
    await page.press({ key: 'fx-loose-on' })
    expect(await flies()).toEqual([true, true])
    // The scene off: the colours stay, with no backdrop, and what only the scene has is not offered.
    await page.press({ key: 'fx-scene-off' })
    expect(parts).toEqual(['scene -', '- -'])
    expect(await shows(page, 'fx-fps-30')).toBe(false)
    await page.press({ key: 'fx-shapes-on' })
    expect(parts.at(-1)).toBe('- shapes')
  })
  test('a new session wears what its account picked before', async ($, on) => {
    const { worn } = host(on, { account: 'you', store: { [`theme:${tagOf('you')}`]: 'pine' } })
    await $.session.start(start)
    expect(worn).toEqual(['Pine'])
  })
  test('two people on one machine: neither changes what the other sees', async ($, on) => {
    // What older versions kept for everybody goes to the first who comes, and to no other.
    const who = { account: 'one', store: { 'theme:undefined': 'pine', 'look:undefined': { fps: 60 } } }
    const { worn } = host(on, who)
    const page = async (tab: string, key: string) => {
      const p = await $.ui.mount(PAGE)
      await p.press({ key: `tab-${tab}` })
      await p.press({ key })
      await p.unmount()
    }
    const sees = async (tab: string, what: string) => {
      const p = await $.ui.mount(PAGE)
      await p.press({ key: `tab-${tab}` })
      const has = await shows(p, what)
      await p.unmount()
      return has
    }
    await $.session.start(start)
    expect([worn.at(-1), await sees('effects', '60, in use')]).toEqual(['Pine', true])
    who.account = 'two'
    await $.session.start(start)
    expect([worn.at(-1), await sees('effects', '12, in use')]).toEqual(['own', true])
    await page('theme', 'theme-hydrangea')
    await page('effects', 'fx-fps-30')
    who.account = 'one'
    await $.session.start(start)
    expect([worn.at(-1), await sees('effects', '60, in use')]).toEqual(['Pine', true])
    // Claude's own look is a choice as well: the old shared theme does not come back over it.
    await page('theme', 'theme-own')
    await $.session.start(start)
    expect(worn.at(-1)).toBe('own')
    who.account = 'two'
    await $.session.start(start)
    expect([worn.at(-1), await sees('effects', '30, in use')]).toEqual(['Hydrangea', true])
  })
  test('with no account named, a theme is kept for the login and the page says so', async ($, on) => {
    const { worn } = host(on, { store: { [`theme:${tagOf('you')}`]: 'pine' } })
    await $.session.start(start)
    expect(worn).toEqual([])
    const page = await $.ui.mount(PAGE)
    await page.press({ key: 'tab-theme' })
    expect(await shows(page, 'everyone who uses this login')).toBe(true)
    await page.press({ key: 'theme-ink' })
    expect(worn).toEqual(['Ink'])
    expect(await shows(page, 'Ink, in use')).toBe(true)
  })

  test('Settings opens the page: both levels, and the machine\'s history by project', async ($, on) => {
    const lines = [
      'T\tc1\tFix the till',
      'W\tc1\tMali',
      'U\tc1\t/srv/shop\t2027-01-14\tclaude-opus-5-6\t1000000\t100000\t0\t0\t0\t120000\t3\t1799920800',
      'T\tc2\tNew landing page',
      'U\tc2\t/srv/site\t2027-01-15\tclaude-opus-5-6\t2000000\t0\t0\t0\t0\t60000\t1\t1799990000',
    ].join('\n')
    const ran: string[] = []
    const { sent, toasts } = host(on, { history: `D\t1\t2\t0\n${lines}`, ran })
    const opened: string[] = []
    on('ui.open', (_, e) => {
      opened.push(JSON.stringify(e))
      return { value: { isPlaced: true } } as never
    })
    on('process.hookEnv', () => ({ value: { CLAUDE_PLUGIN_ROOT: '/p', CLAUDE_PLUGIN_DATA: '/d' } }) as never)
    await $.session.start(start)
    const band = await $.ui.mount({ ...(BAND as object), surface: 'desktop' } as never)
    await band.press({ key: 'settings' })
    await band.unmount()
    expect(opened.join()).toContain('"placement":"full"')
    const pane = { plugin: 'hanahira-claude-ui', component: 'Pane', requestId: 'hanahira-board', props: { title: 'x', isFocused: true, bodyColumns: 160, placement: 'full', scroll: { offset: 0, bodyRows: 40 }, view: {} } }
    for (const surface of ['desktop', 'terminal'] as const) {
      const ui = await $.ui.mount({ ...pane, surface } as never)
      for (let i = 0; i < 20 && !(await shows(ui, 'Projects by cost')); i++) await Promise.resolve()
      expect([surface, await shows(ui, '≈$14.00')]).toEqual([surface, true])
      await ui.press({ key: 'tab-sessions' })
      expect([surface, await shows(ui, 'Fix the till'), await shows(ui, 'New landing page'), await shows(ui, 'Mali')]).toEqual([surface, true, true, true])
      // A project is picked from the overview, and stays picked in the other parts.
      await ui.press({ key: 'tab-overview' })
      await ui.press({ key: 'project-0' })
      expect([surface, await shows(ui, 'Cost by day')]).toEqual([surface, true])
      await ui.press({ key: 'tab-sessions' })
      expect([await shows(ui, 'Fix the till'), await shows(ui, 'New landing page')]).toEqual([false, true])
      // Deleting asks first, and Keep takes the question away.
      await ui.press({ key: 'forget' })
      expect([surface, await shows(ui, 'cannot be opened again')]).toEqual([surface, true])
      await ui.press({ key: 'forget-no' })
      expect(ran.some(r => r.includes('"c2"'))).toBe(false)
      if (surface === 'terminal') {
        await ui.press({ key: 'forget' })
        await ui.press({ key: 'forget-yes' })
        for (let i = 0; i < 20 && !toasts.join().includes('deleted'); i++) await Promise.resolve()
        expect(ran.filter(r => r.includes('"c2"') && !r.includes('"c1"')).length).toBe(1)
        expect(ran.at(-1)).toContain('"-s1"')
        for (let i = 0; i < 20 && !(await shows(ui, '1 session deleted, 2 kept')); i++) await Promise.resolve()
        expect(await shows(ui, '1 session deleted, 2 kept')).toBe(true)
      }
      await ui.press({ key: 'project-all' })
      await ui.press({ key: 'tab-overview' })
      expect(await shows(ui, 'last used first')).toBe(false)
      await ui.press({ key: 'metric-newest' })
      expect([surface, await shows(ui, 'last used first')]).toEqual([surface, true])
      await ui.press({ key: 'metric-usd' })
      expect(await shows(ui, 'last used first')).toBe(false)
      await ui.unmount()
    }
    const ui = await $.ui.mount({ ...pane, surface: 'desktop' } as never)
    await ui.press({ key: 'start-ultra' })
    expect(toasts.join()).toContain('shop start at ULTRA')
    await ui.press({ key: 'now-lite' })
    expect(sent.join()).toContain('lite')
    await ui.unmount()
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
