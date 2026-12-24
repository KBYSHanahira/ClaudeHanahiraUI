// Run in the page (console, or a browser tool's evaluate). Returns the visible texts whose contrast
// falls short of WCAG AA, worst first. Text over a CSS background image or gradient, or inside an
// SVG, is listed with ratio null. Text over an img, video, canvas, sibling or pseudo-element, field
// values and placeholders are not judged, and a faded block with its own background reads too high:
// look at those by eye. Run it again for each theme and each state.
// With only a headless Chromium: in a copy of the page, write the result into an element once the
// page has loaded, and read it with --dump-dom.
(() => {
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  const rgba = c => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255] }
  // The page's own ground: a canvas element off the page would always answer with the light one.
  const canvas = () => { const p = document.body.appendChild(document.createElement('i')); p.style.color = 'Canvas'; const c = getComputedStyle(p).color; p.remove(); return c }
  const over = (top, under) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3]))
  const light = c => c.slice(0, 3).map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0)
  const ground = el => {
    const layers = []
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e)
      if (s.backgroundImage !== 'none') return null
      const c = rgba(s.backgroundColor)
      if (c[3]) layers.push(c)
      if (c[3] === 1) break
    }
    return layers.reverse().reduce((under, c) => over(c, under), rgba(canvas()))
  }
  const seen = new Map()
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement, text = walk.currentNode.data.trim()
    if (!text || seen.has(el) || el.closest('script,style,title,desc,:disabled') || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || !el.getClientRects().length) continue
    const s = getComputedStyle(el), size = parseFloat(s.fontSize)
    const need = size >= 24 || (size >= 18.66 && s.fontWeight >= 700) ? 3 : 4.5
    const g = el.closest('svg') ? null : ground(el)
    let ratio = null
    if (g) {
      const ink = rgba(s.color)
      for (let e = el; e; e = e.parentElement) ink[3] *= getComputedStyle(e).opacity
      const [a, b] = [light(over(ink, g)), light(g)].sort((x, y) => y - x)
      ratio = Math.round((a + 0.05) / (b + 0.05) * 100) / 100
    }
    if (ratio === null || ratio < need) seen.set(el, { text: text.slice(0, 40), ratio, need, size })
  }
  return [...seen.values()].sort((x, y) => (x.ratio ?? 99) - (y.ratio ?? 99))
})()
