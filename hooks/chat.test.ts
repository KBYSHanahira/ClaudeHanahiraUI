import { describe, expect, test } from 'claude-code/testing'

import { base, fmtReset, liveSpeed, steadySpeed, fmtClock, fmtCost, fmtElapsed, fmtTokens, fmtSpeed, labelWidth, settledPeak, tokensPerSec, MOTION, oneShot, HUE } from './chat'
import { CREW, crewMembers, crewSvg, markSvg } from './bots'
import { cellSvg, seamSvg, skillChipSvg, stateSvg, switchSvgs, SEAM } from './hud'
import { agentChipParts } from './agents'

/** The green a level at ease is drawn in. */
const HUE_OK = '#7fae8c'
/** Rounded to cents: the engine's test kit has no toBeCloseTo. */
const cents = (v: number | null) => (v === null ? null : Math.round(v * 100) / 100)

describe('format', () => {
  test('fmtElapsed', () => {
    expect(fmtElapsed(7)).toBe('7s')
    expect(fmtElapsed(64)).toBe('1m 4s')
    expect(fmtElapsed(7500)).toBe('2h 5m')
    expect(fmtElapsed(90000)).toBe('1d 1h')
    expect(fmtElapsed(59)).toBe('59s')
    expect(fmtElapsed(60)).toBe('1m 0s')
    expect(fmtElapsed(3599)).toBe('59m 59s')
    expect(fmtElapsed(3600)).toBe('1h 0m')
    expect(fmtElapsed(86399)).toBe('23h 59m')
    expect(fmtElapsed(86400)).toBe('1d 0h')
    expect(fmtElapsed(-5)).toBe('0s')
    expect(fmtElapsed(NaN)).toBe('0s')
    expect(fmtElapsed(Infinity)).toBe('0s')
  })

})



describe('stat card formatters', () => {
  test('fmtCost always has two decimals', () => {
    expect(fmtCost(0.34)).toBe('$0.34')
    expect(fmtCost(15.616)).toBe('$15.62')
    expect(fmtCost(0)).toBe('$0.00')
  })

  test('fmtClock reads like a stopwatch', () => {
    expect(fmtClock(18000)).toBe('0:18')
    expect(fmtClock(725000)).toBe('12:05')
    expect(fmtClock(3723000)).toBe('1:02:03')
    expect(fmtClock(-5)).toBe('0:00')
  })
})

describe('fmtTokens', () => {
  test('plain, k, M, B', () => {
    expect(fmtTokens(950)).toBe('950')
    expect(fmtTokens(1500)).toBe('1.5k')
    expect(fmtTokens(196000)).toBe('196k')
    expect(fmtTokens(1_000_000)).toBe('1M')
    expect(fmtTokens(1_250_000)).toBe('1.25M')
    expect(fmtTokens(48_700_000)).toBe('48.7M')
    expect(fmtTokens(3_400_000_000)).toBe('3.4B')
  })

  test('rolls over at the unit edge and never prints 1000k', () => {
    expect(fmtTokens(999_999)).toBe('1M')
    expect(fmtTokens(999_999_999)).toBe('1B')
  })

  test('zero and negatives', () => {
    expect(fmtTokens(0)).toBe('0')
    expect(fmtTokens(-4)).toBe('0')
  })
})

describe('a figure that is no reading', () => {
  test('shows a dash, never NaN or Infinity', () => {
    for (const v of [NaN, Infinity]) {
      expect(fmtCost(v)).toBe('—')
      expect(fmtClock(v)).toBe('—')
      expect(fmtTokens(v)).toBe('—')
      expect(fmtSpeed(v)).toBe('—')
    }
    expect(fmtSpeed(-Infinity)).toBe('—')
  })

  test('a reset time against an unreadable clock is no reading at all', () => {
    expect(fmtReset('2026-10-27T10:00:00Z', NaN)).toBeNull()
    expect(fmtReset('2026-10-27T10:00:00Z', -Infinity)).toBeNull()
  })
})

describe('tokensPerSec', () => {
  test('output tokens over seconds', () => {
    expect(tokensPerSec(500, 5000)).toBe(100)
    expect(tokensPerSec(90, 1000)).toBe(90)
  })

  test('too short or untimed gives null', () => {
    expect(tokensPerSec(5, 1000)).toBeNull()
    expect(tokensPerSec(500, 0)).toBeNull()
    expect(tokensPerSec(500, -3)).toBeNull()
  })

  test('text that came all at once is no speed, and leaves no peak behind', () => {
    expect(tokensPerSec(110, 8)).toBeNull()
    // Held back, then sent over a second: the response's own average gives it away.
    expect(settledPeak(13750, 168, 121)).toBe(168)
    expect(settledPeak(150, 0, 121)).toBe(150)
    expect(settledPeak(13750, 13750, 121)).toBe(121)
    expect(settledPeak(900, 168, null)).toBe(168)
  })

  test('fmtSpeed keeps one decimal only under 10', () => {
    expect(fmtSpeed(8.46)).toBe('8.5')
    expect(fmtSpeed(42.4)).toBe('42')
    expect(fmtSpeed(100)).toBe('100')
  })
})

describe('band pictures', () => {

  test('live speed is the rate over the recent window, in tokens', () => {
    // 400 chars a second at 4 chars a token is 100 tokens a second.
    const s: Array<[number, number]> = [[0, 0], [500, 200], [1000, 400], [1500, 600], [2000, 800]]
    expect(cents(liveSpeed(s, 2000))).toBe(100)
    // Only the last window counts: a slow start no longer drags it down.
    expect(cents(liveSpeed([[0, 0], [3000, 10], [3500, 410]], 3500, { windowMs: 600, minMs: 400 }))).toBe(200)
    expect(liveSpeed([[0, 0], [100, 400]], 100)).toBeNull()
    expect(liveSpeed([], 0)).toBeNull()
    expect(cents(liveSpeed(s, 2000, { charsPerToken: 2 }))).toBe(200)
  })

  test('a burst sets no peak: one piece over half the window is not a steady rate', () => {
    const steady: Array<[number, number]> = [[0, 0], [400, 160], [800, 320], [1200, 480]]
    expect(cents(steadySpeed(steady, 1200, { windowMs: 1200, minMs: 1000 }))).toBe(100)
    // Quiet for a second, then 2,000 characters at once: liveSpeed reads over 400 tok/s.
    const burst: Array<[number, number]> = [[0, 0], [100, 40], [1150, 2040]]
    expect(liveSpeed(burst, 1150, { windowMs: 1200, minMs: 1000 })).toBeGreaterThan(400)
    expect(steadySpeed(burst, 1150, { windowMs: 1200, minMs: 1000 })).toBeNull()
    // Faster than any model writes: no reading at all, however many pieces it came in.
    expect(liveSpeed([[0, 0], [500, 24000], [1100, 48000]], 1100, { windowMs: 1200, minMs: 1000 })).toBeNull()
    expect(steadySpeed([], 0)).toBeNull()
    expect(steadySpeed([[0, 0], [1100, 440]], 1100, { windowMs: 1200, minMs: 1000 })).toBeNull()
  })

  test('a stalled stream reads as slowing, and 0 once a whole window has passed with nothing', () => {
    // 100 tok/s up to 2000 ms, then nothing more arrives.
    const s: Array<[number, number]> = [[1200, 0], [1400, 80], [1600, 160], [1800, 240], [2000, 320]]
    const at = (now: number) => liveSpeed(s, now, { windowMs: 800, minMs: 250 })!
    expect(cents(at(2000))).toBe(100)
    expect(at(2400)).toBeLessThan(at(2000))
    expect(at(2900)).toBe(0)
  })

})

describe('fmtReset', () => {
  const now = Date.parse('2026-10-15T10:00:00Z')
  const at = (ms: number) => new Date(now + ms).toISOString()

  test('minutes, hours, days, in whole units', () => {
    expect(fmtReset(at(45 * 60_000), now)).toBe('resets in 45m')
    expect(fmtReset(at(2 * 3_600_000), now)).toBe('resets in 2h')
    expect(fmtReset(at(3 * 3_600_000 + 20 * 60_000), now)).toBe('resets in 3h 20m')
    expect(fmtReset(at(2 * 86_400_000 + 4 * 3_600_000), now)).toBe('resets in 2d 4h')
    expect(fmtReset(at(3 * 86_400_000), now)).toBe('resets in 3d')
  })

  test('under a minute and already past', () => {
    expect(fmtReset(at(30_000), now)).toBe('resets in <1m')
    expect(fmtReset(at(-5_000), now)).toBe('resetting now')
  })

  test('missing or unreadable time says nothing rather than guess', () => {
    expect(fmtReset(undefined, now)).toBeNull()
    expect(fmtReset('', now)).toBeNull()
    expect(fmtReset('not a date', now)).toBeNull()
  })
})

describe('base', () => {
  test('takes the last part of POSIX and Windows paths alike', () => {
    expect(base('/home/me/work/app')).toBe('app')
    expect(base('C:\\Users\\Kobay\\OneDrive\\Desktop\\KikitanTranslator')).toBe('KikitanTranslator')
    expect(base('C:\\work\\app\\')).toBe('app')
    expect(base('app')).toBe('app')
  })
})

// The band's motion (MOTION): CSS inside each picture, over a picture that is whole without it.
describe('motion', () => {
  /**
   * A picture with its motion taken out: what a surface that plays none shows, and what a
   * person who asks for reduced motion sees. The classes that run it, and its <style>, go.
   */
  const still = (svg: string) => {
    let out = svg.replace(/<style>[\s\S]*?<\/style>/g, '')
    // A <g> that only carries a motion class wraps the still markup: take it off, with its own </g>.
    for (let at = out.search(/<g class="[^"]*">/); at >= 0; at = out.search(/<g class="[^"]*">/)) {
      const open = out.indexOf('>', at) + 1
      let depth = 1
      let i = open
      while (depth > 0) {
        const next = out.slice(i).search(/<g[ >]|<\/g>/)
        i += next
        depth += out.startsWith('</g>', i) ? -1 : 1
        i += out.startsWith('</g>', i) ? 4 : 2
      }
      out = out.slice(0, at) + out.slice(open, i - 4) + out.slice(i)
    }
    return out.replace(/ class="[^"]*"/g, '')
  }

  const key = (picked?: number) => switchSvgs(['Lite', 'Full'], 1, { picked }).seats[1]!.svg
  test('a one-shot plays from its age, and only while it plays', () => {
    expect(oneShot(0, 400)).toBe('-0ms')
    expect(oneShot(120.4, 400)).toBe('-120ms')
    for (const age of [400, 9000, -1, Infinity, -Infinity, NaN, null, undefined]) expect(oneShot(age, 400)).toBe(null)
  })

  // Where every motion rests is the still picture: what reduced motion, or a surface that plays
  // none, shows. A motion that ends anywhere else would leave the band looking wrong.
  test('every motion rests on the still picture', () => {
    const end = (as: 'done' | 'error' | 'stopped') => ({ age: 100, as })
    for (const as of ['done', 'error', 'stopped'] as const) expect(still(markSvg('rest', end(as)).svg)).toBe(still(markSvg().svg))
    expect(still(key(50))).toBe(still(key()))
    const a = { id: 'a1', name: 'scout', type: 'general-purpose', model: 'claude-haiku-5-5', effort: 'low', background: true, status: 'done' as const, startedAt: 0, endedAt: 5, tools: 1, input: 1, output: 1, cacheRead: 0, cacheWrite: 0 }
    const card = agentChipParts(a, { entered: 10, finished: 10 })
    const rest = agentChipParts(a)
    expect(still(card.body.svg)).toBe(still(rest.body.svg))
    expect(still(card.mark.svg)).toBe(still(rest.mark.svg))
    // The state dot: its ping and burst rings are unseen at rest (opacity 0); the rest is the still cell.
    const unseen = (svg: string) => svg.replace(/<circle[^>]*opacity="0"[^>]*\/>/g, '')
    const cell = (motion: boolean, e: ReturnType<typeof end> | null) => stateSvg('Success', HUE_OK, motion, e).svg
    for (const e of [null, end('done'), end('error'), end('stopped')]) expect(unseen(still(cell(false, e)))).toBe(still(cell(false, null)))
    expect(unseen(still(cell(true, null)))).toBe(still(cell(false, null)))
  })

  test('a one-shot is left out once it has played, and before a load has drawn anything', () => {
    const late = { age: MOTION.endMs, as: 'done' as const }
    expect(markSvg('rest', late).svg).toBe(markSvg().svg)
    expect(markSvg('rest', { age: -Infinity, as: 'done' }).svg).toBe(markSvg().svg)
    expect(stateSvg('Success', HUE_OK, false, late).svg).toBe(stateSvg('Success', HUE_OK).svg)
    expect(key(MOTION.pickMs)).toBe(key())
    // Only the lit segment plays its pick.
    expect(switchSvgs(['Lite', 'Full'], 1, { picked: 10 }).seats[0]!.svg).not.toContain('@keyframes')
    // While Claude works the loops play, never an end's one-shot beside them.
    const working = markSvg('cast', { age: 10, as: 'done' }).svg
    expect(working).toContain('class="blink"')
    expect(working).not.toContain('cheer')
  })

  test('the crew: one octopus for each skill loaded, the core first, whatever the level', () => {
    expect(crewMembers(false, ['core', 'design'])).toEqual([null])
    expect(crewMembers(true, [])).toEqual(['core'])
    expect(crewMembers(true, ['design'])).toEqual(['design'])
    expect(crewMembers(true, ['design', 'core', 'mcp', 'design'])).toEqual(['core', 'design', 'mcp'])
    const many = Array.from({ length: 20 }, (_, i) => `part-${i}`)
    expect(crewMembers(true, many)).toEqual(many)
    expect(crewSvg('design').width).toBe(CREW.seat)
    expect(crewSvg('core').svg).toBe(crewSvg(null).svg)
  })

  test('the loops are one picture on every redraw, and their rest shows nothing that moves', () => {
    // A loop's picture must not change while it plays, or the surface starts it over.
    expect(crewSvg('data').svg).toBe(crewSvg('data').svg)
    expect(seamSvg({ working: true }).svg).toBe(seamSvg({ working: true }).svg)
    for (const mood of ['cast', 'sleep'] as const) expect(markSvg(mood).svg).toBe(markSvg(mood).svg)
    // The seam's light rests left of the picture: nothing shows when it does not run.
    const seam = seamSvg({ working: true }).svg
    expect(seam).toContain(`x="${-SEAM.light}"`)
    expect(seam).toContain(`width="${SEAM.light}"`)
    expect(seamSvg().svg).not.toContain('<rect')
    // Asleep: eyes shut, the z unseen at rest.
    const sleep = markSvg('sleep').svg
    expect(sleep).toContain('class="zee"')
    expect(sleep).toMatch(/class="zee"[^>]*opacity="0"/)
    for (const svg of [crewSvg('core').svg, seam, sleep, markSvg('cast').svg]) expect(svg).toContain('prefers-reduced-motion: reduce')
  })

  test('a meter alert, a skill chip and the end of a turn on the seam each play once', () => {
    const gauge = (alert: number | null) => cellSvg('Context', '84%', { percent: 84, color: '#c8a25a', bars: true, alert }).svg
    expect(gauge(100)).toContain('class="alert"')
    expect(gauge(MOTION.alertMs)).toBe(gauge(null))
    expect(still(gauge(100)).replace(/<rect [^>]*opacity="0"\/>/, '')).toBe(still(gauge(null)))
    // A cell with no meter has no alert to pulse.
    expect(cellSvg('Cost', '$1', { alert: 10 }).svg).not.toContain('alert')
    expect(skillChipSvg('data', 50).svg).toContain('class="chip"')
    expect(still(skillChipSvg('data', 50).svg)).toBe(still(skillChipSvg('data').svg))
    expect(skillChipSvg('data', MOTION.chipMs).svg).toBe(skillChipSvg('data').svg)
    expect(seamSvg({ end: { age: 200, color: '#7fae8c' } }).svg).toContain(' -200ms both')
    expect(seamSvg({ end: { age: MOTION.endSweepMs, color: '#7fae8c' } }).svg).toBe(seamSvg().svg)
  })

  test('each one-shot plays from its age, so a redraw mid-motion goes on from where it is', () => {
    expect(markSvg('rest', { age: 300, as: 'done' }).svg).toContain(`cheer ${MOTION.endMs}ms`)
    expect(markSvg('rest', { age: 300, as: 'done' }).svg).toContain(' -300ms both')
    expect(stateSvg('Error', HUE_OK, false, { age: 40, as: 'error' }).svg).toContain('class="shake"')
    expect(key(90)).toContain(' -90ms both')
  })
})

describe('labelWidth', () => {
  // In letter widths, to a tenth.
  const em = (t: string) => Math.round(labelWidth(t, 100) / 10.5) / 10
  test('marks over a letter, joiners and what an emoji is joined to take no room', () => {
    expect(em('ปลั๊กอินน้ำ')).toBe(em('ปลกอนนำ'))
    expect(em('👩‍💻')).toBe(1)
    expect(em('👍🏽')).toBe(1)
    expect(em('🇹🇭')).toBeLessThan(1.3)
  })
  test('an accented letter is as wide as the letter; Cyrillic and Greek capitals as wide as capitals', () => {
    expect(em('Ébène')).toBe(em('Ebene'))
    expect(em('ЖШЩ')).toBeGreaterThan(2.7)
    expect(em('ΣΔΓ')).toBeGreaterThan(2)
    expect(em('주문')).toBe(2)
  })
})
