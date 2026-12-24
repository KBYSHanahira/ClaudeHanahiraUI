import { describe, expect, test } from 'claude-code/testing'

import { HUE, INK, LIGHT } from './chat'
import { CELL, CTRL, FOOT, STRING_W, cellNeed, cellSvg, esc, fillSvg, headSvg, metaSvg, saveSvg, skillChipSvg, stateSvg, switchSvgs } from './hud'

// Every colour is one the light theme swaps, but the mark's cream (the same on its clay tile in both themes).
const followsLight = (svg: string) => {
  const swapped = new Set([...Object.keys(LIGHT), '#fffdf8'])
  for (const m of svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/gi)) expect([m[1], swapped.has(m[1]!)]).toEqual([m[1], true])
}

const fable = { percent: 12, color: HUE.sky, name: 'fable' }
const ys = (svg: string) => [...svg.matchAll(/<text x="[^"]*" y="([\d.]+)"/g)].map(m => Number(m[1]))
/** The beads drawn, and of those in `fill` how many are full and how many part full. */
const strung = (svg: string) => (svg.match(/<circle [^>]*fill="none"/g) ?? []).length
const filled = (svg: string, fill: string) => ['full', 'part'].map(c => (svg.match(new RegExp(`class="${c}"[^>]*fill="${fill}"`, 'g')) ?? []).length)

describe('cellSvg', () => {
  test('a caption, the figure and its line, escaped; a meter only for a gauge', () => {
    const t = cellSvg('Cost', '$1 <2>', { sub: 'a & b' })
    expect(t.svg).toContain('>Cost</text>')
    expect(t.svg).toContain('$1 &lt;2&gt;')
    expect(t.svg).toContain('a &amp; b')
    expect([t, cellSvg('Context', '42%', { percent: 42 }), cellSvg('Context', '42%', { percent: 42, bars: true })].map(c => strung(c.svg))).toEqual([0, 0, CELL.beads])
  })

  test('every column sets its words on the same three baselines and is as tall', () => {
    const plain = cellSvg('Cost', '$1', { sub: 'x' })
    for (const c of [cellSvg('5h limit', '4%', { sub: 'x', percent: 4, bars: true }), cellSvg('Context', '18%', { sub: 'x', percent: 18, bars: true })]) {
      expect(ys(c.svg)).toEqual(ys(plain.svg))
      expect(c.height).toBe(plain.height)
    }
    expect(fillSvg().height).toBe(plain.height)
  })

  test('a column is as wide as it asks for, and the hairline runs on over what is left', () => {
    const c = cellSvg('Model', 'Opus 5.6')
    expect(c.width).toBe(cellNeed('Model', 'Opus 5.6'))
    expect(c.svg).toContain(`<rect width="${c.width}" height="1" fill="${INK.line}"/>`)
    expect(fillSvg().svg).toContain('preserveAspectRatio="xMinYMid slice"')
    expect(fillSvg().svg).toContain(`<rect width="${CELL.wide}" height="1" fill="${INK.line}"/>`)
  })

  test('the beads fill by the share used, never past the last, a sliver of use still showing', () => {
    const at = (percent: number | null) => cellSvg('5h limit', '1%', { percent, color: HUE.clay, bars: true }).svg
    expect([50, 45, 140, 0.1, 0, null].map(p => filled(at(p), HUE.clay))).toEqual([[5, 0], [4, 1], [10, 0], [0, 1], [0, 0], [0, 0]])
    // Empty or not known yet: the string keeps its beads.
    expect([0, 45, null].map(p => strung(at(p)))).toEqual([CELL.beads, CELL.beads, CELL.beads])
  })

  test('the figure is ink until its meter is careful or in danger', () => {
    const figure = (color?: string, value = '18%') => cellSvg('Context', value, { percent: 18, bars: true, color }).svg.match(/font-weight="600" fill="([^"]+)">(?:18%|—)</)?.[1]
    expect(figure(HUE.clay)).toBe(INK.value)
    expect(figure(HUE.sand)).toBe(HUE.sand)
    expect(figure(HUE.brick)).toBe(HUE.brick)
    expect(figure(HUE.clay, '—')).toBe(INK.detail)
  })

  test("a model's own week is a second row of beads under the week's, named in the line after a dot of its colour", () => {
    const one = cellSvg('7d limit', '34%', { percent: 34, bars: true, sub: '4d 11h' })
    const two = cellSvg('7d limit', '34%', { percent: 34, bars: true, sub: '4d 11h', more: [fable] })
    expect([strung(one.svg), strung(two.svg)]).toEqual([CELL.beads, CELL.beads * 2])
    expect(filled(two.svg, HUE.sky)).toEqual([1, 1])
    expect(two.svg).toMatch(new RegExp(`<circle [^>]*fill="${HUE.sky}"`))
    expect(two.svg).toContain('>Fable 12%</text>')
    expect(two.height).toBe(one.height)
    // Two models: both named, the meter and the dot the most used one's.
    const both = cellSvg('7d limit', '34%', { percent: 34, bars: true, sub: '4d 11h', more: [fable, { percent: 88, color: HUE.brick, name: 'opus' }] })
    expect(both.svg).toContain('>Opus 88% · Fable 12%</text>')
    expect(filled(both.svg, HUE.brick)).toEqual([8, 1])
    expect(both.width).toBeGreaterThan(two.width)
    // The week's own share unknown: the model's is still told.
    expect(cellSvg('7d limit', '—', { percent: null, bars: true, more: [fable] }).svg).toContain('>Fable 12%</text>')
    expect(cellSvg('7d limit', '34%', { percent: 34, bars: true, more: [{ ...fable, percent: null }] }).svg).toContain('>Fable —</text>')
  })

  test('every colour it draws follows the light theme, the hairline too', () => {
    followsLight(cellSvg('7d limit', '34%', { sub: 'x', percent: 34, bars: true, more: [fable] }).svg)
    followsLight(cellSvg('Cost', '—').svg)
    followsLight(fillSvg().svg)
  })
})

describe('cellNeed', () => {
  test('a longer figure or line asks for more room; a gauge keeps room for its beads', () => {
    expect(cellNeed('Model', 'Opus 5.5')).toBeGreaterThan(cellNeed('Model', '5'))
    expect(cellNeed('Tokens', '1M', { sub: '117k out · 36.1M cached' })).toBeGreaterThan(cellNeed('Tokens', '1M', { sub: 'x' }))
    expect(cellNeed('5h', '1%', { bars: true })).toBe(Math.ceil(STRING_W) + CELL.gutter)
    expect(cellNeed('7d', '1%', { bars: true, percent: 1, sub: 'resets 4d 11h', more: [fable] })).toBeGreaterThan(cellNeed('7d', '1%', { bars: true, percent: 1, sub: 'resets 4d 11h' }))
  })
})

describe('switchSvgs and saveSvg', () => {
  const LEVELS = ['Off', 'Lite', 'Full', 'Ultra']
  test('one row cut in pieces that lie edge to edge: every seat as wide, the strips as wide as all of them', () => {
    const s = switchSvgs(LEVELS, 2)
    expect(s.seats.map(k => [k.width, k.height])).toEqual(LEVELS.map(() => [CTRL.seat, CTRL.key]))
    expect([s.top.width, s.bottom.width]).toEqual([CTRL.seat * 4, CTRL.seat * 4])
    for (const p of [s.top, ...s.seats, s.bottom]) followsLight(p.svg)
    const box = (svg: string) => svg.match(/viewBox="([^"]+)"/)![1]!.split(' ').map(Number)
    expect(s.seats.map(k => box(k.svg)[0])).toEqual([0, 1, 2, 3].map(i => i * CTRL.seat))
    // The strip above ends where the seats start, and the seats end where the strip below starts.
    expect(box(s.top.svg)[3]).toBe(box(s.seats[0]!.svg)[1])
    expect(box(s.seats[0]!.svg)[1]! + CTRL.key).toBe(box(s.bottom.svg)[1])
  })

  test('a line between two levels, none at the ends, whole in every piece it runs through', () => {
    const s = switchSvgs(LEVELS, 2)
    for (const p of [s.top, ...s.seats, s.bottom])
      expect([...p.svg.matchAll(/<path d="M([\d.]+) 1V/g)].map(m => Number(m[1]))).toEqual([1, 2, 3].map(i => i * CTRL.seat + 0.5))
  })

  test('only the level in use is bold, coloured and has a bead', () => {
    const s = switchSvgs(LEVELS, 2)
    expect(s.seats.map(k => k.svg.includes('font-weight="700"'))).toEqual([false, false, true, false])
    expect(s.seats.map(k => k.svg.includes(`r="3" fill="${HUE.clay}"`))).toEqual([false, false, true, false])
    LEVELS.forEach((l, i) => expect(s.seats[i]!.svg).toContain(`>${l}<`))
    expect(switchSvgs(LEVELS, 0, { litColor: INK.detail }).seats[0]!.svg).toContain(`r="3" fill="${INK.detail}"`)
  })

  test('Save is clay print to press, and a quiet "Saved" once the level is the default; its marks are strokes', () => {
    expect(saveSvg(false).svg).toContain(`fill="${HUE.clay}">Save<`)
    expect(saveSvg(true).svg).toContain(`fill="${INK.detail}">Saved<`)
    for (const s of [true, false]) {
      expect(saveSvg(s).svg).toContain('<path ')
      followsLight(saveSvg(s).svg)
    }
  })
})

describe('stateSvg and metaSvg', () => {
  test('the state is a diamond and its word in one colour, escaped; it moves only while Claude works', () => {
    const still = stateSvg('Working', HUE.clay)
    expect(still.svg).toContain(`fill="${HUE.clay}">Working<`)
    // As tall as the switch beside it, so their frames line up.
    expect([still.height, saveSvg(true).height]).toEqual([CTRL.key + CTRL.inset * 2, CTRL.key + CTRL.inset * 2])
    expect(still.svg).not.toContain('@keyframes')
    expect(stateSvg('Working', HUE.clay, true).svg).toContain('@keyframes dot')
    expect(stateSvg('a<b', HUE.clay).svg).toContain('a&lt;b')
    followsLight(still.svg)
  })

  test("the foot names the plugin's version, the skills' and which copy runs", () => {
    const m = metaSvg('1.0.0', 'V9', 'SSH')
    expect(m.alt).toBe('v1.0.0 · Skills V9 · SSH')
    for (const t of ['1.0.0', 'V9', 'SSH']) expect(m.svg).toContain(`>${t}<`)
    expect(m.height).toBe(FOOT.height)
    followsLight(m.svg)
  })
})

describe('headSvg', () => {
  test('the project, the branch after it; escaped; wider for longer names', () => {
    const a = headSvg('a<b', 'main')
    expect(a.svg).toContain('a&lt;b')
    expect(a.svg).toContain('>main<')
    expect(headSvg('a much longer project name', null).width).toBeGreaterThan(headSvg('a', null).width)
    expect(headSvg('p', null).svg).not.toContain('>main<')
    followsLight(a.svg)
  })
})

describe('skillChipSvg', () => {
  test("a diamond in its octopus's colour and the name, escaped; longer names make wider chips; the colours follow the light theme", () => {
    const a = skillChipSvg('data')
    expect(a.svg).toContain('>data<')
    expect(a.svg).toContain(`fill="${HUE.sky}"`)
    expect(skillChipSvg('core').svg).toContain(`fill="${HUE.clay}"`)
    expect(skillChipSvg('debug-test').width).toBeGreaterThan(a.width)
    expect(skillChipSvg('a<b').svg).toContain('a&lt;b')
    expect(skillChipSvg('ux-ui').svg).toContain('UX/UI')
    expect(skillChipSvg('cyber-security').svg).toContain('Cyber Security')
    followsLight(a.svg)
  })
})

describe('esc', () => {
  test('drops what a picture\'s XML cannot hold, and keeps every letter and emoji', () => {
    expect(esc('a\u0000\u0001\u0008\u000b\u001bb\ufffe\uffff')).toBe('ab')
    expect(esc('x\ud83dy\ude80z')).toBe('xyz')
    expect(esc('ปลั๊กอิน 🚀 <a> & "b"\tc')).toBe('ปลั๊กอิน 🚀 &lt;a&gt; &amp; "b"\tc')
  })
})
