import { describe, expect, test } from 'claude-code/testing'
import { HUE, INK } from './chat'
import { HUD_CHIP, capWidth, detailColSvg, hudChipSvg, slabSvg, telemetrySvg, TELEMETRY } from './hud'

describe('hudChipSvg', () => {
  test('a state is solid, a count outlined, the version bare', () => {
    expect(hudChipSvg({ color: HUE.sky, label: 'working', fill: true }).svg).toContain(`fill="${HUE.sky}"/>`)
    const count = hudChipSvg({ color: '', label: 'tools', value: '10' })
    expect(count.svg).toContain('fill="none"')
    expect(count.svg).toContain('>TOOLS</text>')
    expect(count.svg).toContain('>10</text>')
    expect(count.height).toBe(HUD_CHIP.height)
    expect(hudChipSvg({ color: '', label: 'v1.0.0', plain: true }).svg).not.toContain('<path')
  })
  test('an icon stands in for the label: the clock, framed like the count', () => {
    const time = hudChipSvg({ color: '', label: '', icon: 'clock', value: '1m 54s' })
    expect(time.svg).toContain('fill="none" stroke=')
    expect(time.svg).toContain('>1m 54s</text>')
    expect(time.svg).not.toContain('NaN')
    expect(hudChipSvg({ color: '', label: '', icon: 'clock', value: '1s', minWidth: 90 }).width).toBe(90)
    expect(time.natural).toBeLessThan(hudChipSvg({ color: '', label: 'time', icon: 'clock', value: '1m 54s' }).natural)
  })
  test('holds another state’s width, and moves only when asked', () => {
    const wide = hudChipSvg({ color: HUE.sky, label: 'working', fill: true }).natural
    expect(hudChipSvg({ color: '', label: 'idle', minWidth: wide }).width).toBe(wide)
    expect(hudChipSvg({ color: HUE.sky, label: 'working', fill: true }).svg).not.toContain('@keyframes')
    expect(hudChipSvg({ color: HUE.sky, label: 'working', fill: true, motion: true }).svg).toContain('@keyframes chip-in')
  })
  test('a working chip blinks its mark on a loop, with no light sweeping across it', () => {
    const svg = hudChipSvg({ color: HUE.signal, label: 'working', fill: true, motion: true }).svg
    expect(svg).toContain('class="mk"')
    expect(svg).not.toContain('#ffffff')
  })
})

describe('version chip', () => {
  test('a tint colours an outline chip whole: yellow for the SSH copy, red for the account', () => {
    for (const tint of [HUE.hazard, HUE.ember]) {
      const svg = hudChipSvg({ color: INK.detail, label: 'v1.14.5 // SSH', tint }).svg
      expect(svg).toContain(`stroke="${tint}" stroke-opacity="0.75"`)
      expect(svg).toContain(`fill="${tint}"`)
      expect(svg).not.toContain(`stroke="${INK.detail}"`)
    }
  })
})

describe('slabSvg and stripeSvg', () => {
  test('the slab fits its name', () => {
    expect(slabSvg('a longer name').width).toBeGreaterThan(slabSvg('spa').width)
    expect(slabSvg('spa').svg).toContain('>SPA</text>')
    // A signal plate, its name knocked out dark, and nothing after it (no hazard tail).
    expect(slabSvg('spa').svg).toContain(`fill="${HUE.signal}"`)
    expect(slabSvg('spa').svg).toContain(`fill="${HUE.card}" textLength`)
    expect(slabSvg('spa').svg).not.toContain(HUE.amber)
    expect(capWidth('WWW', 10)).toBeGreaterThan(capWidth('III', 10))
  })
})

describe('telemetrySvg', () => {
  test('a sliced rail with its caption, the same every time', () => {
    const a = telemetrySvg(2400, TELEMETRY.height, { live: true, motion: true, text: 'Hanahira // field' })
    expect(a).toBe(telemetrySvg(2400, TELEMETRY.height, { live: true, motion: true, text: 'Hanahira // field' }))
    expect(a).toContain('preserveAspectRatio="xMinYMid slice"')
    expect(a).toContain(`viewBox="0 0 2400 ${TELEMETRY.height}"`)
    expect(a).toContain('>HANAHIRA // FIELD</text>')
    expect(a).not.toContain('NaN')
  })
  test('scrolls one period a loop, calmly, only while live with motion', () => {
    const a = telemetrySvg(1000, 12, { live: true, motion: true })
    expect(a).toContain(`@keyframes tl{to{transform:translateX(${-TELEMETRY.period}px)}}`)
    const ms = Number(/\.tl\{animation:tl (\d+)ms linear infinite/.exec(a)![1])
    // Under half a tick a frame.
    expect(TELEMETRY.period / (ms / 1000) / 60).toBeLessThan(TELEMETRY.step / 2)
    expect(TELEMETRY.period % (TELEMETRY.step * 5)).toBe(0)
    expect(a).not.toContain('class="ts"')
    expect(a).not.toContain('#ffffff')
    expect(telemetrySvg(1000, 12, { motion: true })).not.toMatch(/@keyframes|animation/)
    expect(telemetrySvg(1000, 12, { live: true })).not.toMatch(/@keyframes|animation/)
  })
})

describe('detailColSvg', () => {
  test('a caption, the figure and its line; a meter only for a known percentage', () => {
    const col = detailColSvg('Cost', '$1 <2>', { sub: 'a & b' })
    expect(col.svg).toContain('>COST</text>')
    expect(col.svg).toContain('$1 &lt;2&gt;')
    expect(col.svg).toContain('a &amp; b')
    expect(col.svg).not.toContain(`fill="${INK.track}"`)
    expect(detailColSvg('Context', '—', { percent: null }).svg).not.toContain(`fill="${INK.track}"`)
    expect(detailColSvg('Context', '42%', { percent: 42 }).svg).toContain(`fill="${INK.track}"`)
    expect(detailColSvg('a much longer caption here', '1').width).toBeGreaterThan(detailColSvg('a', '1').width)
  })

  test("a model's own week is a second, thinner meter under the week's", () => {
    const one = detailColSvg('7d limit', '34%', { percent: 34 })
    const two = detailColSvg('7d limit', '34%', { percent: 34, more: [{ percent: 12, color: HUE.steel }] })
    expect(two.svg).toContain(`fill="${HUE.steel}"`)
    expect(two.svg.match(/<rect /g)!.length).toBe(one.svg.match(/<rect /g)!.length + 2)
    expect(two.height).toBe(one.height)
  })
})
