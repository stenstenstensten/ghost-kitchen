// Ghost Kitchen: the essay as a 4:5 Instagram post, on one canvas so it can
// be saved as a video. The website's look: Inter Extra Light capitals,
// justified, sized to fill the room, every line in a row of the rough grid;
// the first letter dropped in the dot alphabet, and two lines in small dot
// letters. Animated: the grid fades in, the words appear one by one (the
// dot letters building up dot by dot), and the dots shimmer gently.
// Dot alphabet from glyphs.js (pixelFont).

import { colourways } from './fold-oven.js'

const W = 1080, H = 1350
const canvas = document.getElementById('post')
const ctx = canvas.getContext('2d')

const q = new URLSearchParams(location.search)
const cw = colourways.find((c) => c.name.toLowerCase() === (q.get('colour') || 'cobalt').toLowerCase()) || colourways[1]

// the essay: plain words and, marked dot, the bits in the dot alphabet
const spans = [
  { text: 'he joy of coding evaporated in 2025. But why? Shouldn’t an artist enjoy using a powerful tool to execute ideas quicker, better, in more elegant lines of javascript? I guess I wasn’t an artist. Code art was a puzzle, a game, a story, a complicated narrative constructed of rules and exceptions, relations and reactions (a recipe). Every day men are shouting:' },
  { text: 'I ASKED C TO SOLVE THIS PUZZLE.', dot: true },
  { text: 'The game becomes completing and shipping, as by design. I am at a loss. I write a lot. I go for long walks. I train my agents.' },
  { text: 'I COOK AND I PICKLE AND I BAKE.', dot: true },
  { text: 'But I am at a loss. What’s left is the insouciance to say: Who cares, I’m just going to make a tea-towel. Here is my tea-towel and recipe workflow for 12 dishes. A schmata for a fold-up oven in the ghost kitchen.' },
]
const capLetter = 'T'

// ---------- helpers (as website.js) ----------
function hsbToRgb(h, s, v) {
  s /= 100
  v /= 100
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255].map(Math.round)
}
const css = (hsb, a = 1) => `rgba(${hsbToRgb(...hsb).join(',')},${a})`
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const hash01 = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x) }
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function chamferedPts(cx, cy, w, h, corner, frac) {
  const hw = w / 2, hh = h / 2, c = frac * Math.min(w, h)
  const corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]]
  const pts = []
  for (let i = 0; i < 4; i++) {
    const [x, y] = corners[i]
    if (i === corner) {
      const prev = corners[(i + 3) % 4], next = corners[(i + 1) % 4]
      pts.push([x + Math.sign(prev[0] - x) * c, y + Math.sign(prev[1] - y) * c])
      pts.push([x + Math.sign(next[0] - x) * c, y + Math.sign(next[1] - y) * c])
    } else pts.push([x, y])
  }
  return pts.map(([x, y]) => [cx + x, cy + y])
}
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3))

// ---------- the type ----------
// Inter's measurements, in ems: capitals 0.727 tall; on a 1.32 line the
// baseline sits 1.024 down (as the website's drop cap uses)
const LINE = 1.32, BASE = 1.024, CAPH = 0.727, TRACK = 0.06
let fs = 30 // font size, found by fit()
const font = () => `200 ${fs}px Inter`

function setFont() {
  ctx.font = font()
  ctx.letterSpacing = `${TRACK * fs}px`
}
// one small dot letter: its dots ([col, row]) and size
function dotGlyph(ch, h) {
  if (ch === '.') return { cols: 1, rows: 1, d: h / 4, dots: [[0, 0]], baselineDot: true }
  const g = pixelFont[ch]
  if (!g) return null
  const d = h / g.length
  const dots = []
  g.forEach((row, r) => [...row].forEach((v, c) => v === '1' && dots.push([c, r])))
  return { cols: g[0].length, rows: g.length, d, dots }
}
function wordWidth(tok) {
  if (!tok.dot) return ctx.measureText(tok.str).width
  const h = CAPH * fs, gap = 0.1 * fs
  let w = 0
  ;[...tok.str].forEach((ch, i) => {
    const g = dotGlyph(ch, h)
    w += (g ? g.cols * g.d : ctx.measureText(ch).width) + (i ? gap : 0)
  })
  return w
}

// the words, each a token, in order
const tokens = []
spans.forEach((s) => s.text.split(' ').forEach((str) => tokens.push({ str: s.dot ? str : str.toUpperCase(), dot: !!s.dot })))

// lay the words out at the current font size into a box `boxW` wide;
// the first three lines step in for the drop cap
function layout(boxW) {
  setFont()
  const g = LINE * fs
  const capH = 2 * g + CAPH * fs
  const capW = (capH * pixelFont[capLetter][0].length) / pixelFont[capLetter].length
  const indent = capW + 0.45 * fs
  const space = ctx.measureText(' ').width
  const lines = []
  let line = [], w = 0
  const room = (n) => boxW - (n < 3 ? indent : 0)
  for (const tok of tokens) {
    tok.w = wordWidth(tok)
    const add = (line.length ? space : 0) + tok.w
    if (line.length && w + add > room(lines.length)) {
      lines.push(line)
      line = [tok]
      w = tok.w
    } else {
      line.push(tok)
      w += add
    }
  }
  if (line.length) lines.push(line)
  return { lines, g, capH, capW, indent, space }
}

// the biggest size at which the words fit a box with a two-row margin of
// grid all round
let L, box
function fit() {
  let lo = 10, hi = 60
  for (let i = 0; i < 20; i++) {
    fs = (lo + hi) / 2
    const g = LINE * fs
    const m = 2 * g
    const l = layout(W - 2 * m)
    if (l.lines.length * g <= H - 2 * m) lo = fs
    else hi = fs
  }
  fs = lo
  const g = LINE * fs
  const m = 2 * g
  L = layout(W - 2 * m)
  // centre the block of lines up and down, still on the grid
  const rows = L.lines.length
  const spare = Math.floor((H - 2 * m) / g) - rows
  box = { x: m, y: m + Math.floor(spare / 2) * g, w: W - 2 * m, h: rows * g }
  place()
}

// every word's place, and when it appears
const reveal = { start: 1.4, perWord: 0.075, fade: 0.5 }
let placed = []
function place() {
  placed = []
  const { lines, g, indent, space } = L
  let k = 0
  lines.forEach((line, n) => {
    const x0 = box.x + (n < 3 ? indent : 0)
    const roomW = box.w - (n < 3 ? indent : 0)
    const used = line.reduce((a, t) => a + t.w, 0)
    const last = n === lines.length - 1
    const gap = last || line.length < 2 ? space : (roomW - used) / (line.length - 1)
    let x = x0
    const baseline = box.y + n * g + BASE * fs
    for (const tok of line) {
      placed.push({ tok, x, baseline, at: reveal.start + k * reveal.perWord, k })
      x += tok.w + gap
      k++
    }
  })
  total = reveal.start + k * reveal.perWord + reveal.fade + hold
}
const hold = 6
let total = 20

// ---------- the rough grid (as the website's) ----------
let dashes = []
function makeGrid() {
  const rand = seeded(2025)
  const R = (a, z) => a + rand() * (z - a)
  const g = L.g
  dashes = []
  for (const vertical of [false, true]) {
    const span = vertical ? W : H
    const run = vertical ? H : W
    const lineO = vertical ? box.x : box.y, runO = vertical ? box.y : box.x
    for (let i = Math.floor(-lineO / g); lineO + i * g <= span; i++) {
      for (let j = Math.floor(-runO / g); runO + j * g <= run; j++) {
        const gx = lineO + i * g, gy = runO + j * g
        // under the words, only the first row keeps its verticals
        const skip = vertical && gx > box.x + 1 && gx < box.x + box.w - 1 && gy > box.y + g * 1.5 && gy < box.y + box.h + g * 0.5
        const dash = g * R(0.3, 0.55)
        const wob = g * 0.06
        const a = runO + j * g - dash / 2 + R(-wob, wob)
        const c = lineO + i * g + R(-wob, wob)
        const colour = [255, Math.round(R(205, 240)), Math.round(R(205, 240))]
        const alpha = R(0.25, 0.6)
        const width = R(1.4, 2.4)
        const at = R(0, 1.4) // fades in some time in the first second and a half
        if (skip) continue
        dashes.push(vertical ? { x1: c, y1: a, x2: c, y2: a + dash, colour, alpha, width, at } : { x1: a, y1: c, x2: a + dash, y2: c, colour, alpha, width, at })
      }
    }
  }
}

// ---------- drawing a moment ----------
// a dot letter's dot: tinted white, shimmering a little once it's in, and
// growing in from nothing as it arrives
function drawDot(cx, cy, d, n, t, born) {
  const p = ease((t - born) / 0.3)
  if (p <= 0) return
  const shimmer = Math.sin(t * 2.2 + hash01(n + 11) * 6.28) * 9 * p
  const col = [cw.main[0], clamp((hash01(n) - 0.5) * 30, 0, 100), clamp(100 + (hash01(n + 7) - 0.5) * 30 + shimmer, 0, 100)]
  const s = d * (0.4 + 0.6 * p)
  const pts = chamferedPts(cx, cy, s, s, Math.floor(hash01(n + 3) * 4), 0.25 + hash01(n + 5) * 0.3)
  ctx.beginPath()
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
  ctx.fillStyle = css(col, p)
  ctx.fill()
}

function draw(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1
  ctx.fillStyle = css(cw.bg)
  ctx.fillRect(0, 0, W, H)

  // the grid
  ctx.lineCap = 'butt'
  for (const d of dashes) {
    const p = ease((t - d.at) / 0.5)
    if (p <= 0) continue
    ctx.strokeStyle = `rgba(${d.colour.join(',')},${(d.alpha * p).toFixed(3)})`
    ctx.lineWidth = d.width
    ctx.beginPath()
    ctx.moveTo(d.x1, d.y1)
    ctx.lineTo(d.x2, d.y2)
    ctx.stroke()
  }

  // the drop cap, from the first line's cap height to the third's baseline,
  // building up dot by dot just before the words start
  {
    const g = pixelFont[capLetter]
    const d = L.capH / g.length
    const top = box.y + BASE * fs - CAPH * fs
    g.forEach((row, r) => [...row].forEach((v, c) => {
      if (v !== '1') return
      const n = 321 * 100 + r * 3 + c
      drawDot(box.x + (c + 0.5) * d, top + (r + 0.5) * d, d, n, t, 0.7 + hash01(n + 1) * 0.6)
    }))
  }

  // the words
  setFont()
  ctx.textBaseline = 'alphabetic'
  for (const { tok, x, baseline, at, k } of placed) {
    if (t < at) continue
    if (!tok.dot) {
      const p = ease((t - at) / reveal.fade)
      ctx.fillStyle = `rgba(255,255,255,${(0.92 * p).toFixed(3)})`
      ctx.fillText(tok.str, x, baseline + (1 - p) * fs * 0.25)
      continue
    }
    // small dot letters, one dot at a time
    const h = CAPH * fs, gap = 0.1 * fs
    let cx = x
    ;[...tok.str].forEach((ch, ci) => {
      const g = dotGlyph(ch, h)
      if (!g) {
        const p = ease((t - at) / reveal.fade)
        ctx.fillStyle = `rgba(255,255,255,${(0.92 * p).toFixed(3)})`
        ctx.fillText(ch, cx, baseline)
        cx += ctx.measureText(ch).width + gap
        return
      }
      const top = g.baselineDot ? baseline - g.d : baseline - h
      g.dots.forEach(([c, r], di) => {
        const n = 500 + k * 37 + ci * 13 + di
        drawDot(cx + (c + 0.5) * g.d, top + (r + 0.5) * g.d, g.d, n, t, at + hash01(n + 2) * 0.5)
      })
      cx += g.cols * g.d + gap
    })
  }
}

// ---------- start ----------
await document.fonts.load('200 30px Inter')
fit()
makeGrid()

let start = performance.now()
let paused = false
function frame(now) {
  if (!paused) draw(((now - start) / 1000) % total)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

// for making a video of it frame by frame
window.essayPost = { draw, get total() { return total }, canvas, pause: (p) => (paused = p) }
