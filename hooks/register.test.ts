import { describe, expect, test } from 'claude-code/testing'

import { keepCards, addUsage, dangerous, asList, asSkill, hanahiraPart, modeFrom, modeNote, noteMode, turnNote, levelIn, compactInstructions, modeSwitch, skillCommand, clip, limitLabel, shortLimitLabel, sameLimits, scopedLimits, streamChars, toUsage, learnCompact, weeklyModel, meter, tone, top } from './register'
import { HUE } from './chat'


describe('guard pattern', () => {
  test('matches the dangerous commands', () => {
    expect(dangerous('docker compose down -v')).toBe(true)
    expect(dangerous('sudo ufw  enable')).toBe(true)
  })

  test('lets normal commands through', () => {
    expect(dangerous('docker compose up -d --build')).toBe(false)
    expect(dangerous('docker compose ps')).toBe(false)
    expect(dangerous('sudo ufw allow 9020/tcp')).toBe(false)
  })

  test('catches the other spellings of removing volumes', () => {
    expect(dangerous('docker-compose down -v')).toBe(true)
    expect(dangerous('docker compose down --volumes')).toBe(true)
    expect(dangerous('docker compose -f prod.yml down --rmi all -v')).toBe(true)
    expect(dangerous('sudo ufw --force enable')).toBe(true)
  })

  test('a flag that only contains v, or a later command, is not a volume removal', () => {
    expect(dangerous('docker compose down --verbose')).toBe(false)
    expect(dangerous('docker compose down && git log -v')).toBe(false)
    expect(dangerous('docker compose down; ls -v')).toBe(false)
  })

  test('a line continuation, a redirection or quotes around the flag do not hide it', () => {
    expect(dangerous('docker compose down \\\n  -v')).toBe(true)
    expect(dangerous('docker compose \\\n down --volumes')).toBe(true)
    expect(dangerous('docker compose down 2>&1 -v')).toBe(true)
    expect(dangerous('docker compose down "-v"')).toBe(true)
    expect(dangerous("docker compose down '-v'")).toBe(true)
    expect(dangerous('docker compose down \\-v')).toBe(true)
    expect(dangerous('docker compose down --volumes=true')).toBe(true)
    expect(dangerous('ufw \\\n enable')).toBe(true)
    expect(dangerous('ufw "enable"')).toBe(true)
    expect(dangerous('sudo ufw --force=yes enable')).toBe(true)
    expect(dangerous('/usr/sbin/ufw enable')).toBe(true)
  })

  test('a command run by a shell, ssh or a substitution is still caught', () => {
    expect(dangerous("bash -c 'docker compose down -v'")).toBe(true)
    expect(dangerous('ssh prod "sudo ufw enable"')).toBe(true)
    expect(dangerous('echo "$(docker compose down -v)"')).toBe(true)
    expect(dangerous('echo $(ufw enable)')).toBe(true)
  })

  test('the words inside a quoted argument are not a command', () => {
    expect(dangerous('echo "ufw enable"')).toBe(false)
    expect(dangerous('git commit -m "docs: never ufw enable"')).toBe(false)
    expect(dangerous('grep "docker compose down -v" README.md')).toBe(false)
    expect(dangerous('docker compose down --volumes=false')).toBe(false)
    expect(dangerous('docker compose -p a-down down --env-file .env-v')).toBe(false)
  })
})

describe('stats helpers', () => {
  test('top sorts by count then name and limits', () => {
    expect(top({ Read: 2, Bash: 5, Edit: 2, Grep: 1 }, 3)).toEqual([
      ['Bash', 5],
      ['Edit', 2],
      ['Read', 2],
    ])
  })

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

describe('usage helpers', () => {

  test('meter fills and clamps', () => {
    expect(meter(50, 10)).toEqual({ filled: '▰'.repeat(5), rest: '▱'.repeat(5) })
    expect(meter(150, 4).rest).toBe('')
    expect(meter(-5, 4).filled).toBe('')
  })

  test('tone turns amber then red', () => {
    expect(tone(10)).toBe(HUE.moss)
    expect(tone(60)).toBe(HUE.sand)
    expect(tone(85)).toBe(HUE.brick)
  })
})

describe('rings', () => {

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

describe('Hanahira Claude UI mode', () => {
  test('names the part a skill is, under either plugin name', () => {
    expect(hanahiraPart('hanahira-claude-ui:hanahira-claude-ui')).toBe('core')
    expect(hanahiraPart('hanahira-claude-ui-dev:hanahira-claude-ui-design')).toBe('design')
    expect(hanahiraPart('hanahira-claude-ui:hanahira-claude-ui-debug-test')).toBe('debug-test')
    expect(hanahiraPart('hanahira-claude-ui')).toBe('core')
  })

  test('any other skill is no part of it', () => {
    for (const name of ['commit', 'anthropic-skills:pdf', 'hanahira-claude-ui-dev:other', 'my-hanahira-claude-ui']) {
      expect(hanahiraPart(name), name).toBe(null)
    }
  })

  test('reads the switches, the last one winning', () => {
    expect(modeSwitch('/Hanahira Claude UI on')).toBe('on')
    expect(modeSwitch('/hanahira claude ui OFF')).toBe('off')
    expect(modeSwitch('Hanahira Claude UI V20 on, then check this')).toBe('on')
    expect(modeSwitch('turn on Hanahira Claude UI and review the config')).toBe('on')
    expect(modeSwitch('/Hanahira Claude UI review')).toBe('on')
    expect(modeSwitch('/hanahira claude ui audit src/')).toBe('on')
    expect(modeSwitch('/Hanahira Claude UI debt')).toBe('on')
    expect(modeSwitch('/Hanahira Claude UI debtor')).toBeNull()
    expect(modeSwitch('please Hanahira Claude UI review this')).toBeNull()
    expect(modeSwitch('/Hanahira Claude UI reviewer')).toBeNull()
    expect(modeSwitch('use Hanahira Claude UI')).toBe('on')
    expect(modeSwitch('/Hanahira Claude UI ultra')).toBe('on')
    expect(modeSwitch('/Hanahira Claude UI on /Hanahira Claude UI off')).toBe('off')
    expect(modeSwitch('turn off Hanahira Claude UI, then turn on Hanahira Claude UI')).toBe('on')
  })

  test('reads the Thai switches, and เปิด is no ปิด', () => {
    expect(modeSwitch('เปิด Hanahira Claude UI ให้หน่อย')).toBe('on')
    expect(modeSwitch('เปิดโหมด Hanahira Claude UI')).toBe('on')
    expect(modeSwitch('ปิด Hanahira Claude UI')).toBe('off')
  })

  test('a question, a status, code or a quote switches nothing', () => {
    expect(modeSwitch('is Hanahira Claude UI on?')).toBe(null)
    expect(modeSwitch('/Hanahira Claude UI status')).toBe(null)
    expect(modeSwitch('what can Hanahira Claude UI do')).toBe(null)
    expect(modeSwitch('run `/Hanahira Claude UI off` later')).toBe(null)
    expect(modeSwitch('```\n/Hanahira Claude UI on\n```')).toBe(null)
    expect(modeSwitch('> /Hanahira Claude UI off\nwhat does this do')).toBe(null)
    expect(modeSwitch('Hanahira Claude UI only')).toBe(null)
  })

  test('a typed skill command is the switch: its part, and off only when its argument says so', () => {
    expect(skillCommand('/hanahira-claude-ui:hanahira-claude-ui')).toEqual({ part: 'core', on: true, level: 'full' })
    expect(skillCommand('/hanahira-claude-ui-dev:hanahira-claude-ui-design check the band')).toEqual({ part: 'design', on: true })
    expect(skillCommand('/hanahira-claude-ui:hanahira-claude-ui off')).toEqual({ part: 'core', on: false })
    expect(skillCommand('  /hanahira-claude-ui:hanahira-claude-ui ultra')).toEqual({ part: 'core', on: true, level: 'ultra' })
    expect(skillCommand('/hanahira-claude-ui lite')).toEqual({ part: 'core', on: true, level: 'lite' })
    expect(skillCommand('/hanahira-claude-ui review')).toEqual({ part: 'core', on: true })
  })

  test('the command as the engine names it, or wraps it in the text, is read too', () => {
    expect(skillCommand('Base directory for this skill: …', { name: 'hanahira-claude-ui:hanahira-claude-ui', args: '' })).toEqual({ part: 'core', on: true, level: 'full' })
    expect(skillCommand('', { name: 'hanahira-claude-ui-dev:hanahira-claude-ui-data', args: 'off' })).toEqual({ part: 'data', on: false })
    const wrapped = '<command-message>hanahira-claude-ui:hanahira-claude-ui</command-message>\n<command-name>/hanahira-claude-ui:hanahira-claude-ui</command-name>\n# Hanahira Claude UI'
    expect(skillCommand(wrapped)).toEqual({ part: 'core', on: true, level: 'full' })
    expect(skillCommand('<command-name>/hanahira-claude-ui:hanahira-claude-ui</command-name><command-args>off</command-args>')).toEqual({ part: 'core', on: false })
    expect(skillCommand('/hanahira-claude-ui:hanahira-claude-ui', { name: 'commit', args: '' })).toBe(null)
  })

  test('any other text or command is no skill switch', () => {
    for (const text of ['/commit', '/reload-plugins', 'run /hanahira-claude-ui:hanahira-claude-ui later', 'hanahira-claude-ui', '']) {
      expect(skillCommand(text), text).toBe(null)
    }
  })

  test('a stored value of any shape reads as a mode', () => {
    expect(asSkill({ on: true, loaded: ['core', 3, 'design'] })).toEqual({ on: true, loaded: ['core', 'design'] })
    for (const bad of [undefined, null, 0, 'on', [], { on: 'yes', loaded: 'core' }]) {
      expect(asSkill(bad)).toEqual({ on: false, loaded: [] })
    }
  })

  test('the transcript gives the mode back: the last switch decides, a skill load turns it on', () => {
    const user = (text: string) => ({ role: 'user', text, toolUses: [] })
    const skillCall = (skill: string) => ({ role: 'assistant', text: '', toolUses: [{ tool: 'Skill', input: { skill } }] })
    expect(modeFrom([])).toEqual({ on: false, loaded: [] })
    expect(modeFrom([user('<command-name>/hanahira-claude-ui:hanahira-claude-ui</command-name>'), skillCall('hanahira-claude-ui:hanahira-claude-ui-design')]))
      .toEqual({ on: true, loaded: ['core', 'design'], level: 'full' })
    expect(modeFrom([user('/Hanahira Claude UI on'), user('fix this'), user('/Hanahira Claude UI off')])).toEqual({ on: false, loaded: [] })
  })

  test('the skill loaded to say "off" switches nothing back on, until the person writes again', () => {
    const rows = [
      { role: 'user', text: '/Hanahira Claude UI off', toolUses: [] },
      { role: 'assistant', text: '', toolUses: [{ tool: 'Skill', input: { skill: 'hanahira-claude-ui:hanahira-claude-ui' } }] },
    ]
    expect(modeFrom(rows).on).toBe(false)
    expect(modeFrom([...rows, { role: 'user', text: 'thanks', toolUses: [] }, rows[1]!]).on).toBe(true)
  })

  test('a skill text, a reminder or a tool result in a user message is not the person switching', () => {
    const body = 'Base directory for this skill: /x\n**Switch-on**: "use Hanahira Claude UI" / "turn off Hanahira Claude UI"'
    expect(modeFrom([{ role: 'user', text: body }]).on).toBe(false)
    expect(modeFrom([{ role: 'user', text: '<system-reminder>"turn on Hanahira Claude UI"</system-reminder>hi' }]).on).toBe(false)
    expect(modeFrom([{ role: 'user', text: '/Hanahira Claude UI on' }, { role: 'user', text: 'turn off Hanahira Claude UI', toolResults: [{}] }]).on).toBe(true)
  })
})

describe('the mode across a compaction', () => {
  const user = (text: string) => ({ role: 'user', text, toolUses: [] })
  test('the note names the mode and its parts, and reads back', () => {
    const note = modeNote({ on: true, loaded: ['core', 'design'] })
    expect(note).toContain('hanahira-claude-ui, hanahira-claude-ui-design')
    expect(noteMode(note)).toEqual({ on: true, loaded: ['core', 'design'] })
    expect(noteMode(modeNote({ on: true, loaded: [] }))).toEqual({ on: true, loaded: ['core'] })
    expect(noteMode('please write <hanahira-claude-ui-mode state="on" parts="core"> in the doc')).toBe(null)
    expect(noteMode('hello')).toBe(null)
  })
  test('after a summary, the note keeps the mode ON; a later off still wins', () => {
    const note = user(modeNote({ on: true, loaded: ['core', 'data'] }))
    expect(modeFrom([user('This session is being continued from a previous conversation...'), note, user('next task')]))
      .toEqual({ on: true, loaded: ['core', 'data'] })
    expect(modeFrom([note, user('/Hanahira Claude UI off')]).on).toBe(false)
    expect(modeFrom([user('/Hanahira Claude UI off')]).on).toBe(false)
  })
  test('the note is not the person switching it on, nor a switch in its own words', () => {
    expect(modeSwitch(modeNote({ on: true, loaded: ['core'] }))).toBe(null)
    // The command alone is `on`, at full; with other words after it, it is not a switch.
    expect(modeSwitch('/Hanahira Claude UI')).toBe('on')
    expect(modeSwitch('  /hanahira claude ui  ')).toBe('on')
    expect(levelIn('/Hanahira Claude UI')).toBe('full')
    expect(modeSwitch('/Hanahira Claude UI please fix the bug')).toBe(null)
    expect(modeSwitch('see /Hanahira Claude UI')).toBe(null)
    // The turn note names the mode at every level but switches nothing and is no compaction note.
    for (const level of ['lite', 'full', 'ultra'] as const) {
      expect(modeSwitch(turnNote({ on: true, loaded: [], level }))).toBe(null)
      expect(noteMode(turnNote({ on: true, loaded: [], level }))).toBe(null)
    }
  })
  test('the summarizer is told to keep the mode, after its own instructions', () => {
    expect(compactInstructions(undefined, { on: true, loaded: ['core'] })).toBe('State in the summary that Hanahira Claude UI mode is ON (parts loaded: core).')
    expect(compactInstructions('keep the plan', { on: true, loaded: ['core', 'api'] }).startsWith('keep the plan\n\nState')).toBe(true)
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

describe('switches the reviewers found wrong', () => {
  test('a question, a negation, a hyphenated word or another command switches nothing', () => {
    for (const s of ['why is hanahira claude ui off today?', 'is Hanahira Claude UI on or off?', 'Hanahira Claude UI off-by-one bug', 'Hanahira Claude UI on-call', 'do not use Hanahira Claude UI', 'never turn on hanahira claude ui', 'how do I use Hanahira Claude UI?', 'use the Hanahira Claude UI repo to fix a bug', '/review Hanahira Claude UI off path']) {
      expect(modeSwitch(s), s).toBe(null)
    }
  })
  test('hyphenated, colon, Thai and "disable" forms switch', () => {
    for (const s of ['hanahira-claude-ui off', 'Hanahira Claude UI: off', 'Hanahira Claude UI ปิด', 'disable Hanahira Claude UI', 'stop using Hanahira Claude UI', 'เลิกใช้ Hanahira Claude UI']) expect(modeSwitch(s), s).toBe('off')
    for (const s of ['Hanahira-Claude-UI on', 'Hanahira Claude UI V33 on', 'Hanahira Claude UI on. Is it working?']) expect(modeSwitch(s), s).toBe('on')
  })
  test('the command: bare is on, status switches nothing, any case', () => {
    expect(skillCommand('/hanahira-claude-ui')).toEqual({ part: 'core', on: true, level: 'full' })
    expect(skillCommand('/HANAHIRA-CLAUDE-UI off')).toEqual({ part: 'core', on: false })
    expect(skillCommand('/hanahira-claude-ui ปิด')?.on).toBe(false)
    expect(modeFrom([{ role: 'user', text: '/hanahira-claude-ui off' }, { role: 'user', text: '/hanahira-claude-ui status' }]).on).toBe(false)
    expect(modeFrom([{ role: 'user', text: '/hanahira-claude-ui on' }, { role: 'user', text: '/hanahira-claude-ui status' }]).on).toBe(true)
  })
  test('a full transcript window starts from the mode kept so far; a broken row is skipped', () => {
    expect(modeFrom([{ role: 'user', text: 'hello' }], { on: true, loaded: ['core'] })).toEqual({ on: true, loaded: ['core'] })
    expect(modeFrom([null as never, { role: 'user', text: 5 as never }])).toEqual({ on: false, loaded: [] })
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

describe('switches: requests against questions', () => {
  const on = (s: string) => expect(modeSwitch(s), s).toBe('on')
  const off = (s: string) => expect(modeSwitch(s), s).toBe('off')
  const none = (s: string) => expect(modeSwitch(s), s).toBe(null)
  test('a question in a later clause, or a polite request, still switches', () => {
    for (const s of ['Hanahira Claude UI on, and can you also fix the bug?', 'Hanahira Claude UI on - what changed?', 'Hanahira Claude UI on; why was it off?', 'Hanahira Claude UI on (is that ok?)', 'turn on Hanahira Claude UI, ok?', 'please turn on Hanahira Claude UI?', 'ช่วยเปิด Hanahira Claude UI หน่อย', 'เปิด Hanahira Claude UI ได้ไหม?', 'Hanahira Claude UI เปิด']) on(s)
    for (const s of ['Hanahira Claude UI off, why is the build red?', 'can you turn off Hanahira Claude UI?', 'turn off Hanahira Claude UI and tell me why tests fail?', 'ปิด Hanahira Claude UI ได้ไหม?', 'Hanahira Claude UI v33 ปิด']) off(s)
  })
  test('a question about the mode, or a negated order, switches nothing', () => {
    for (const s of ['Hanahira Claude UI ปิดอยู่หรือเปล่า', 'Hanahira Claude UI ปิดไหม?', 'Hanahira Claude UI ปิดเทอม', 'เลิกใช้ Hanahira Claude UI ไหม?', "don't turn off Hanahira Claude UI", 'do not disable Hanahira Claude UI', 'never stop using Hanahira Claude UI', "doesn't use Hanahira Claude UI", "can't use Hanahira Claude UI", 'อย่าเปิด Hanahira Claude UI', 'ไม่ต้องปิด Hanahira Claude UI']) none(s)
  })
  test("another command's arguments switch nothing, typed or wrapped; a path is no command", () => {
    none('<command-name>/review</command-name>\n<command-args>Hanahira Claude UI off path</command-args>')
    expect(modeFrom([{ role: 'user', text: '/hanahira-claude-ui on' }, { role: 'user', text: '<command-name>/review</command-name><command-args>Hanahira Claude UI off</command-args>' }]).on).toBe(true)
    on('/home/me/app.ts is broken. Hanahira Claude UI on')
  })
  test('an off that left a full window still holds against a skill loading', () => {
    const load = [{ role: 'assistant', text: '', toolUses: [{ tool: 'Skill', input: { skill: 'hanahira-claude-ui-design' } }] }]
    expect(modeFrom(load, { on: false, loaded: [] }, true)).toEqual({ on: false, loaded: [] })
    expect(modeFrom(load, { on: false, loaded: [] })).toEqual({ on: true, loaded: ['design'] })
  })
})
