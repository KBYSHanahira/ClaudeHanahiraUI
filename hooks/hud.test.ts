import { describe, expect, test } from 'claude-code/testing'

import { HUE, INK, LIGHT } from './chat'
import { detailColSvg, skillPillSvg, statusPillSvg } from './hud'

describe('detailColSvg', () => {
  test('a caption, the figure and its line; a meter only for a known percentage', () => {
    const col = detailColSvg('Cost', '$1 <2>', { sub: 'a & b' })
    expect(col.svg).toContain('>cost</text>')
    expect(col.svg).toContain('$1 &lt;2&gt;')
    expect(col.svg).toContain('a &amp; b')
    expect(col.svg).not.toContain(`fill="${INK.track}"`)
    expect(detailColSvg('Context', '—', { percent: null }).svg).not.toContain(`fill="${INK.track}"`)
    expect(detailColSvg('Context', '42%', { percent: 42 }).svg).toContain(`fill="${INK.track}"`)
    expect(detailColSvg('a much longer caption here', '1').width).toBeGreaterThan(detailColSvg('a', '1').width)
  })

  test("a model's own week is a second, thinner meter under the week's", () => {
    const one = detailColSvg('7d limit', '34%', { percent: 34 })
    const two = detailColSvg('7d limit', '34%', { percent: 34, more: [{ percent: 12, color: HUE.fur }] })
    expect(two.svg).toContain(`fill="${HUE.fur}"`)
    expect(two.svg.match(/<rect /g)!.length).toBe(one.svg.match(/<rect /g)!.length + 2)
    expect(two.svg).toContain('rx="1"')
    expect(two.height).toBe(one.height)
  })

  test('the skills pill names the level in mint while the mode is on, and nothing when it is off', () => {
    const on = statusPillSvg('success', HUE.mint, '1.0.0', 'V9', 'SSH', false, 'ultra')
    expect(on.svg).toContain(`font-weight="700" fill="${HUE.mint}">ULTRA<`)
    const off = statusPillSvg('success', HUE.mint, '1.0.0', 'V9', 'SSH')
    expect(off.svg).not.toContain('ULTRA')
    expect(on.width).toBeGreaterThan(off.width)
  })

  test('a divider is a hairline on its left edge, only when asked', () => {
    expect(detailColSvg('Cost', '$1').svg).not.toContain(`stroke="${INK.line}"`)
    expect(detailColSvg('Cost', '$1', { divider: true }).svg).toContain(`<path d="M0.5 4V58" stroke="${INK.line}"/>`)
  })

  test('a meter is a rounded pill and never narrower than its own height', () => {
    const svg = detailColSvg('Context', '1%', { percent: 1, color: HUE.petal }).svg
    expect(svg).toContain(`rx="2" fill="${HUE.petal}"`)
    expect(svg).toContain(`height="4" rx="2" fill="${INK.track}"`)
  })

  test('every colour it draws follows the light theme', () => {
    const swapped = new Set(Object.keys(LIGHT))
    const svg = detailColSvg('7d limit', '34%', { sub: 'x', percent: 34, more: [{ percent: 12, color: HUE.fur }] }).svg
    for (const m of svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/gi)) expect(swapped.has(m[1]!)).toBe(true)
  })
})

describe('statusPillSvg', () => {
  test('the state, the version and the copy, escaped, in a pill; the dot breathes only with motion', () => {
    const a = statusPillSvg('working', HUE.petal, '1.0.0', 'V9', 'SSH')
    expect(a.svg).toContain('>working<')
    expect(a.svg).toContain('>version<')
    expect(a.svg).toContain('>1.0.0<')
    expect(a.svg).toContain('>skill<')
    expect(a.svg).toContain('>V9<')
    expect(a.svg).toContain('>SSH<')
    expect(a.svg).not.toContain('@keyframes')
    expect(statusPillSvg('working', HUE.petal, 'v', 'V9', 'SSH', true).svg).toContain('@keyframes dot')
    expect(statusPillSvg('a<b', HUE.petal, 'v', 'V9', 'SSH').svg).toContain('a&lt;b')
    const swapped = new Set(Object.keys(LIGHT))
    for (const m of a.svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/gi)) expect(swapped.has(m[1]!)).toBe(true)
  })
})

describe('skillPillSvg', () => {
  test('a mint dot and the name, escaped; longer names make wider pills; the colours follow the light theme', () => {
    const a = skillPillSvg('data')
    expect(a.svg).toContain('>data<')
    expect(a.svg).toContain(`fill="${HUE.mint}"`)
    expect(skillPillSvg('debug-test').width).toBeGreaterThan(a.width)
    expect(skillPillSvg('a<b').svg).toContain('a&lt;b')
    const swapped = new Set(Object.keys(LIGHT))
    for (const m of a.svg.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/gi)) expect(swapped.has(m[1]!)).toBe(true)
  })
})
