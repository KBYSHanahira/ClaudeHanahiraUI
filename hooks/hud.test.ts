import { describe, expect, test } from 'claude-code/testing'

import { HUE, INK, LIGHT } from './chat'
import { CELL, CTRL, MARK, capSvg, cellNeed, cellSvg, headSvg, markSvg, saveSvg, segmentSvg, skillChipSvg, statusBarSvgs, switchEndSvg } from './hud'

// Every colour is one the light theme swaps, but the mark's cream (the same on its clay tile in both themes).
const followsLight = (svg: string) => {
  const swapped = new Set([...Object.keys(LIGHT), '#fffdf8'])
  for (const m of svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/gi)) expect([m[1], swapped.has(m[1]!)]).toEqual([m[1], true])
}

describe('cellSvg', () => {
  test('a spaced capital caption, the figure and its line; a meter only for a gauge with a known percentage', () => {
    const t = cellSvg('Cost', '$1 <2>', { sub: 'a & b' })
    expect(t.svg).toContain('>COST</text>')
    expect(t.svg).toContain('$1 &lt;2&gt;')
    expect(t.svg).toContain('a &amp; b')
    expect(t.svg).not.toContain(`fill="${INK.track}"`)
    expect(cellSvg('Context', '—', { percent: null, bars: true }).svg).not.toContain(`fill="${INK.track}"`)
    expect(cellSvg('Context', '42%', { percent: 42 }).svg).not.toContain(`fill="${INK.track}"`)
    expect(cellSvg('Context', '42%', { percent: 42, bars: true }).svg).toContain(`fill="${INK.track}"`)
  })

  test('a cell is very wide, left aligned and cropped at the right; every cell of the strip is as tall', () => {
    const t = cellSvg('Cost', '$1')
    expect(t.width).toBe(CELL.wide)
    expect(t.svg).toContain('preserveAspectRatio="xMinYMid slice"')
    expect(t.height).toBe(CELL.bars)
    expect(cellSvg('Cost', '$1', { bars: true }).height).toBe(CELL.bars)
  })

  test('the first cell opens the card with rounded corners and the clay mark; the others start at a hairline', () => {
    const first = cellSvg('Cost', '$1', { first: true }).svg
    expect(first).toContain(`A${CELL.radius} ${CELL.radius} 0 0 0 0 ${CELL.radius}`)
    expect(first).toContain(`width="3" height="${CELL.bars - CELL.inset * 2}" rx="1.5" fill="${HUE.clay}"`)
    const mid = cellSvg('Cost', '$1').svg
    expect(mid).toContain(`<path d="M.5 ${CELL.inset}V${CELL.bars - CELL.inset}" stroke="${INK.line}"/>`)
    expect(mid).not.toContain(`A${CELL.radius}`)
  })

  test('a meter is a row of segments, the share filled to the nearest one and a sliver of use showing one', () => {
    const lit = (svg: string, fill: string) => (svg.match(new RegExp(`rx="1" fill="${fill}"`, 'g')) ?? []).length
    expect(lit(cellSvg('Context', '50%', { percent: 50, color: HUE.clay, bars: true }).svg, HUE.clay)).toBe(CELL.ticks / 2)
    expect(lit(cellSvg('Context', '1%', { percent: 1, color: HUE.clay, bars: true }).svg, HUE.clay)).toBe(1)
    expect(lit(cellSvg('Context', '0%', { percent: 0, color: HUE.clay, bars: true }).svg, HUE.clay)).toBe(0)
    expect(lit(cellSvg('Context', '0%', { percent: 0, color: HUE.clay, bars: true }).svg, INK.track)).toBe(CELL.ticks)
  })

  test("a model's own week is a second meter under the week's, each row named", () => {
    const one = cellSvg('7d limit', '34%', { percent: 34, bars: true })
    const two = cellSvg('7d limit', '34%', { percent: 34, bars: true, more: [{ percent: 12, color: HUE.sky, name: 'fable' }] })
    expect(two.svg).toContain(`fill="${HUE.sky}"`)
    expect(two.svg.match(/<rect /g)!.length).toBe(one.svg.match(/<rect /g)!.length + CELL.ticks)
    expect(two.svg).toContain('>ALL</text>')
    expect(two.svg).toContain('>FABLE</text>')
    expect(one.svg).not.toContain('>ALL</text>')
    expect(two.height).toBe(one.height)
  })

  test('every colour it draws follows the light theme, the cap too', () => {
    followsLight(cellSvg('7d limit', '34%', { sub: 'x', percent: 34, bars: true, first: true, more: [{ percent: 12, color: HUE.sky, name: 'fable' }] }).svg)
    followsLight(cellSvg('Cost', '$1').svg)
    followsLight(capSvg(true).svg)
  })
})

describe('cellSvg for a band that sizes itself', () => {
  test('the frame fills any width (wide, cropped); the content keeps its need and shrinks whole (meet), never cut', () => {
    const c = cellSvg('Model', 'Opus 5.5', { sub: 'x', first: true, bars: true, gap: 6 })
    expect(c.frame.width).toBe(CELL.wide)
    expect(c.frame.svg).toContain('preserveAspectRatio="xMinYMid slice"')
    expect(c.frame.svg).toContain(`fill="${HUE.card}"`)
    expect(c.frame.svg).not.toContain('Opus')
    expect(c.content.width).toBe(cellNeed('Model', 'Opus 5.5', { sub: 'x', first: true }))
    expect(c.content.svg).toContain('preserveAspectRatio="xMinYMid meet"')
    expect(c.content.svg).toContain('Opus 5.5')
    expect(c.content.svg).not.toContain(`fill="${HUE.card}"`)
    expect(c.content.height).toBe(c.frame.height)
    followsLight(c.frame.svg)
    followsLight(c.content.svg)
  })

  test("the week's two meters sit under the figure, clear of it", () => {
    const two = cellSvg('7d limit', '53%', { percent: 53, bars: true, more: [{ percent: 0, color: HUE.sky, name: 'fable' }] }).content.svg
    const ys = [...two.matchAll(/<rect x="[\d.]+" y="([\d.]+)"/g)].map(m => Number(m[1]))
    expect(Math.min(...ys)).toBeGreaterThan(38 + 3)
  })
})

describe('cellNeed', () => {
  test('a longer figure or line asks for more room; a meter keeps its own width', () => {
    expect(cellNeed('Model', 'Opus 5.5')).toBeGreaterThan(cellNeed('Model', '5'))
    expect(cellNeed('Tokens', '1M', { sub: '117k out · 36.1M cached' })).toBeGreaterThan(cellNeed('Tokens', '1M', { sub: 'x' }))
    expect(cellNeed('5h', '1%', { bars: true })).toBeGreaterThanOrEqual(CELL.meterW + CELL.pad * 2)
  })
})

describe('capSvg', () => {
  test('the right end is as tall as its cells', () => {
    expect(capSvg(true).height).toBe(CELL.bars)
    expect(capSvg(false).height).toBe(CELL.flat)
  })
})

describe('segmentSvg and saveSvg', () => {
  test('a segment is the key itself in mono capitals; only the level in use sits on a block', () => {
    const on = segmentSvg('Full', { lit: true, pos: 'mid' })
    // The picture is the key: the lit block fills it, so the app's hover box falls on the same shape.
    expect(on.height).toBe(CTRL.key)
    expect(on.svg).toContain(`<rect width="${on.width}" height="${CTRL.key}" fill="${HUE.clay}"/>`)
    // Every key carries the clay frame's top and bottom edge, over the lit fill too.
    expect(segmentSvg('Off', { lit: true, litColor: INK.detail, pos: 'first' }).svg).toMatch(new RegExp(`fill="${INK.detail}"/><rect width="\\d+" height="${CTRL.edge}" fill="${HUE.clay}"`))
    expect(on.svg).toContain('>FULL<')
    expect(on.svg).toContain(`fill="${HUE.clay}"`)
    expect(segmentSvg('Full', { pos: 'mid' }).svg.match(/<rect /g)!.length).toBe(2)
    expect(segmentSvg('Off', { lit: true, litColor: INK.detail, pos: 'first' }).svg).toContain(`fill="${INK.detail}"`)
    followsLight(on.svg)
  })

  test('the frame ends are rounded clay outlines, filled only beside a lit key', () => {
    const open = switchEndSvg('left')
    expect(open.width).toBe(CTRL.keyR)
    expect(open.height).toBe(CTRL.key)
    expect(open.svg).toContain(`fill="none" stroke="${HUE.clay}"`)
    expect(open.svg).not.toContain('Z"')
    expect(switchEndSvg('right', true).svg).toContain(`Z" fill="${HUE.clay}"`)
    expect(switchEndSvg('left', true, INK.detail).svg).toContain(`Z" fill="${INK.detail}"`)
    followsLight(switchEndSvg('left', true).svg)
  })

  test('Save is clay print to press, and a quiet "saved" once the level is the default', () => {
    expect(saveSvg(false).svg).toContain(`fill="${HUE.clay}">⤓ SAVE<`)
    expect(saveSvg(true).svg).toContain(`fill="${INK.detail}">✓ SAVED<`)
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
    for (const t of ['WORKING', 'v', '1.0.0', 'skills ', 'V9', 'ssh']) expect(all(cells)).toContain(`>${t}<`)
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
    expect(on[2]!.svg).toContain('> [<')
    expect(on[2]!.svg).toContain('>]<')
    expect(on[2]!.alt).toBe('skill V9, ULTRA')
    const off = statusBarSvgs('Success', HUE.moss, '1.0.0', 'V9', 'SSH')
    expect(all(off)).not.toContain('ULTRA')
    expect(all(off)).not.toContain('> [<')
    expect(on[2]!.width).toBeGreaterThan(off[2]!.width)
  })

  test('the state reads as print: no track, a middle dot before every part after the first', () => {
    const cells = statusBarSvgs('Working', HUE.clay, '1.0.0', 'V9', 'SSH')
    expect(all(cells)).not.toContain('<rect')
    expect(cells[0]!.svg).not.toContain('r="1.2"')
    for (const c of cells.slice(1)) expect(c.svg).toContain(`r="1.2" fill="${INK.detail}"`)
    // The state's word wears its colour.
    expect(cells[0]!.svg).toContain(`fill="${HUE.clay}">WORKING<`)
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

  test('while Claude works the bot conducts: no hat, a baton beating time, the other hand keeping it', () => {
    const spin = markSvg('cast')
    expect(spin.svg).toContain('@keyframes blink')
    expect(spin.svg).not.toContain(`fill="${HUE.plum}"`)
    expect(spin.svg).not.toContain('orb')
    expect(spin.svg).toContain('<g class="baton">')
    expect(spin.svg).toContain('<g class="keep">')
    expect(spin.svg).toContain('@keyframes baton')
    expect(spin.svg.match(/class="blink"/g)!.length).toBe(2)
    expect(spin.width).toBe(markSvg().width)
    expect(spin.height).toBe(markSvg().height)
    expect(spin.svg).toContain('prefers-reduced-motion: reduce')
    followsLight(spin.svg)
  })
})

describe('skillChipSvg', () => {
  test("a square in its bot's hat colour and the name, escaped; longer names make wider chips; the colours follow the light theme", () => {
    const a = skillChipSvg('data')
    expect(a.svg).toContain('>data<')
    expect(a.svg).toContain(`fill="${HUE.sky}"`)
    expect(skillChipSvg('core').svg).toContain(`fill="${HUE.clay}"`)
    expect(skillChipSvg('debug-test').width).toBeGreaterThan(a.width)
    expect(skillChipSvg('a<b').svg).toContain('a&lt;b')
    followsLight(a.svg)
  })
})
