// Ghost Kitchen website: one recipe shared by the sketch (in the frame), the
// spinning 3D oven, the colours of the page, and the cartoons scattered in
// the margins. Layout is in website.css; the dot alphabet and cartoons come
// from glyphs.js (loaded first, shared with the sketch).

import { createFoldOven, colourways } from './fold-oven.js'

// same places, same order, as the sketch's loadRecipe()
const recipeSources = [
  'https://raw.githubusercontent.com/stenstenstensten/recipeRepository/main/ghost-kitchen/',
  'recipes/',
]

// ---------- helpers ----------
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

// the sketch's steady pseudo-random number from a seed
function hash01(n) {
  const x = Math.sin(n * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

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

// a rectangle with one corner cut off (the sketch's getChamferedRectPoints())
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

// ---------- recipe ----------
async function loadRecipe() {
  const want = new URLSearchParams(location.search).get('recipe')
  for (const base of recipeSources) {
    try {
      const list = await (await fetch(base + 'index.json', { cache: 'no-store' })).json()
      const file = want && list.includes(want + '.json') ? want + '.json' : list[Math.floor(Math.random() * list.length)]
      const recipe = await (await fetch(base + file, { cache: 'no-store' })).json()
      recipe.name = file.replace(/\.json$/, '')
      return recipe
    } catch (e) {
      // not there (yet): try the next source
    }
  }
  return null
}

// ---------- the dot alphabet ----------
// a letter in the dot alphabet into an <svg>; seed gives each letter its own chamfers and shades
function drawDotLetter(svg, ch, cw, seed = 999, pad = 0.55) {
  const glyph = pixelFont[ch]
  const rows = glyph.length, cols = glyph[0].length
  // pad: space round the letter inside its cell, in dots
  svg.setAttribute('viewBox', `${-pad} ${-pad} ${cols + pad * 2} ${rows + pad * 2}`)
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet')
  let out = ''
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (glyph[r][c] !== '1') continue
      // white, each dot faintly tinted, as the sketch's text box drop cap
      const n = seed * 100 + r * cols + c
      const col = [cw.main[0], clamp((hash01(n) - 0.5) * 30, 0, 100), clamp(100 + (hash01(n + 7) - 0.5) * 30, 0, 100)]
      const pts = chamferedPts(c + 0.5, r + 0.5, 1, 1, Math.floor(hash01(n + 3) * 4), 0.25 + hash01(n + 5) * 0.3)
      out += `<polygon points="${pts.map((p) => p.join(',')).join(' ')}" fill="${css(col)}"/>`
    }
  }
  svg.innerHTML = out
}

// ---------- the words fill the room left ----------
function fitWords() {
  const p = document.getElementById('words')
  const text = document.querySelector('.text')
  // wide layout: the words share their box with the oven; otherwise the
  // paragraph is its own box
  const box = getComputedStyle(text).display === 'contents' ? p : text
  let lo = 5, hi = 60
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2
    p.style.fontSize = mid + 'px'
    if (box.scrollHeight <= box.clientHeight + 1) lo = mid
    else hi = mid
  }
  p.style.fontSize = lo + 'px'
}

// ---------- marginalia: cartoons and slugs in the gaps ----------
function drawMarginalia(recipe, cw) {
  const canvas = document.getElementById('marginalia')
  // shrink first, so an old (bigger) canvas doesn't stretch the page it measures
  canvas.style.width = canvas.style.height = '0px'
  const W = document.documentElement.scrollWidth
  const H = document.documentElement.scrollHeight
  const dpr = window.devicePixelRatio || 1
  canvas.width = W * dpr
  canvas.height = H * dpr
  canvas.style.width = W + 'px'
  canvas.style.height = H + 'px'
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, W, H)

  const b = parseFloat(getComputedStyle(document.querySelector('.page')).paddingTop)
  const rand = seeded([...recipe.name].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7))
  const R = (a, z) => a + rand() * (z - a)

  // everything that must stay clear, in page coordinates
  const sy = window.scrollY, sx = window.scrollX
  const keepOut = ['.sketch', '.g', '.rows', '.oven', '#words'].map((s) => {
    const r = document.querySelector(s).getBoundingClientRect()
    return { x: r.left + sx, y: r.top + sy, w: r.width, h: r.height }
  })
  const placed = []
  const hits = (x, y, w, h, gap) =>
    x < 2 || y < 2 || x + w > W - 2 || y + h > H - 2 ||
    keepOut.some((k) => x < k.x + k.w + gap && x + w > k.x - gap && y < k.y + k.h + gap && y + h > k.y - gap) ||
    placed.some((k) => x < k.x + k.w + gap && x + w > k.x - gap && y < k.y + k.h + gap && y + h > k.y - gap)

  // the rough background grid, as in the sketch's dark ground: fine
  // light dashes along every grid line, crossing at the corners, each a
  // little uneven. Cleared again behind the sketch, title, oven and words.
  const g = Math.max(10, b * 0.75)
  ctx.lineCap = 'butt'
  for (const vertical of [false, true]) {
    const span = vertical ? W : H
    const run = vertical ? H : W
    for (let i = 0; i * g <= span; i++) {
      for (let j = 0; j * g <= run; j++) {
        const dash = g * R(0.3, 0.55)
        const wob = g * 0.06
        const a = j * g - dash / 2 + R(-wob, wob)
        const c = i * g + R(-wob, wob)
        ctx.strokeStyle = `rgba(255,${Math.round(R(205, 240))},${Math.round(R(205, 240))},${R(0.25, 0.6).toFixed(2)})`
        ctx.lineWidth = Math.max(1, b * R(0.04, 0.07))
        ctx.beginPath()
        if (vertical) { ctx.moveTo(c, a); ctx.lineTo(c, a + dash) }
        else { ctx.moveTo(a, c); ctx.lineTo(a + dash, c) }
        ctx.stroke()
      }
    }
  }
  const clear = b * 0.25
  for (const box of keepOut) ctx.clearRect(box.x - clear, box.y - clear, box.w + clear * 2, box.h + clear * 2)

  // slugs, as the sketch's outlines read close up: many small pills (black
  // edge, fine light ring, dark inside, an accent core), packed tight and
  // overlapping, two or three abreast, so together they make one chain;
  // and bunches of them, like grapes
  const pw = b * 0.13 // one pill's thickness
  function pill([x0, y0, x1, y1, w = pw]) {
    ctx.lineCap = 'round'
    const layers = [[w, 'rgb(0,0,0)'], [w * 0.82, 'rgba(225,225,232,0.95)'], [w * 0.66, 'rgb(10,10,12)'], [w * 0.36, css(cw.accent)]]
    for (const [wid, col] of layers) {
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
      ctx.strokeStyle = col
      ctx.lineWidth = wid
      ctx.stroke()
    }
  }
  // a chain along a path (list of points): a pill every little way, each
  // lying along the path, 'rows' of them side by side, slightly uneven
  function chainAlong(path, rows) {
    const pills = []
    const step = pw * 0.8
    for (let i = 1; i < path.length; i++) {
      const [ax, ay] = path[i - 1], [bx, by] = path[i]
      const len = Math.hypot(bx - ax, by - ay)
      const tx = (bx - ax) / len, ty = (by - ay) / len
      for (let d = 0; d < len; d += step) {
        for (let r = 0; r < rows; r++) {
          const o = (r - (rows - 1) / 2) * pw * 0.62 + R(-0.08, 0.08) * pw
          const cx = ax + tx * d - ty * o, cy = ay + ty * d + tx * o
          const ang = Math.atan2(ty, tx) + R(-0.12, 0.12)
          const h = pw * R(0.4, 0.65)
          pills.push([cx - Math.cos(ang) * h, cy - Math.sin(ang) * h, cx + Math.cos(ang) * h, cy + Math.sin(ang) * h])
        }
      }
    }
    return pills
  }
  // a wandering path from (x, y): n steps, heading a, turning gently
  function wander(x, y, a, n, turn) {
    const path = [[x, y]]
    for (let i = 0; i < n; i++) {
      a += R(-turn, turn)
      x += Math.cos(a) * pw * 1.2
      y += Math.sin(a) * pw * 1.2
      path.push([x, y])
    }
    return path
  }
  // grapes: a tight bunch of slightly bigger pills, all leaning roughly the
  // same way, drawn top to bottom so each overlaps the one above
  function grapes(x, y, n) {
    const pills = []
    const lean = R(0, Math.PI)
    const rx = pw * R(1.6, 3), ry = pw * R(1.2, 2.2)
    const w = pw * 1.15
    for (let i = 0; i < n; i++) {
      const t = R(0, Math.PI * 2), u = Math.sqrt(rand())
      const cx = x + Math.cos(t) * rx * u, cy = y + Math.sin(t) * ry * u
      const ang = lean + R(-0.35, 0.35)
      const h = w * R(0.5, 0.9)
      pills.push([cx - Math.cos(ang) * h, cy - Math.sin(ang) * h, cx + Math.cos(ang) * h, cy + Math.sin(ang) * h, w])
    }
    return pills.sort((p, q) => p[1] + p[3] - (q[1] + q[3]))
  }
  const boxOf = (pills) => {
    const xs = pills.flatMap((p) => [p[0], p[2]]), ys = pills.flatMap((p) => [p[1], p[3]])
    const pad = pw * 0.6
    const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad
    return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y }
  }
  const overlaps = (a, o) => a.x < o.x + o.w && a.x + a.w > o.x && a.y < o.y + o.h && a.y + a.h > o.y
  // draws a group of pills if it stays on the page and off every box
  function tryDraw(pills, avoidPlaced) {
    const bx = boxOf(pills)
    if (bx.x < 1 || bx.y < 1 || bx.x + bx.w > W - 1 || bx.y + bx.h > H - 1) return false
    if (keepOut.some((o) => overlaps(bx, o))) return false
    if (avoidPlaced && placed.some((o) => overlaps(bx, o))) return false
    pills.forEach(pill)
    placed.push(bx)
    return true
  }

  // 1. chains hugging the edges of things, as the outlines hug the shapes
  // in the sketch, some with a bunch of grapes growing off them
  for (const box of keepOut) {
    for (let side = 0; side < 4; side++) {
      if (rand() > 0.75) continue
      const rows = 2 + Math.floor(rand() * 2)
      const off = clear + pw * (0.6 + (rows - 1) * 0.31)
      const edge = side % 2 ? box.h : box.w
      const span = edge * R(0.3, 0.9)
      const along = (edge - span) * rand()
      let p0, p1, out
      if (side === 0) [p0, p1, out] = [[box.x + along, box.y - off], [box.x + along + span, box.y - off], [0, -1]]
      else if (side === 2) [p0, p1, out] = [[box.x + along, box.y + box.h + off], [box.x + along + span, box.y + box.h + off], [0, 1]]
      else if (side === 1) [p0, p1, out] = [[box.x + box.w + off, box.y + along], [box.x + box.w + off, box.y + along + span], [1, 0]]
      else [p0, p1, out] = [[box.x - off, box.y + along], [box.x - off, box.y + along + span], [-1, 0]]
      if (!tryDraw(chainAlong([p0, p1], rows), false)) continue
      if (rand() < 0.45) {
        const t = R(0.1, 0.9)
        const gx = p0[0] + (p1[0] - p0[0]) * t + out[0] * pw * 2.5
        const gy = p0[1] + (p1[1] - p0[1]) * t + out[1] * pw * 2.5
        tryDraw(grapes(gx, gy, 10 + Math.floor(rand() * 12)), false)
      }
    }
  }

  // 2. the recipe's cartoons, scattered in the gaps (biggest that fits)
  const names = (recipe.icons || []).filter((n) => cartoons[n])
  for (const name of names) {
    const cartoon = cartoons[name]
    const rows = cartoon.grid.length
    const cols = Math.max(...cartoon.grid.map((r) => r.length))
    for (let t = 0; t < 600; t++) {
      const s = b * R(0.55, t < 300 ? 1.6 : 0.9)
      const cell = s / Math.max(cols, rows)
      const w = cell * cols, h = cell * rows
      const x = R(0, W - w), y = R(0, H - h)
      if (hits(x, y, w, h, b * 0.15)) continue
      placed.push({ x, y, w, h })
      let seed = 0
      for (let i = 0; i < name.length; i++) seed += name.charCodeAt(i) * (i + 1)
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const key = cartoon.grid[r][c]
          if (!key || key === '.' || !cartoon.colours[key]) continue
          const n = seed * 100 + r * cols + c
          const [hh, ss, vv] = cartoon.colours[key]
          const col = [hh, clamp(ss + (hash01(n) - 0.5) * 24, 0, 100), clamp(vv + (hash01(n + 7) - 0.5) * 24, 0, 100)]
          const pts = chamferedPts(x + (c + 0.5) * cell, y + (r + 0.5) * cell, cell, cell, Math.floor(hash01(n + 3) * 4), 0.25 + hash01(n + 5) * 0.3)
          ctx.beginPath()
          pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
          ctx.closePath()
          ctx.fillStyle = css(col)
          ctx.fill()
        }
      }
      break
    }
  }

  // 3. loose chains and bunches of grapes in what's left
  for (let n = 0, t = 0; n < 40 && t < 10000; t++) {
    const x = R(0, W), y = R(0, H)
    const pills = rand() < 0.65
      ? chainAlong(wander(x, y, R(0, Math.PI * 2), 4 + Math.floor(rand() * 12), 0.3), 1 + Math.floor(rand() * 3))
      : grapes(x, y, 8 + Math.floor(rand() * 14))
    if (tryDraw(pills, true)) n++
  }
}

// ---------- start ----------
const recipe = (await loadRecipe()) || { name: 'none', icons: [] }
const cw = colourways.find((c) => c.name === recipe.colourway) || colourways[1]

const root = document.documentElement.style
root.setProperty('--bg', css(cw.bg))
root.setProperty('--line', 'rgba(255,255,255,0.75)')

document.getElementById('sketch').src = 'tower-module-dark.html' + (recipe.name !== 'none' ? '?recipe=' + encodeURIComponent(recipe.name) : '')
drawDotLetter(document.getElementById('dropcap'), 'G', cw)
// HOST / KITCHEN: every letter in the dot alphabet, one per ruled cell
document.querySelectorAll('.row span').forEach((cell, i) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  cell.replaceChildren(svg)
  drawDotLetter(svg, cell.dataset.ch, cw, i * 50 + 7, 0.9)
})
// the words' drop cap
drawDotLetter(document.getElementById('capT'), 'T', cw, 321, 0.7)
createFoldOven(document.getElementById('oven'), { colourway: cw, transparent: true, spin: true, zoom: false, distance: 3.8 })

function relayout() {
  fitWords()
  drawMarginalia(recipe, cw)
}
await document.fonts.load('200 16px "Inter"')
relayout()
let timer
// redo the fit and the margins whenever the layout settles at a new size
// (twice: once soon, once more when everything has certainly settled)
let timer2
function relayoutSoon() {
  clearTimeout(timer)
  clearTimeout(timer2)
  timer = setTimeout(relayout, 200)
  timer2 = setTimeout(relayout, 800)
}
window.addEventListener('resize', relayoutSoon)
new ResizeObserver(relayoutSoon).observe(document.querySelector('.col'))
