// What every scene is drawn with: the types of a scene and the few shapes of SVG they all share.

/** Numbers that look strewn and are the same each time. */
export const strew = (seed: number) => {
  let s = seed
  return (from: number, to: number) => {
    s = (s * 16807) % 2147483647
    return Math.round((from + ((s % 10007) / 10007) * (to - from)) * 10) / 10
  }
}
export const times = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i))

export type Pen = {
  /** An endless movement: its keyframes, how long one round takes, and where in it this one stands. */
  move: (name: string, secs: number, phase?: number, how?: string) => string
  /** What falls, flies or floats over the scene; a person can have it left out. */
  loose: (body: string) => string
}
/** A scene's colours in one mode, by name. */
export type Tones = Record<string, string>
/** `loose` names what falls or flies in it. */
export type Scene = { loose: string; frames: string; calm: (p: Pen) => string; stir: (p: Pen) => string; crop: string; sayFrames: string; say: (t: Once) => string }
/** How one part of a message's arrival plays: its keyframes, when it starts, and what else its style sets. At rest it is unseen. */
export type Once = (name: string, delay: number, more?: string) => string

// A corner's art keeps to its corner whatever the window's shape.
export const corner = (at: string, w: number, h: number, share: number, body: string) =>
  `<svg x="${at.startsWith('xMin') ? 0 : 100 - share}%" y="${at.endsWith('YMin') ? 0 : 100 - share}%" width="${share}%" height="${share}%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${at} meet" overflow="visible">${body}</svg>`
export const sheet = (body: string) => `<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">${body}</svg>`
// One thing on its way: it stands at (x, y) when nothing moves, and the movement sets its own place in the column of x.
export const mover = (x: number, y: number, move: string, body: string) => `<g transform="translate(${x} 0)"><g transform="translate(0 ${y})" ${move}>${body}</g></g>`

export const put = (x: number, y: number, move: string, body: string) => `<g transform="translate(${x} ${y})"><g ${move}>${body}</g></g>`
