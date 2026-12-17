import { describe, expect, test } from 'claude-code/testing'

import { HUE, INK, LIGHT } from './chat'
import { CELL, CTRL, MARK, capSvg, cellSvg, headSvg, markSvg, saveSvg, segmentSvg, skillChipSvg, statusBarSvgs } from './hud'

// Every colour is one the light theme swaps, but the mark's cream (the same on its clay tile in both themes).
const followsLight = (svg: string) => {
  const swapped = new Set([...Object.keys(LIGHT), '#fffdf8'])
  for (const m of svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/gi)) expect([m[1], swapped.has(m[1]!)]).toEqual([m[1], true])
}

describe('cellSvg', () => {
  test('a caption, the figure and its line; a meter only for a gauge with a known percentage', () => {
    const t = cellSvg('Cost', '$1 <2>', { sub: 'a & b' })
    expect(t.svg).toContain('>Cost</text>')
    expect(t.svg).toContain('$1 &lt;2&gt;')
    expect(t.svg).toContain('a &amp; b')
    expect(t.svg).not.toContain(`fill="${INK.track}"`)
    expect(cellSvg('Context', '—', { percent: null, bars: true }).svg).not.toContain(`fill="${INK.track}"`)
    expect(cellSvg('Context', '42%', { percent: 42 }).svg).not.toContain(`fill="${INK.track}"`)
    expect(cellSvg('Context', '42%', { percent: 42, bars: true }).svg).toContain(`fill="${INK.track}"`)
  })

  test('a cell is very wide, left aligned and cropped at the right; a gauge cell is taller', () => {
    const t = cellSvg('Cost', '$1')
    expect(t.width).toBe(CELL.wide)
    expect(t.svg).toContain('preserveAspectRatio="xMinYMid slice"')
    expect(t.height).toBe(CELL.flat)
    expect(cellSvg('Cost', '$1', { bars: true }).height).toBe(CELL.bars)
  })

  test('the first cell opens the card with rounded corners; the others start at a hairline', () => {
    expect(cellSvg('Cost', '$1', { first: true }).svg).toContain(`A${CELL.radius} ${CELL.radius} 0 0 0 0 ${CELL.radius}`)
    const mid = cellSvg('Cost', '$1').svg
    expect(mid).toContain(`<path d="M.5 ${CELL.inset}V${CELL.flat - CELL.inset}" stroke="${INK.line}"/>`)
    expect(mid).not.toContain(`A${CELL.radius}`)
  })

  test("a model's own week is a second, thinner meter under the week's", () => {
    const one = cellSvg('7d limit', '34%', { percent: 34, bars: true })
    const two = cellSvg('7d limit', '34%', { percent: 34, bars: true, more: [{ percent: 12, color: HUE.sky }] })
    expect(two.svg).toContain(`fill="${HUE.sky}"`)
    expect(two.svg.match(/<rect /g)!.length).toBe(one.svg.match(/<rect /g)!.length + 2)
    expect(two.svg).toContain('rx="1"')
    expect(two.height).toBe(one.height)
  })

  test('a meter is a rounded bar and never narrower than its own height', () => {
    const svg = cellSvg('Context', '1%', { percent: 1, color: HUE.clay, bars: true }).svg
    expect(svg).toContain(`rx="1.5" fill="${HUE.clay}"`)
    expect(svg).toContain(`height="3" rx="1.5" fill="${INK.track}"`)
  })

  test('an icon sits before the caption; without one the caption starts at the edge', () => {
    expect(cellSvg('Cost', '$1', { icon: 'coin' }).svg).toContain('<g transform=')
    expect(cellSvg('Cost', '$1').svg).not.toContain('<g transform=')
  })

  test('every colour it draws follows the light theme, the cap too', () => {
    followsLight(cellSvg('7d limit', '34%', { icon: 'calendar', sub: 'x', percent: 34, bars: true, first: true, more: [{ percent: 12, color: HUE.sky }] }).svg)
    followsLight(cellSvg('Cost', '$1').svg)
    followsLight(capSvg(true).svg)
  })
})

describe('capSvg', () => {
  test('the right end is as tall as its cells', () => {
    expect(capSvg(true).height).toBe(CELL.bars)
    expect(capSvg(false).height).toBe(CELL.flat)
  })
})

describe('segmentSvg and saveSvg', () => {
  test('a segment is a picture of the control height; only the level in use is lit; the ends are the first and last', () => {
    const on = segmentSvg('Full', { lit: true, pos: 'mid' })
    expect(on.height).toBe(CTRL.height)
    expect(on.svg).toContain(`fill="${HUE.clay}"`)
    expect(segmentSvg('Full', { pos: 'mid' }).svg).not.toContain(`fill="${HUE.clay}"`)
    expect(segmentSvg('Off', { lit: true, litColor: INK.detail, pos: 'first' }).svg).toContain(`fill="${INK.detail}"`)
    expect(segmentSvg('Full', { pos: 'first' }).svg).toContain('<rect x="0.5"')
    expect(segmentSvg('Full', { pos: 'mid' }).svg).toContain('<rect x="-20"')
    followsLight(on.svg)
  })

  test('Save is a pressable outline, and a quiet "Saved" once the level is the default', () => {
    expect(saveSvg(false).svg).toContain('>Save as default<')
    expect(saveSvg(true).svg).toContain('>✓ Saved<')
    expect(saveSvg(true).svg).not.toContain('<rect')
    followsLight(saveSvg(false).svg)
    followsLight(saveSvg(true).svg)
  })
})

describe('statusBarSvgs', () => {
  const all = (cells: { svg: string }[]) => cells.map(c => c.svg).join('')
  test('four cells: the state, the version, the skills and the copy, escaped; each as tall as a control', () => {
    const cells = statusBarSvgs('Working', HUE.clay, '1.0.0', 'V9', 'SSH')
    expect(cells.length).toBe(4)
    for (const t of ['WORKING', 'VERSION', ':', '1.0.0', 'SKILL', 'V9', 'SSH']) expect(all(cells)).toContain(`>${t}<`)
    for (const c of cells) expect(c.height).toBe(CTRL.height)
    expect(statusBarSvgs('a<b', HUE.clay, 'v', 'V9', 'SSH')[0]!.svg).toContain('A&lt;B')
    expect(cells.map(c => c.alt)).toEqual(['Working', 'version 1.0.0', 'skill V9', 'SSH'])
    followsLight(all(cells))
  })

  test('the dot breathes only with motion, in the first cell alone', () => {
    const still = statusBarSvgs('Working', HUE.clay, 'v', 'V9', 'SSH')
    expect(all(still)).not.toContain('@keyframes')
    expect(still.some(c => c.loop)).toBe(false)
    const moving = statusBarSvgs('Working', HUE.clay, 'v', 'V9', 'SSH', true)
    expect(moving[0]!.svg).toContain('@keyframes dot')
    expect(moving.map(c => c.loop)).toEqual([true, false, false, false])
    expect(moving[1]!.svg).not.toContain('@keyframes')
  })

  test('the level in use is named in clay while the mode is on, and nothing when it is off', () => {
    const on = statusBarSvgs('Success', HUE.moss, '1.0.0', 'V9', 'SSH', false, 'ultra')
    expect(on[2]!.svg).toContain(`font-weight="700" fill="${HUE.clay}">ULTRA<`)
    expect(on[2]!.svg).toContain('>[<')
    expect(on[2]!.svg).toContain('>]<')
    expect(on[2]!.alt).toBe('skill V9, ULTRA')
    const off = statusBarSvgs('Success', HUE.moss, '1.0.0', 'V9', 'SSH')
    expect(all(off)).not.toContain('ULTRA')
    expect(all(off)).not.toContain('>[<')
    expect(on[2]!.width).toBeGreaterThan(off[2]!.width)
  })

  test('the cells make one capsule: the ends are on the first and last, a hairline starts every other', () => {
    const cells = statusBarSvgs('Working', HUE.clay, '1.0.0', 'V9', 'SSH')
    expect(cells[0]!.svg).toContain('<rect x="0.5"')
    expect(cells[1]!.svg).toContain('<rect x="-20"')
    expect(cells[0]!.svg).not.toContain('M.5 7V')
    expect(cells[2]!.svg).toContain('M.5 7V')
  })
})

describe('headSvg', () => {
  test('the project in the serif, the branch under it; escaped; wider for longer names', () => {
    const a = headSvg('a<b', 'main')
    expect(a.svg).toContain('a&lt;b')
    expect(a.svg).toContain('>main<')
    expect(headSvg('a much longer project name', null).width).toBeGreaterThan(headSvg('a', null).width)
    expect(headSvg('p', null).svg).not.toContain('>main<')
    followsLight(a.svg)
  })
})

describe('markSvg', () => {
  test('the pixel bot: a clay body, two arms, four legs and two eyes; nothing moves at rest', () => {
    const rest = markSvg()
    expect(rest.svg.match(new RegExp(`<rect[^>]*fill="${HUE.clay}"`, "g"))!.length).toBe(1 + 2 + 4)
    expect(rest.svg.match(new RegExp(`<rect[^>]*fill="${HUE.night}"`, "g"))!.length).toBe(2)
    expect(rest.svg).not.toContain('@keyframes')
    expect(rest.height).toBe(MARK.size)
    followsLight(rest.svg)
  })

  test('while Claude works the bot is the wizard: hat on, wand raised, orb pulsing, sparks flying', () => {
    const spin = markSvg('cast')
    expect(spin.svg).toContain('@keyframes blink')
    expect(spin.svg).toContain(`fill="${HUE.plum}"`)
    expect(spin.svg).toContain('<g class="thrust">')
    expect(spin.svg).toContain('class="orb"')
    expect(spin.svg.match(/class="spark s\d"[^>]*opacity="0"/g)!.length).toBe(3)
    // The same picture size as the bot at rest: nothing in the header moves when it changes.
    expect(spin.width).toBe(markSvg().width)
    expect(spin.height).toBe(markSvg().height)
    expect(spin.svg).not.toContain('@keyframes flinch')
    expect(spin.svg).toContain('prefers-reduced-motion: reduce')
    expect(spin.width).toBe(markSvg().width)
    followsLight(spin.svg)
  })
})

describe('skillChipSvg', () => {
  test('a clay dot and the name, escaped; longer names make wider chips; the colours follow the light theme', () => {
    const a = skillChipSvg('data')
    expect(a.svg).toContain('>data<')
    expect(a.svg).toContain(`fill="${HUE.clay}"`)
    expect(skillChipSvg('debug-test').width).toBeGreaterThan(a.width)
    expect(skillChipSvg('a<b').svg).toContain('a&lt;b')
    followsLight(a.svg)
  })
})
