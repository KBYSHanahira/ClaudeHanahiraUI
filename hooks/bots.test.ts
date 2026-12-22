import { describe, expect, test } from 'claude-code/testing'

import { HATS, MARK, NAMED_PARTS, PROPS, CREW, crewSvg, hatTint, helperArt, markSvg, terminalArt } from './bots'
import { HUE, LIGHT } from './chat'

describe('the Claude bot', () => {
  test('at rest: two arms, four legs, two eyes, and nothing moves', () => {
    const rest = markSvg()
    expect(rest.svg.match(new RegExp(`fill="${HUE.clay}" |fill="${HUE.clay}"/>`, 'g'))!.length).toBe(1 + 2 + 4)
    expect(rest.svg).not.toContain('@keyframes')
    expect(rest.svg).toContain(`[fill="${HUE.clay}"]{fill:${LIGHT[HUE.clay]}}`)
    expect([rest.width, rest.height]).toEqual([MARK.width, MARK.height])
  })

  test('while Claude works it conducts and blinks, the note unseen at rest', () => {
    const cast = markSvg('cast')
    for (const part of ['<g class="baton">', '<g class="keep">', '<g class="note" opacity="0">', 'prefers-reduced-motion: reduce']) expect(cast.svg).toContain(part)
    expect(cast.svg.match(/class="blink"/g)!.length).toBe(2)
    expect([cast.width, cast.height]).toEqual([MARK.width, MARK.height])
  })
})

describe('the crew', () => {
  const known = /^[.WKkGgasmyrpCTlt]+$/
  test('every drawing is whole: rows of one width, known letters, inside the picture', () => {
    for (const [name, hat] of Object.entries(HATS)) {
      for (const row of hat.rows) {
        expect([name, row.length]).toEqual([name, name === 'ninja' ? 25 : 22])
        expect(row).toMatch(known)
      }
      expect(hat.y).toBeGreaterThanOrEqual(1)
    }
    for (const [name, prop] of Object.entries(PROPS)) {
      for (const row of prop.rows) {
        expect([name, row.length]).toEqual([name, 14])
        expect(row).toMatch(known)
      }
      // A held one is lifted 2 px, a spark rises up to 9: both must fit over it.
      expect(prop.rows.length).toBeLessThanOrEqual('spark' in prop ? 23 : 30)
    }
  })

  test('a light lies on one colour of its drawing, never over an edge', () => {
    for (const [name, prop] of Object.entries(PROPS)) {
      for (const [x, y, w, h] of 'lights' in prop ? prop.lights : []) {
        const under = new Set(prop.rows.slice(y, y + h).flatMap(row => [...row.slice(x, x + w)]))
        expect([name, x, y, under.size]).toEqual([name, x, y, 1])
      }
    }
  })

  test('each named skill has a look of its own; an unknown one, whatever its name, gets a steady one', () => {
    const looks = NAMED_PARTS.map(p => crewSvg(p).svg)
    expect(new Set(looks).size).toBe(NAMED_PARTS.length)
    for (const p of ['zzz', 'toString', 'ภาษา', '']) {
      expect(crewSvg(p).svg).toBe(crewSvg(p).svg)
      expect(crewSvg(p).width).toBe(CREW.seat)
      expect(Object.keys(LIGHT)).toContain(hatTint(p))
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
  test('with no trade to read, the same agent always looks the same and some differ', () => {
    expect(art({ id: 'k' })).toBe(art({ id: 'k' }))
    expect(new Set(['a', 'b', 'c', 'd', 'e'].map(id => art({ id }))).size).toBeGreaterThan(1)
  })
  test('a hat never takes the colour of the body under it', () => {
    for (const skin of [HUE.sky, HUE.sand, HUE.clay, HUE.brick])
      for (const name of ['security', 'review', 'design', 'data', 'perf', 'deploy', 'search', 'plan']) {
        const others = new Set([...art({ name }, skin).matchAll(/fill="(#[0-9a-f]{6})"/g)].map(m => m[1]!).filter(c => Object.hasOwn(LIGHT, c) && c !== skin))
        expect([skin, name, others.size]).toEqual([skin, name, 1])
      }
  })
  test('the terminal keeps every line in sight at rest', () => {
    const t = terminalArt(HUE.plum)
    expect(t.body).toContain(`fill="${HUE.plum}"`)
    expect(t.body).not.toContain('opacity="0"')
    expect(t.css).toContain('.cursor{animation')
  })
})
