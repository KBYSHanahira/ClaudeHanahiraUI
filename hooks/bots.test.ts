import { describe, expect, test } from 'claude-code/testing'

import { CREW, crewSvg, helperArt, MARK, markSvg, NAMED_PARTS, partTint, terminalArt, TOOLS } from './bots'
import { HUE, LIGHT } from './chat'

describe('the octopus', () => {
  test('at rest: five arms, two eyes, nothing moves, and its colour follows the light theme', () => {
    const rest = markSvg()
    expect(rest.svg.match(/class="arm/g)!.length).toBe(5)
    expect(rest.svg.match(/class="eye"/g)!.length).toBe(2)
    expect(rest.svg).not.toContain('@keyframes')
    for (const by of ['fill', 'stroke']) expect(rest.svg).toContain(`[${by}="${HUE.clay}"]{${by}:${LIGHT[HUE.clay]}}`)
    expect([rest.width, rest.height]).toEqual([MARK.width, MARK.height])
  })

  test('while Claude works its arms ripple and it blinks, the bubbles unseen at rest', () => {
    const cast = markSvg('cast')
    for (const part of ['.arm{animation', 'class="bubble b0" opacity="0"', 'prefers-reduced-motion: reduce']) expect(cast.svg).toContain(part)
    expect(cast.svg.match(/class="blink"/g)!.length).toBe(2)
    expect([cast.width, cast.height]).toEqual([MARK.width, MARK.height])
  })
})

describe('the crew', () => {
  test('each named skill has a look of its own; an unknown one, whatever its name, gets a steady one', () => {
    const looks = NAMED_PARTS.map(p => crewSvg(p).svg)
    expect(new Set(looks).size).toBe(NAMED_PARTS.length)
    for (const p of ['zzz', 'toString', 'ภาษา', '']) {
      expect(crewSvg(p).svg).toBe(crewSvg(p).svg)
      expect(crewSvg(p).width).toBe(CREW.seat)
      expect(Object.keys(LIGHT)).toContain(partTint(p))
    }
    for (const svg of looks) {
      expect(svg).not.toContain('undefined')
      expect(svg).not.toContain('NaN')
      expect(svg).toContain('prefers-reduced-motion: reduce')
    }
  })
})

describe('the characters on the cards', () => {
  const art = (o: Partial<{ id: string; type: string; name: string }>, skin = HUE.sky) => helperArt({ id: 'a1', type: 'general-purpose', name: 'x', ...o }, skin).body
  test('a trade is read from the type, then from the words it was asked in, in Thai too', () => {
    const explorer = art({ type: 'Explore', name: 'Review it' })
    expect(art({ name: 'Search the logs' })).toBe(explorer)
    expect(art({ name: 'สำรวจโค้ด' })).toBe(explorer)
    expect(art({ name: 'Review the diff' })).not.toBe(explorer)
    // Part of a longer word is no trade: "latest" is no test, "author" no auth.
    for (const name of ['latest author', 'Perfect the planet', 'Ready it']) expect(art({ name })).toBe(art({ name: 'x' }))
    expect(art({ type: 'code_reviewer' })).toBe(art({ name: 'Review the diff' }))
  })
  test('with no trade to read it has a laptop, and two agents move out of step', () => {
    expect(art({ id: 'k' })).toContain(TOOLS.laptop)
    const css = (id: string) => helperArt({ id, type: 'general-purpose', name: 'x' }, HUE.sky).css
    expect(css('a')).toBe(css('a'))
    expect(css('a')).not.toBe(css('b'))
  })
  test('the terminal keeps every line in sight at rest', () => {
    const t = terminalArt(HUE.plum)
    expect(t.body).toContain(`fill="${HUE.plum}"`)
    expect(t.body).not.toContain('opacity="0"')
    expect(t.css).toContain('.cursor{animation')
  })
})
