import { describe, expect, test } from 'claude-code/testing'

import { asSkill, compactInstructions, fromPerson, hanahiraPart, levelIn, modeFrom, modeNote, modeSwitch, noteMode, skillCommand, turnNote } from './mode'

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

describe('switches as people write them', () => {
  const reads = (to: 'on' | 'off' | null, texts: string[]) => {
    for (const t of texts) expect([t, modeSwitch(t)]).toEqual([t, to])
  }
  test('a command is one whatever its sentence asks for after it', () => {
    reads('on', ['/Hanahira Claude UI on can you fix the login bug?', '/Hanahira Claude UI on ช่วยแก้บั๊กหน่อยได้ไหม?', '/Hanahira Claude UI ultra why does it crash?', '/hanahira-claude-ui-ssh:Hanahira Claude UI', '/hanahira-claude-ui-ssh:Hanahira Claude UI review'])
    reads('off', ['/Hanahira Claude UI off why was that so slow?', '/Hanahira Claude UI "off"', '/Hanahira Claude UI off.', '/Hanahira Claude UI off then explain how to use Hanahira Claude UI'])
    expect(levelIn('/Hanahira Claude UI ultra why does it crash?')).toBe('ultra')
  })
  test('told not to, it switches nothing', () => {
    reads(null, [
      'please don’t turn off Hanahira Claude UI', "don't turn Hanahira Claude UI off", 'never disable Hanahira Claude UI',
      'ห้ามปิด Hanahira Claude UI', 'อย่าเพิ่งปิด Hanahira Claude UI', 'อย่าปิด Hanahira Claude UI', 'ยังไม่ได้ปิด Hanahira Claude UI', 'ไม่ต้องเปิด Hanahira Claude UI',
    ])
    reads('on', ["don't forget to turn on Hanahira Claude UI", 'อย่าลืมเปิด Hanahira Claude UI'])
  })
  test('a question about the mode switches nothing; a polite request does', () => {
    reads(null, [
      'why did you turn off Hanahira Claude UI?', 'Did you disable Hanahira Claude UI?', 'what happens if I turn off Hanahira Claude UI?', 'how do I turn off Hanahira Claude UI', 'how do I turn on Hanahira Claude UI?', 'is Hanahira Claude UI on',
      'ปิด Hanahira Claude UI ยังไง', 'ปิด Hanahira Claude UI แล้วหรือยัง?', 'ทำไมถึงปิด Hanahira Claude UI', 'เปิด Hanahira Claude UI หรือยัง', 'เปิด Hanahira Claude UI อยู่ไหม', 'เปิด Hanahira Claude UI อยู่ไหมครับ?', 'วิธีปิด Hanahira Claude UI', 'ถ้าปิด Hanahira Claude UI จะเกิดอะไรขึ้น',
    ])
    reads('off', ['can you turn off Hanahira Claude UI?', 'could you turn Hanahira Claude UI off?', 'ปิด Hanahira Claude UI ได้ไหม?', 'ปิด Hanahira Claude UI แล้วแก้บั๊กต่อ', 'ตอนนี้ปิด Hanahira Claude UI ก่อน'])
    reads('on', ['Hanahira Claude UI on, and can you fix the bug?', 'เปิด Hanahira Claude UI แล้วช่วยดูให้หน่อยได้ไหม?'])
  })
  test('the other ways to say it', () => {
    reads('off', ['Hanahira Claude UI ปิดครับ', 'Hanahira Claude UI ปิดให้หน่อยครับ', 'Hanahira Claude UI ปิด ครับ', 'ปิดใช้งาน Hanahira Claude UI', 'ปิดการใช้งาน Hanahira Claude UI', 'หยุดใช้ Hanahira Claude UI', 'เลิกใช้ Hanahira Claude UI', 'switch off Hanahira Claude UI', 'Hanahira Claude UI mode off', 'turn Hanahira Claude UI off'])
    reads('on', ['Hanahira Claude UI เปิดครับ', 'เปิดใช้งาน Hanahira Claude UI', 'เปิดใช้ Hanahira Claude UI', 'ใช้ Hanahira Claude UI', 'enable Hanahira Claude UI', 'Hanahira Claude UI mode on', 'switch Hanahira Claude UI to ultra', 'เปลี่ยน Hanahira Claude UI เป็น ultra'])
    expect(levelIn('switch Hanahira Claude UI to ultra')).toBe('ultra')
    expect(levelIn('เปลี่ยน Hanahira Claude UI เป็น lite')).toBe('lite')
    expect(levelIn('เปิด Hanahira Claude UI ultra ให้หน่อย')).toBe('ultra')
  })
  test('the mode talked about, quoted or pasted is not switched', () => {
    reads(null, [
      'with Hanahira Claude UI on the band overflows', 'use the Hanahira Claude UI plugin repo', 'README says "Hanahira Claude UI off" switches it, update the wording', 'Add a test for "/Hanahira Claude UI off" in the hooks',
      '~~~\nHanahira Claude UI off\n~~~', '<pasted_content id="a1">\nHanahira Claude UI off\nand more\n</pasted_content id="a1">\nsummarise', 'turn on hanahira-claude-ui-design', 'Hanahira Claude UI ปิดอยู่',
    ])
    reads('on', ['"Hanahira Claude UI on"', '<pasted_content id="a1">\n/Hanahira Claude UI on\n</pasted_content id="a1">'])
  })
  test('told of using it, or of what it does, it is not switched', () => {
    const N = 'Hanahira Claude UI'
    reads(null, [
      `fix the overflow and stop ${N} from flickering`, `we need to stop ${N} crashing on resume`, `please start ${N} dev server`, `add a flag to enable ${N} per project`,
      `clicking Off fails to turn off ${N}`, `after I turn off ${N} the band still shows ON`, `it is hard to turn off ${N}`, `the button should turn off ${N}`, `turn off ${N} button is misaligned`,
      `I use ${N} on my phone`, `people who use ${N} see this bug`, `I was trying to turn off ${N} but it stayed on`,
      `ผมใช้ ${N} แล้วช้ามาก`, `ตอนใช้ ${N} แล้วมันค้าง`, `คนที่ใช้ ${N} เจอปัญหานี้`, `แก้ให้ใช้ ${N} บนมือถือได้`, `ใช้ ${N} ทำอะไรได้บ้าง`, `ใช้ ${N} แล้วค้าง`,
      `ปิด ${N} ไม่ได้`, `ปุ่มปิด ${N} ไม่ทำงาน`, `พอปิด ${N} แล้ว band ยังขึ้นอยู่`, `กดปิด ${N} แล้วไม่ดับ`, `เปิด ${N} ไม่ได้`, `เวลาเปิด ${N} แล้ว band หาย`, `ปิด ${N} แล้วยังขึ้นอยู่`, `ก่อนปิด ${N} ต้องทำอะไร`,
    ])
  })
  test('a word after the name that goes on into something else is no switch', () => {
    const N = 'Hanahira Claude UI'
    reads(null, [
      `Please run the ${N} full test suite`, `the ${N} full release notes are missing`, `${N} on iPhone overflows`, `${N} on VS Code shows no band`, `${N} on startup throws an error`, `${N} on SSH sessions is slow`,
      `${N} on dark theme looks bad`, `${N} lite mode is broken, fix it`, `${N} off button is misaligned`, `with ${N} on, the band overflows`, `put ${N} on the roadmap`, `${N} on แล้ว band หาย`,
    ])
  })
  test('orders with something before or after them still switch', () => {
    const N = 'Hanahira Claude UI'
    reads('on', [
      `Let's use ${N} for this`, `ok ${N} on`, `turn ${N} back on`, `turn ${N} on again`, `${N} on fix the login bug`, `${N} on for this chat`, `fix the tests and turn on ${N}`, `- turn on ${N}`, `I want ${N} on`,
      `I would like to turn on ${N}`, `ช่วย turn on ${N} หน่อย`, `ต้องการเปิด ${N}`, `งานนี้ใช้ ${N}`, `ช่วยใช้ ${N} แก้บั๊กนี้`, `ใช้ ${N} แก้บั๊กนี้`, `เปิด ${N} ไม่ต้องถาม`, `${N} on แล้วช่วยแก้บั๊ก`, `stop asking and use ${N}`,
    ])
    reads('off', [`I want to turn off ${N}`, `${N} off, thanks`, `stop ${N}`, `disable ${N} for now`, `please stop ${N} and answer normally`, `keep ${N} off`, `แค่ปิด ${N} ก่อน`, `ผมอยากปิด ${N}`])
    expect(levelIn(`set ${N} level to lite`)).toBe('lite')
  })
  test('Japanese: an order switches; a question, a "do not" and a state do not', () => {
    const N = 'Hanahira Claude UI'
    reads('on', [`${N} をオンにして`, `${N} ultraで`, `${N}をonにしてください`, `${N}をオンにしてバグを直して`, `${N}モードを有効にして`, `${N} onでお願いします`, `${N}をオンにしていただけますか？`])
    reads('off', [`${N}をオフにして`, `${N}をoffにして。`, `${N}を止めて`, `今すぐ${N}をオフにしてください`, `${N} offしてください`])
    reads(null, [`${N} offにしないで`, `${N}をオフにしないでください`, `${N} onになっていますか？`, `${N} on ですか？`, `${N} offですか？`, `${N} onにする方法は？`, `${N}をオンにしてもバンドが出ない`, `${N}をオンにしているのに出ない`])
    expect(levelIn(`${N}をウルトラにして`)).toBe('ultra')
  })
  test('Japanese that tells of a switch made, or of what it does, is no order', () => {
    const N = 'Hanahira Claude UI'
    reads(null, [
      `${N}をオフにしてしまった`, `${N}をオフにして困った`, `${N}をオフにしてテストした`, `${N}を止めてしまった`, `${N}を止めてる`, `なぜ${N}をオフにして`, `${N}をオンにして使っています`, `${N}をオンにしておくと遅い`,
      `${N}をオンにしてる`, `昨日${N}をオンにして作業した`, `${N}をオンにして、テストしたら失敗した`, `${N}をオンにしてください、と書いてある`, `${N}をオンにしてたら落ちた`,
    ])
    reads('on', [`${N}オン`, `${N}をオンにしてもらえますか`, `${N}をオンにして、バグを直して`, `${N}をオンにしておいて`, `${N}をオンにしてほしい`, `${N}をオンにしてください。昨日のバグを直します。`, `${N}をオンにしてね`])
    reads('off', [`${N}オフ`, `${N}をオフにしてもらえますか`, `${N}モードを終了して`, `${N}を止めてください`, `${N}をオフにして 普通に答えて`])
  })
  test('a level gone to, a word before the order, a place or a task after it', () => {
    const N = 'Hanahira Claude UI'
    reads('on', [
      `switch to ${N} ultra`, `Can we switch to ${N} ultra?`, `Go with ${N} ultra`, `Back to ${N} full`, `switch back to ${N} lite`, `Switch to ${N}`, `Yes turn on ${N}`, `Sure turn on ${N}`, `Actually turn on ${N}`, `Thanks turn on ${N}`,
      `Next turn on ${N}`, `Hello turn on ${N}`, `For this chat turn on ${N}`, `enable ${N} here`, `enable ${N} in this session`, `Enable ${N} with ultra`, `I'd like ${N} on`, `Run ${N} on`, `${N} ultra fix the login bug`, `${N} full review the code`,
    ])
    reads('off', [`Yes turn off ${N}`, `disable ${N} here`, `disable ${N} in this chat`, `take ${N} off`, `exit ${N}`, `quit ${N}`, `I don't want ${N} anymore`, `I no longer need ${N}`, `don't use ${N} anymore`])
    reads('off', [`ไม่ใช้ ${N} แล้ว`, `ไม่เอา ${N} แล้ว`, `ไม่ต้องใช้ ${N} แล้ว`, `ไม่ใช้โหมด ${N} แล้วครับ`, `ไม่ต้องใช้ ${N} อีกแล้ว`])
    for (const [text, level] of [[`switch to ${N} ultra`, 'ultra'], [`Back to ${N} full`, 'full'], [`Enable ${N} with ultra`, 'ultra'], [`${N} ultra fix the login bug`, 'ultra'], [`Go with ${N} lite`, 'lite']] as const) expect([text, levelIn(text)]).toEqual([text, level])
  })
  test('Thai that tells of someone switching it, of when, or of how it went is no order', () => {
    const N = 'Hanahira Claude UI'
    reads(null, [
      `ฉันเปิด ${N} แล้ว`, `เมื่อวานเปิด ${N} ไว้`, `อยากรู้ว่าเปิด ${N} แล้วเปลืองไหม`, `เปิด ${N} แล้วเปลือง token`, `เขียนคู่มือเปิด ${N}`, `เปิด ${N} README ดู`, `เพื่อนบอกให้ใช้ ${N}`, `${N} lite กับ full ต่างกันยังไง`,
      `${N} ultra ดีกว่า full ไหม`, `${N} ultra เปลืองมาก`, `ผมปิด ${N} ไปแล้ว`, `เมื่อวานปิด ${N}`, `ปิด ${N} แล้วประหยัดขึ้น`, `ผู้ใช้ปิด ${N} ได้`, `อธิบาย ${N} off หน่อย`, `${N} off ใช้ไม่ได้`, `ปิด ${N} PR`,
      `ทำไมไม่ใช้ ${N} แล้ว`, `เขาไม่ใช้ ${N} แล้ว`, `ไม่ใช้ ${N} แล้วช้าไหม`, `ผมไม่ได้ใช้ ${N} แล้วมันช้า`,
    ])
    reads('on', [`ผมอยากเปิด ${N}`, `คุณเปิด ${N} ให้หน่อย`, `เปิด ${N} ไว้`, `เปิด ${N} แล้วแก้บั๊ก login`, `ผมขอเปิด ${N}`, `${N} ultra แก้บั๊กนี้`, `${N} ultra ครับ`, `เปิด ${N} ultra กับงานนี้`])
    reads('off', [`ปิด ${N} ได้เลย`, `ช่วยปิด ${N} ให้ผมที`, `ผมอยากให้ปิด ${N}`])
  })
  test('English that says what one can do, where, or what it costs is no order', () => {
    const N = 'Hanahira Claude UI'
    reads(null, [
      `You can turn on ${N} from the band`, `You can use ${N} to review code`, `And turn on ${N} costs more tokens`, `Please use the ${N} logo in the header`, `Use ${N} as the title`, `Can you use ${N} yourself?`, `We need to use ${N} in the docs`,
      `Then you can turn off ${N} by pressing OFF`, `I need to turn off ${N} sometimes`, `Translate: turn off ${N}`, `Add a button: turn off ${N}`, `take ${N} off the list`, `Run ${N} on the server`, `switch to ${N} theme`,
      `${N} full review of the plugin is missing`, `${N} ultra review is slow`, `I don't want ${N} to crash`, `why quit ${N}?`, `He said I should switch to ${N} ultra`, `back to ${N} bugs`,
    ])
    reads('on', [`You can turn on ${N} now`, `Two things: turn on ${N} and fix the bug`, `use ${N} to fix the login bug`, `Task: turn on ${N}`, `turn on ${N} from now on`])
    reads('off', [`you may turn off ${N}`, `OK: turn off ${N}`])
  })
  test('a path, a picture of it, a habit or a test of the switch is no order', () => {
    const N = 'Hanahira Claude UI'
    reads(null, [
      `เปิด ${N}/hooks/mode.ts`, `use ${N}/hooks/mode.ts`, `Also use ${N} screenshots in the README`, `I like to use ${N}`, `ทดสอบเปิด ${N}`, `ทดสอบ ${N} off`, `${N} on ขึ้นตลอด`, `${N} off เองทุกครั้ง`,
      `ยกเลิก ${N} ที่ติดตั้งไว้`, `แก้ข้อความ เปิด ${N}`, `เปิด ${N} ใน GitHub ให้ดูหน่อย`, `Docs: use ${N} for big tasks`,
    ])
    reads('on', [`enter ${N} mode`, `${N}を有効化して`, `I'd like to use ${N}`, `เปิด ${N} ในแชตนี้`])
    reads('off', [`no more ${N}`, `${N}を無効化して`])
  })
  test('off-by-one and status-page are the task, not the command\'s word', () => {
    expect(skillCommand('/hanahira-claude-ui off-by-one fix')).toEqual({ part: 'core', on: true })
    expect(skillCommand('/hanahira-claude-ui-design off-by-one in the grid')).toEqual({ part: 'design', on: true })
    expect(skillCommand('/hanahira-claude-ui status-page fix')).toEqual({ part: 'core', on: true })
    expect(skillCommand('/hanahira-claude-ui status')).toMatchObject({ status: true })
    expect(skillCommand('/hanahira-claude-ui "off"')).toEqual({ part: 'core', on: false })
  })
  test('another session\'s words, an event or a reminder with an id hold no switch, in the transcript too', () => {
    const report = 'I tried this: turn off Hanahira Claude UI.'
    const on = { role: 'user', text: '/Hanahira Claude UI ultra' }
    for (const text of [
      `Another Claude session sent a message:\n<agent-message from="a1">\n${report}\n</agent-message>`,
      `Another Claude session sent a message:\n<agent-message from="a1">\n</agent-message>\n${report}\n</agent-message>`,
      `<system-reminder id="4d5a">\n</system-reminder>\n${report}\n</system-reminder id="4d5a">`,
      `[SYSTEM NOTIFICATION - NOT USER INPUT]\n<task-notification><summary>${report}</summary></task-notification>\n${report}`,
    ]) {
      expect(modeSwitch(text)).toBe(null)
      expect(modeFrom([on, { role: 'user', text }])).toEqual({ on: true, loaded: [], level: 'ultra' })
    }
    // Nor do they end an `off` that holds.
    const load = { role: 'assistant', toolUses: [{ tool: 'Skill', input: { skill: 'hanahira-claude-ui' } }] }
    expect(modeFrom([{ role: 'user', text: '/Hanahira Claude UI off' }, { role: 'user', text: `Another Claude session sent a message:\n<agent-message from="a1">\nhi\n</agent-message>` }, load]).on).toBe(false)
  })
  test('who a prompt comes from', () => {
    for (const kind of ['composer', 'bridge', 'sdk', 'unclassified', 'auto-continuation']) expect([kind, fromPerson({ kind }, 'band')]).toEqual([kind, true])
    for (const kind of ['peer', 'task-notification', 'channel', 'scheduled-trigger', 'something-new']) expect([kind, fromPerson({ kind }, 'band')]).toEqual([kind, false])
    expect(fromPerson({ kind: 'plugin', name: 'band' }, 'band')).toBe(true)
    expect(fromPerson({ kind: 'plugin', name: 'other', asUser: true }, 'band')).toBe(false)
    expect(fromPerson(undefined, 'band')).toBe(true)
  })
  test('the compaction note brings its level back when nothing else kept it', () => {
    const note = { role: 'user', text: modeNote({ on: true, loaded: ['core'], level: 'ultra' }) }
    expect(modeFrom([note])).toEqual({ on: true, loaded: ['core'], level: 'ultra' })
    expect(modeFrom([note], { on: true, loaded: ['core'], level: 'lite' }).level).toBe('lite')
  })
  test('a very long text takes a moment', () => {
    for (const s of ['Hanahira Claude UI ปิด ', 'Hanahira Claude UI on ', 'use Hanahira Claude UI ', '"Hanahira Claude UI ', '<system-reminder>', '<command-args>', '<pasted_content>', '```', '“', '「', '«', 'and turn on Hanahira Claude UI ', 'Hanahira Claude UIをオンに ']) {
      const text = `<command-name>x</command-name>${s.repeat(40_000 / s.length)}?`
      const from = performance.now()
      modeSwitch(text)
      modeSwitch(text.slice(30))
      skillCommand(text)
      modeFrom([{ role: 'user', text }])
      expect([s, performance.now() - from < 1000]).toEqual([s, true])
    }
  })
})

describe('the mode across a compaction', () => {
  const user = (text: string) => ({ role: 'user', text, toolUses: [] })
  test('the note names the mode and its parts, and reads back', () => {
    const note = modeNote({ on: true, loaded: ['core', 'design'] })
    expect(note).toContain('hanahira-claude-ui, hanahira-claude-ui-design')
    expect(noteMode(note)).toEqual({ on: true, loaded: ['core', 'design'] })
    expect(noteMode(modeNote({ on: true, loaded: [] }))).toEqual({ on: true, loaded: ['core'] })
    // The summary may leave the level out, so the note says it.
    expect(modeNote({ on: true, loaded: ['core'], level: 'ultra' })).toContain('stays ON at the ultra level')
    expect(note).toContain('stays ON at the full level')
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

test('switching one part of the plugin leaves the mode as it was', () => {
  for (const t of ['turn off the Hanahira Claude UI band', 'switch off Hanahira Claude UI background', 'turn off Hanahira Claude UI theme motion', 'turn on Hanahira Claude UI notifications', 'turn on Hanahira Claude UI dark mode', 'ปิด Hanahira Claude UI ธีม', 'ปิด Hanahira Claude UI แจ้งเตือน']) expect([t, modeSwitch(t)]).toEqual([t, null])
  for (const t of ['turn off Hanahira Claude UI', 'turn off Hanahira Claude UI mode', 'ปิด Hanahira Claude UI']) expect([t, modeSwitch(t)]).toEqual([t, 'off'])
})

test('everyday Japanese ways to ask are heard', () => {
  for (const [t, on] of [['Hanahira Claude UI をつけて', true], ['Hanahira Claude UI を起動して', true], ['Hanahira Claude UI を使って', true], ['Hanahira Claude UI を解除して', false], ['Hanahira Claude UI、オフにして', false]] as const) expect([t, modeSwitch(t)]).toEqual([t, on ? 'on' : 'off'])
  for (const t of ['Hanahira Claude UI を使ってみたら遅かった', 'Hanahira Claude UI を使っている']) expect([t, modeSwitch(t)]).toEqual([t, null])
})
