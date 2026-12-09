// The band's HUD look, FOUNDRY: an industrial field terminal in orange on warm black. Chamfered
// panels with a signal header line, a left rail, segmented meters over a ruler, outlined index
// numerals and corner brackets. Pure builders like chat.ts (no engine calls), drawn from its
// colours so every picture still follows the app's theme (`themeStyle`).

import { EASE, HUE, INK, MOTION, labelWidth, motionStyle, reelText, themeStyle } from './chat'
import type { Since } from './chat'
import { iconGroup } from './icons'
import type { IconName } from './icons'

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** The HUD's face: a condensed sans where the system has one, any sans where it has none. */
export const HUD_FAMILY = "Bahnschrift,'DIN Condensed','Roboto Condensed','Barlow Condensed','Arial Narrow',ui-sans-serif,system-ui,sans-serif"
export const FACE = `font-family="${HUD_FAMILY}" style="font-stretch:condensed;font-variant-numeric:tabular-nums lining-nums"`
/** The microtext's face: technical captions, a monospace. */
const MONO = "ui-monospace,'JetBrains Mono','SF Mono',Consolas,monospace"

/**
 * A caption's width in px, as a condensed face sets it in capitals with `ls` px of tracking.
 * Captions are pinned to this width (`textLength`), so a system with no condensed face draws
 * them squeezed to it: the same narrow look, and never past its slab or cell.
 */
export const capWidth = (text: string, fs: number, ls = 0) =>
  Math.ceil(
    [...text].reduce((w, ch) => {
      const em = ch === ' ' ? 0.26 : /[.,:;·'|!ilI1/]/.test(ch) ? 0.3 : /[%MW≈—]/.test(ch) ? 0.72 : ch.charCodeAt(0) > 0x2000 ? 0.9 : 0.54
      return w + fs * em + ls
    }, 0),
  )

/** A caption: capitals, tracked, pinned to `capWidth`. `anchor` 'end' sets it to end at `x`. */
export const cap = (x: number, y: number, text: string, fs: number, fill: string, opts: { ls?: number; bold?: boolean; anchor?: 'end'; extra?: string } = {}) => {
  const t = text.toUpperCase()
  const w = capWidth(t, fs, opts.ls ?? 0)
  return `<text x="${opts.anchor === 'end' ? x - w : x}" y="${y}" ${FACE} font-size="${fs}"${opts.bold ? ' font-weight="700"' : ''} fill="${fill}" textLength="${w}" lengthAdjust="spacingAndGlyphs"${opts.extra ?? ''}>${esc(t)}</text>`
}

/** Microtext's width in px: a monospace at `fs` with `ls` px of tracking. */
const microWidth = (text: string, fs = 7, ls = 1) => +([...text].length * (fs * 0.6 + ls)).toFixed(1)
/** Microtext: a tiny technical caption in a monospace, tracked and pinned to `microWidth`. */
const micro = (x: number, y: number, text: string, fill: string, opts: { fs?: number; ls?: number; anchor?: 'end' | 'middle'; extra?: string } = {}) => {
  const fs = opts.fs ?? 7
  const w = microWidth(text, fs, opts.ls ?? 1)
  const at = opts.anchor === 'end' ? x - w : opts.anchor === 'middle' ? x - w / 2 : x
  return `<text x="${+at.toFixed(1)}" y="${y}" font-family="${MONO}" font-size="${fs}" fill="${fill}" textLength="${w}" lengthAdjust="spacingAndGlyphs"${opts.extra ?? ''}>${esc(text)}</text>`
}

/** The brand mark: a diamond (a square on its point), `size` px across, centred on (`cx`, `cy`). */
const diamond = (cx: number, cy: number, size: number, fill: string) => {
  const r = size / 2
  return `<path d="M${cx} ${cy - r}L${cx + r} ${cy}L${cx} ${cy + r}L${cx - r} ${cy}Z" fill="${fill}"/>`
}

// A cheap deterministic hash in [0, 1): the same arc draws the same every time, so a redraw
// with nothing changed sends the same picture.
const jitter = (seed: number, k: number) => {
  let h = (seed * 374761393 + k * 668265263) >>> 0
  h = ((h ^ (h >>> 13)) * 1274126177) >>> 0
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** A chip of the top line: its height, its text, its chamfer (`lean`) and the room inside its ends. */
export const HUD_CHIP = { height: 20, fs: 11, lean: 5, pad: 9, baseline: 14 }

/** A chip's outline: its top-right and bottom-left corners cut `c` px at 45°, on the half pixel. */
const chipShape = (width: number, h: number, c: number = HUD_CHIP.lean) => `M0.5 0.5H${width - c - 0.5}L${width - 0.5} ${c + 0.5}V${h - 0.5}H${c + 0.5}L0.5 ${h - c - 0.5}Z`
/** An outline chip's corner ticks: short L marks on its two square corners. */
const cornerTicks = (width: number, h: number, color: string) =>
  `<path d="M0.5 4.5V0.5H4.5M${width - 4.5} ${h - 0.5}H${width - 0.5}V${h - 4.5}" fill="none" stroke="${color}" stroke-width="1.2"/>`

/**
 * A chip for the top line, chamfered at two corners: `fill` paints it solid in `color` with dark
 * text and a square mark (a state: working, success, error); otherwise a hairline outline with
 * corner ticks, or with `plain` no shape at all. `icon` stands before the label, or in its place
 * where the label is empty (the clock). `value` follows the label in ink and rolls to each new
 * one. `pad` sets the room inside its ends (HUD_CHIP.pad unless given). `minWidth` holds it as
 * wide as another state's. With `motion` it comes in once and its mark blinks (a loop: its
 * source holds while it works).
 */
export const hudChipSvg = (opts: { label: string; color: string; icon?: IconName; pad?: number; value?: string; fill?: boolean; plain?: boolean; minWidth?: number; motion?: boolean; reel?: Since<string> | string | null; tint?: string }) => {
  const H = HUD_CHIP
  const h = H.height
  const pad = opts.pad ?? H.pad
  const label = opts.label.toUpperCase()
  const mark = opts.fill ? 9 : 0
  const iconX = H.lean + pad + mark
  const iconW = opts.icon ? 12 + (label ? 5 : 0) : 0
  const x = iconX + iconW
  const labelW = label ? capWidth(label, H.fs, 1.2) : 0
  const valueW = opts.value ? 5 + labelWidth(opts.value, H.fs + 1) : 0
  const natural = Math.ceil(x + labelW + valueW + pad + H.lean)
  const width = Math.max(natural, Math.round(opts.minWidth ?? 0))
  // `tint` colours an outline chip whole (its edge, corner ticks and words): the version chip says which copy it is.
  const ink = opts.fill ? HUE.card : opts.tint ?? (opts.plain ? INK.detail : INK.label)
  const shape = opts.plain
    ? ''
    : `<path d="${chipShape(width, h)}" ` +
      (opts.fill ? `fill="${opts.color}"/>` : `fill="none" stroke="${opts.tint ?? INK.detail}" stroke-opacity="0.75"/>` + cornerTicks(width, h, opts.tint ?? INK.label))
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${h}" width="${width}" height="${h}">` +
    (opts.motion ? '<g class="chip">' : '') +
    shape +
    (mark ? `<rect x="${H.lean + pad - 1}" y="${h / 2 - 2.5}" width="5" height="5" fill="${HUE.card}"${opts.motion ? ' class="mk"' : ''}/>` : '') +
    (opts.icon ? iconGroup(opts.icon, ink, iconX, h / 2 - 6, 12) : '') +
    (label ? cap(x, H.baseline, label, H.fs, ink, { ls: 1.2, bold: opts.fill === true }) : '') +
    (opts.value ? reelText(x + labelW + 5, H.baseline + 0.3, H.fs + 1, `${FACE} font-size="${H.fs + 1}" font-weight="700" fill="${INK.value}"`, opts.value, opts.reel) : '') +
    (opts.motion ? '</g>' : '') +
    (opts.motion
      ? motionStyle(
          `@keyframes chip-in{from{opacity:0;transform:scale(.88)}}.chip{transform-origin:${width / 2}px ${h / 2}px;animation:chip-in ${MOTION.chipInMs}ms ${EASE.out} both}` +
            `@keyframes mk{50%{opacity:.25}}.mk{animation:mk ${MOTION.dotsMs}ms ${EASE.inOut} infinite}`,
        )
      : '') +
    `</svg>`
  return { svg, width, height: h, natural }
}

/** The session plate's measures: its height, text, the chamfer of its right end, its padding and its hazard tail. */
export const SLAB = { height: 22, fs: 13, lean: 6, pad: 10, mark: 7 }

/**
 * The session's name on a solid signal plate, its text knocked out dark after a ◆, the plate's
 * right end chamfered. The top line's first word.
 */
export const slabSvg = (text: string) => {
  const S = SLAB
  const w = capWidth(text.toUpperCase(), S.fs, 1)
  const plate = S.pad + S.mark + 6 + w + S.pad + S.lean
  const width = plate
  const h = S.height
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${h}" width="${width}" height="${h}">` +
    `<path d="M0 0H${plate - S.lean}L${plate} ${S.lean}V${h}H0z" fill="${HUE.signal}"/>` +
    diamond(S.pad + S.mark / 2, h / 2, S.mark, HUE.card) +
    cap(S.pad + S.mark + 6, 15.6, text, S.fs, HUE.card, { ls: 1, bold: true }) +
    `</svg>`
  return { svg, width, height: h }
}

/**
 * The telemetry rail's measures: its height, a tick every `step` px (a major one every fifth),
 * the pattern repeating every `period` px, scrolling `pxPerSec` while live, and its caption's size.
 */
export const TELEMETRY = { height: 12, step: 6, period: 240, pxPerSec: 20, fs: 7 }

/**
 * A full-width decorative telemetry rail for the band's bottom edge, drawn `width` px wide and
 * sliced (the band clips it to its room): a hairline, a ruler of ticks hanging from it (a major
 * one every fifth), a ◆ and microtext (`text`) at the left, and sparse lit signal packets like
 * data in flight. `live` with `motion`: the ruler and packets scroll left at a calm pace (one
 * repeat a loop, so the loop has no seam; well under half a tick a frame). At rest it is still and dimmer. The same inputs draw the same picture.
 */
export const telemetrySvg = (width: number, height: number = TELEMETRY.height, opts: { live?: boolean; motion?: boolean; text?: string } = {}) => {
  const T = TELEMETRY
  const w = Math.max(120, Math.round(width))
  const h = Math.max(8, Math.round(height))
  const live = opts.live === true
  const moving = live && opts.motion === true
  const f = (v: number) => +v.toFixed(2)
  const text = (opts.text ?? '').toUpperCase()
  const textX = 14
  const textW = text ? microWidth(text, T.fs, 1.2) : 0
  const from = text ? Math.ceil(textX + textW + 10) : 14
  const P = T.period
  // One period of the ruler and packets, in a tile a pattern repeats across the width (and one
  // period more for the slide): the band sends this picture on every redraw, so it stays small.
  let minor = ''
  let major = ''
  let packets = ''
  const steps = P / T.step
  for (let k = 0; k < steps; k++) {
    const x = k * T.step + 0.5
    if (k % 5 === 0) major += `M${x} 0.5V${f(h * 0.42)}`
    else minor += `M${x} 0.5V${f(h * 0.22)}`
  }
  for (let k = 0; k < steps; k++) {
    if (jitter(17, k) > 0.16) continue
    const x = k * T.step + 1.5
    const len = T.step * (1 + Math.floor(jitter(29, k) * 3)) - 2
    packets += `M${x} ${f(h - 3.5)}h${len}v2h${-len}z`
  }
  const dim = live ? 1 : 0.55
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMinYMid slice">` +
    `<defs><clipPath id="tl-c"><rect x="${from}" y="0" width="${w - from}" height="${h}"/></clipPath>` +
    `</defs>` +
    `<path d="M0 0.5H${w}" stroke="${INK.detail}" stroke-opacity="${0.5 * dim}"/>` +
    `<path d="M0 ${f(h - 0.5)}H${w}" stroke="${INK.detail}" stroke-opacity="${0.18 * dim}"/>` +
    diamond(6, h / 2 + 0.5, 6, live ? HUE.signal : INK.detail) +
    (text ? micro(textX, f(h / 2 + 3), text, INK.label, { fs: T.fs, ls: 1.2, extra: live ? '' : ' fill-opacity="0.75"' }) : '') +
    `<defs><pattern id="tl-p" patternUnits="userSpaceOnUse" x="${from - 0.5}" y="0" width="${P}" height="${h}">` +
    `<path d="${minor}" stroke="${INK.detail}" stroke-opacity="${0.55 * dim}" stroke-width="0.7"/>` +
    `<path d="${major}" stroke="${INK.label}" stroke-opacity="${0.8 * dim}" stroke-width="0.9"/>` +
    `<path d="${packets}" fill="${HUE.signal}" fill-opacity="${live ? 0.9 : 0.35}"/>` +
    `</pattern></defs>` +
    `<g clip-path="url(#tl-c)"><g${moving ? ' class="tl"' : ''}>` +
    `<rect x="${from}" y="0" width="${w - from + P}" height="${h}" fill="url(#tl-p)"/>` +
    `</g>` +
    `</g>` +
    (moving
      ? motionStyle(
          `@keyframes tl{to{transform:translateX(${-P}px)}}.tl{animation:tl ${Math.round((P / T.pxPerSec) * 1000)}ms linear infinite}`,
        )
      : '') +
    `</svg>`
  return svg
}

/**
 * The Detail band's metric column: a small tracked caption, the figure large, one dim line
 * under it, and a hairline on its left so the columns read as one strip. A percentage gets a
 * thin meter between the figure and the line. Sized to its widest text, at least `minWidth`.
 */
export const DETAIL = { height: 58, pad: 10, capFs: 10, capY: 12, fs: 20, valueY: 34, barY: 39, barH: 3, subFs: 10, subY: 53, minWidth: 84 }
export const detailColSvg = (label: string, value: string, opts: { sub?: string; percent?: number | null; color?: string; minWidth?: number; more?: { percent: number | null; color: string }[] } = {}) => {
  const D = DETAIL
  const sub = opts.sub ?? ''
  const valueW = labelWidth(value, D.fs) * 0.92
  const width = Math.ceil(Math.max(opts.minWidth ?? D.minWidth, D.pad + Math.max(labelWidth(label, D.capFs + 1), valueW, labelWidth(sub, D.subFs)) + D.pad))
  const pct = opts.percent
  const color = opts.color ?? HUE.signal
  const meterW = width - D.pad * 2
  const meter =
    typeof pct === 'number' && Number.isFinite(pct)
      ? `<rect x="${D.pad}" y="${D.barY}" width="${meterW}" height="${D.barH}" fill="${INK.track}"/>` +
        `<rect x="${D.pad}" y="${D.barY}" width="${+((meterW * Math.max(0, Math.min(100, pct))) / 100).toFixed(1)}" height="${D.barH}" fill="${color}"/>`
      : ''
  // A model's own week, as a thinner meter under the week's (named in the line under it).
  const more = (opts.more ?? [])
    .slice(0, 1)
    .map(m => {
      const p = typeof m.percent === 'number' && Number.isFinite(m.percent) ? Math.max(0, Math.min(100, m.percent)) : 0
      return `<rect x="${D.pad}" y="${D.barY + D.barH + 1}" width="${meterW}" height="2" fill="${INK.track}"/><rect x="${D.pad}" y="${D.barY + D.barH + 1}" width="${+((meterW * p) / 100).toFixed(1)}" height="2" fill="${m.color}"/>`
    })
    .join('')
  const body =
    `<path d="M0.5 4V${D.height - 4}" stroke="${INK.line}" stroke-width="1"/>` +
    `<text x="${D.pad}" y="${D.capY}" font-family="ui-sans-serif,system-ui,sans-serif" font-size="${D.capFs + 1}" fill="${INK.label}">${esc(label.toLowerCase())}</text>` +
    `<text x="${D.pad}" y="${D.valueY}" ${FACE} font-size="${D.fs}" font-weight="700" fill="${opts.color ?? INK.value}">${esc(value)}</text>` +
    meter +
    more +
    (sub ? `<text x="${D.pad}" y="${D.subY}" font-family="ui-sans-serif,system-ui,sans-serif" font-size="${D.subFs}" fill="${INK.label}">${esc(sub)}</text>` : '')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${D.height}" viewBox="0 0 ${width} ${D.height}">${body}${themeStyle(body)}</svg>`
  return { svg, width, height: D.height }
}
