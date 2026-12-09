// The band's look, SAKURA: quiet cells on the app's own ground, one petal pink, rounded forms
// (a pill for what is lit and for the agent cards), hairlines and plain sans type. Pure builders
// like chat.ts (no engine calls), drawn from its colours so every picture follows the app's
// theme (`themeStyle`).

import { EASE, HUE, INK, labelWidth, MOTION, motionStyle, themeStyle } from './chat'

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** The band's one face: the system sans, with Thai and Japanese faces ahead of the generic fallback. */
export const SANS = "ui-sans-serif,system-ui,'Noto Sans Thai','Noto Sans JP',sans-serif"
/** Figures keep a fixed width, so a changing number does not shift its neighbours. */
export const FACE = `font-family="${SANS}" style="font-variant-numeric:tabular-nums lining-nums"`

/**
 * The Detail band's metric column: a small caption, the figure large, one dim line under it.
 * A percentage gets a thin rounded meter between the figure and the line (a model's own week a
 * thinner one under it). Sized to its widest text, at least `minWidth`; `divider` draws a hairline
 * on its left edge, set on every column but the first so the cells read as separate.
 */
export const DETAIL = { height: 62, pad: 10, capFs: 11, capY: 12, fs: 20, valueY: 34, barY: 40, barH: 4, subFs: 10, subY: 57, minWidth: 84 }
export const detailColSvg = (label: string, value: string, opts: { sub?: string; percent?: number | null; color?: string; minWidth?: number; divider?: boolean; more?: { percent: number | null; color: string }[] } = {}) => {
  const D = DETAIL
  const sub = opts.sub ?? ''
  const valueW = labelWidth(value, D.fs) * 0.92
  const width = Math.ceil(Math.max(opts.minWidth ?? D.minWidth, D.pad + Math.max(labelWidth(label, D.capFs), valueW, labelWidth(sub, D.subFs)) + D.pad))
  const color = opts.color ?? HUE.petal
  const meterW = width - D.pad * 2
  const bar = (y: number, h: number, pct: number, fill: string) =>
    `<rect x="${D.pad}" y="${y}" width="${meterW}" height="${h}" rx="${h / 2}" fill="${INK.track}"/>` +
    (pct > 0 ? `<rect x="${D.pad}" y="${y}" width="${Math.max(h, +((meterW * Math.min(100, pct)) / 100).toFixed(1))}" height="${h}" rx="${h / 2}" fill="${fill}"/>` : '')
  const meter = typeof opts.percent === 'number' && Number.isFinite(opts.percent) ? bar(D.barY, D.barH, Math.max(0, opts.percent), color) : ''
  const more = (opts.more ?? [])
    .slice(0, 1)
    .map(m => bar(D.barY + D.barH + 2, 2, typeof m.percent === 'number' && Number.isFinite(m.percent) ? Math.max(0, m.percent) : 0, m.color))
    .join('')
  const body =
    (opts.divider ? `<path d="M0.5 4V${D.height - 4}" stroke="${INK.line}"/>` : '') +
    `<text x="${D.pad}" y="${D.capY}" font-family="${SANS}" font-size="${D.capFs}" fill="${INK.label}">${esc(label.toLowerCase())}</text>` +
    `<text x="${D.pad}" y="${D.valueY}" ${FACE} font-size="${D.fs}" font-weight="600" fill="${opts.color ?? INK.value}">${esc(value)}</text>` +
    meter +
    more +
    (sub ? `<text x="${D.pad}" y="${D.subY}" font-family="${SANS}" font-size="${D.subFs}" fill="${INK.label}">${esc(sub)}</text>` : '')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${D.height}" viewBox="0 0 ${width} ${D.height}">${body}${themeStyle(body)}</svg>`
  return { svg, width, height: D.height }
}

/**
 * The top line's state as separate pills a gap apart: the state (a dot and the word in its
 * colour), the plugin's version and the skills' version (each a quiet key and its value in ink; the skills' also the level in use, in mint, while the mode is on),
 * and which copy of the skills runs (tinted). Each has a hairline edge on the card's ground; the
 * dot breathes only while `working` (with `motion`). One picture, so they always sit together.
 */
/** The top line's one control size: every pill, crumb and plate on it is this tall with this type. */
export const CTRL = { height: 26, fs: 13 }
export const STATUS_PILL = { height: CTRL.height, fs: CTRL.fs, pad: 12, gap: 6 }
export const statusPillSvg = (word: string, color: string, version: string, skills: string, from: string, motion = false, level = '') => {
  const P = STATUS_PILL
  const h = P.height
  const r = (h - 1) / 2
  const edge = (x: number, w: number) => `<rect x="${x + 0.5}" y="0.5" width="${w - 1}" height="${h - 1}" rx="${r}" fill="${HUE.card}" stroke="${INK.line}"/>`
  const txt = (x: number, t: string, fill: string, weight = 400) => `<text x="${x}" y="${h / 2 + 4}" ${FACE} font-size="${P.fs}" font-weight="${weight}" fill="${fill}">${esc(t)}</text>`
  let x = 0
  let body = ''
  // The state.
  const w1 = P.pad + 12 + labelWidth(word, P.fs) + P.pad
  body += edge(x, w1) + `<circle cx="${P.pad + 3}" cy="${h / 2}" r="3" fill="${color}"${motion ? ' class="dot"' : ''}/>` + txt(P.pad + 12, word, color, 600)
  x += w1 + P.gap
  // Two key / value pills: the plugin's version and the skills'.
  // The skills' pill also names the level in use, in mint, while the mode is on.
  for (const [key, value, lit] of [['version', version, ''], ['skill', skills, level.toUpperCase()]] as const) {
    const keyW = labelWidth(key, P.fs)
    const valW = labelWidth(value, P.fs)
    const litW = lit ? 8 + labelWidth(lit, P.fs) : 0
    const w = P.pad + keyW + 6 + valW + litW + P.pad
    body += edge(x, w) + txt(x + P.pad, key, INK.detail) + txt(x + P.pad + keyW + 6, value, INK.value, 600) + (lit ? txt(x + P.pad + keyW + 6 + valW + 8, lit, HUE.mint, 700) : '')
    x += w + P.gap
  }
  // Which copy of the skills runs.
  const tagColor = from === 'SSH' ? HUE.fur : HUE.petal
  const w3 = P.pad + labelWidth(from, P.fs) + P.pad
  body += edge(x, w3) + `<rect x="${x + 0.5}" y="0.5" width="${w3 - 1}" height="${h - 1}" rx="${r}" fill="${tagColor}" fill-opacity="0.16"/>` + txt(x + P.pad, from, tagColor, 600)
  const width = Math.ceil(x + w3)
  const style = motion ? motionStyle(`@keyframes dot{50%{opacity:.35}}.dot{animation:dot ${MOTION.haloMs}ms ${EASE.inOut} infinite}`) : ''
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}" viewBox="0 0 ${width} ${h}">${body}${style}${themeStyle(body)}</svg>`, width, height: h }
}

/**
 * One loaded skill as a small pill for the band's foot: a mint dot (it is in use) and its name in
 * quiet ink on a hairline edge, a little smaller than the top line's pills. The band wraps them.
 */
export const SKILL_PILL = { height: 20, fs: 11, pad: 9 }
export const skillPillSvg = (name: string) => {
  const P = SKILL_PILL
  const w = Math.ceil(P.pad + 10 + labelWidth(name, P.fs) + P.pad)
  const h = P.height
  const body =
    `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${(h - 1) / 2}" fill="${HUE.card}" stroke="${INK.line}"/>` +
    `<circle cx="${P.pad + 2}" cy="${h / 2}" r="2" fill="${HUE.mint}"/>` +
    `<text x="${P.pad + 10}" y="${h / 2 + 3.8}" font-family="${SANS}" font-size="${P.fs}" fill="${INK.label}">${esc(name)}</text>`
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}${themeStyle(body)}</svg>`, width: w, height: h }
}
