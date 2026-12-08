import { describe, expect, test } from 'claude-code/testing'

import { base, fmtReset, liveSpeed, steadySpeed, fmtClock, fmtCost, fmtElapsed, fmtTokens, fmtSpeed, tokensPerSec, MOTION, reelText } from './chat'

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
    // Quiet for a second, then 10,000 characters at once: liveSpeed reads ~2000 tok/s.
    const burst: Array<[number, number]> = [[0, 0], [100, 40], [1150, 10040]]
    expect(liveSpeed(burst, 1150, { windowMs: 1200, minMs: 1000 })).toBeGreaterThan(2000)
    expect(steadySpeed(burst, 1150, { windowMs: 1200, minMs: 1000 })).toBeNull()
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

// The band's motion (MOTION): CSS in each picture that keeps its picture, figures that glide.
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

  test('a reel: the shared front stays, the strip rests on the new value and plays up from the old', () => {
    const attrs = 'font-size="14" font-weight="700"'
    expect(reelText(10, 20, 14, attrs, '≈$18.37')).toBe('<text x="10" y="20" font-size="14" font-weight="700">≈$18.37</text>')
    expect(reelText(10, 20, 14, attrs, '≈$18.37', '≈$18.37')).toBe(reelText(10, 20, 14, attrs, '≈$18.37'))
    const r = reelText(10, 20, 14, attrs, '≈$18.37', '≈$18.01')
    expect(r).toContain('<text x="10" y="20" font-size="14" font-weight="700">≈$18.</text>')
    // Old over new, a line apart; at rest the strip stands a line up, on the new value.
    expect(r).toContain(`<g class="reel" transform="translate(0 ${-(14 * 1.2).toFixed(1)})">`)
    expect(r).toMatch(/class="reel-out"><tspan fill-opacity="0">≈\$18\.<\/tspan>01<\/text>/)
    expect(r).toMatch(/y="36\.8" font-size="14" font-weight="700"><tspan fill-opacity="0">≈\$18\.<\/tspan>37<\/text>/)
    expect(r).toContain(`.reel{animation:reel ${MOTION.rollMs}ms -0ms both}`)
    expect(r).toContain('clip-path="url(#reel-cut)"')
    // A figure that shares no front rolls whole.
    expect(reelText(10, 20, 14, attrs, '10%', '9%')).not.toMatch(/fill-opacity="0">/)
  })

})
