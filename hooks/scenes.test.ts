import { describe, expect, test } from 'claude-code/testing'
import { arrivalSvg, SCENE_IDS, sceneCard, sceneSvg, spriteSvg, STYLES, TONES } from './scenes'
import { THEMES } from './themes'

const parts = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const light = (rgb: number[]) => {
  const [r, g, b] = rgb.map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const contrast = (a: number[], b: number[]) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p)
  return (x! + 0.05) / (y! + 0.05)
}

describe('the scenes', () => {
  test('every theme has a scene, a sprite and a style of its own', () => {
    expect(THEMES.map(t => t.id)).toEqual(SCENE_IDS)
    expect(new Set(SCENE_IDS.map(id => arrivalSvg(id)!.svg)).size).toBe(THEMES.length)
    for (const { id } of THEMES) expect([id, !!TONES[id], !!spriteSvg(id), !!STYLES[id]]).toEqual([id, true, true, true])
    expect(sceneSvg('none', 'calm', 0)).toBe(null)
    // With what falls and flies left out, the rest of the picture stays, and no stir brings it back.
    for (const id of SCENE_IDS) {
      const bare = sceneSvg(id, 'calm', 9, 'calm', 12, false)!
      expect([id, bare.length < sceneSvg(id, 'calm', 9)!.length, bare.length > 4000, bare === sceneSvg(id, 'busy', 9, 'say', 12, false)]).toEqual([id, true, true, true])
    }
  })
  // Past 55,000 characters, or with any of these in it, the app may leave a scene blank.
  test('each is within what the app draws, calm or stirred', () => {
    for (const id of SCENE_IDS)
      for (const [stir, fps] of (['still', 'calm', 'busy', 'ebb', 'say', 'hush'] as const).flatMap(s => ([12, 120, 0] as const).map(f => [s, f] as const))) {
        const svg = sceneSvg(id, stir, 1234.5, 'say', fps)!
        expect([id, stir, svg.length < 55_000, /href|url\(|&|<!|NaN|undefined|<image|data:/.exec(svg)?.[0]]).toEqual([id, stir, true, undefined])
      }
  })
  // Free-running, one scene took a whole processor core.
  test('every endless movement keeps to one beat, and none runs while nobody is at work', () => {
    for (const id of SCENE_IDS) {
      for (const [stir, fps] of [['calm', 12], ['busy', 16], ['say', 16], ['busy', 30], ['calm', 60], ['say', 120]] as const) {
        const svg = sceneSvg(id, stir, 1234.5, 'calm', fps === 16 ? 12 : fps)!
        const moves = [...svg.matchAll(/animation:(\w+) ([\d.]+)s -([\d.]+)s infinite/g)]
        expect([id, stir, moves.length > 0, svg.split(/animation:[^;"}]*infinite/).length - 1]).toEqual([id, stir, true, moves.length])
        for (const [, name, secs, delay] of moves) {
          expect([id, name, svg.includes(`@keyframes ${name}{`), [secs, delay].every(v => Math.abs(Number(v) * fps - Math.round(Number(v) * fps)) < 0.01)]).toEqual([id, name, true, true])
        }
      }
      // Unlimited: as the movements were written, at the screen's own rate.
      expect(sceneSvg(id, 'busy', 9, 'calm', 0)).not.toContain('steps(')
      expect(sceneSvg(id, 'still', 9)).toContain('*{animation-play-state:paused!important}')
      expect(sceneSvg(id, 'calm', 9)).not.toContain('paused')
    }
  })
  test('words stay readable over every tone, through the app\'s glass and without it', () => {
    for (const t of THEMES)
      for (const mode of ['light', 'dark'] as const)
        for (const [name, tone] of Object.entries(TONES[t.id]![mode])) {
          const page = parts(t[mode].page)
          const seen = parts(tone).map((v, i) => v * 0.45 + page[i]! * 0.55)
          const at = [contrast(parts(t[mode].ink), parts(tone)), contrast(parts(t[mode].ink), seen), contrast(parts(t[mode].quiet), seen)]
          expect([t.id, mode, name, at[0]! >= 4.5, at[1]! >= 7, at[2]! >= 3.5 || at]).toEqual([t.id, mode, name, true, true, true])
        }
  })
  test('a picture drawn anew goes on from where it was, and a card stands still', () => {
    expect(sceneSvg('cherry', 'calm', 5)).not.toBe(sceneSvg('cherry', 'calm', 9))
    expect(sceneCard('cherry', 'dark', THEMES[0]!.dark, '#b23a63').svg).not.toContain('animation:')
  })
})
