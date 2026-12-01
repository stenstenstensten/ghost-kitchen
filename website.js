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

  // slugs: chains of little pills, as the sketch's outlines read close up —
  // each pill black edged, a fine light ring, dark inside, an accent core —
  // laid end to end, each one overlapping the last
  const pw = b * 0.45 // pill thickness
  const pl = pw * 3 // pill length
  function pill(x0, y0, x1, y1) {
    ctx.lineCap = 'round'
    for (const [wid, col] of [[pw, 'rgb(0,0,0)'], [pw * 0.8, 'rgba(225,225,230,0.9)'], [pw * 0.62, 'rgb(12,12,14)'], [pw * 0.28, css(cw.accent)]]) {
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
      ctx.strokeStyle = col
      ctx.lineWidth = wid
      ctx.stroke()
    }
  }
  // a chain of n pills starting at (x, y) heading a, turning up to 'turn'
  // per pill; returns the pills so they can be checked before drawing
  function chain(x, y, a, n, turn) {
    const pills = []
    for (let i = 0; i < n; i++) {
      const x1 = x + Math.cos(a) * pl, y1 = y + Math.sin(a) * pl
      pills.push([x, y, x1, y1])
      x = x + Math.cos(a) * pl * 0.78
      y = y + Math.sin(a) * pl * 0.78
      a += R(-turn, turn)
    }
    return pills
  }
  const chainBox = (pills) => {
    const xs = pills.flatMap((p) => [p[0], p[2]]), ys = pills.flatMap((p) => [p[1], p[3]])
    const x = Math.min(...xs) - pw, y = Math.min(...ys) - pw
    return { x, y, w: Math.max(...xs) + pw - x, h: Math.max(...ys) + pw - y }
  }

  // 1. chains hugging the edges of things, as they hug the shapes in the sketch
  for (const box of keepOut) {
    const runs = 1 + Math.floor(rand() * 2)
    for (let r = 0; r < runs; r++) {
      const off = clear + pw * 0.6
      const side = Math.floor(rand() * 4)
      const edge = side % 2 ? box.h : box.w
      const n = Math.max(2, Math.round((edge * R(0.15, 0.45)) / (pl * 0.78)))
      const along = edge * R(0.05, 0.7)
      let x, y, a
      if (side === 0) [x, y, a] = [box.x + along, box.y - off, 0]
      else if (side === 2) [x, y, a] = [box.x + along, box.y + box.h + off, 0]
      else if (side === 1) [x, y, a] = [box.x + box.w + off, box.y + along, Math.PI / 2]
      else [x, y, a] = [box.x - off, box.y + along, Math.PI / 2]
      const pills = chain(x, y, a, n, 0.06)
      // keep a run within the page
      if (pills.some(([x0, y0, x1, y1]) => Math.min(x0, x1) < pw || Math.min(y0, y1) < pw || Math.max(x0, x1) > W - pw || Math.max(y0, y1) > H - pw)) continue
      // and clear of every box, its own included, so it never drifts onto the words
      const cb = chainBox(pills)
      if (keepOut.some((o) => cb.x < o.x + o.w && cb.x + cb.w > o.x && cb.y < o.y + o.h && cb.y + cb.h > o.y)) continue
      pills.forEach((p) => pill(...p))
      placed.push(cb)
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

  // 3. loose chains wandering in what's left
  for (let n = 0, t = 0; n < 22 && t < 6000; t++) {
    const pills = chain(R(0, W), R(0, H), R(0, Math.PI * 2), 2 + Math.floor(rand() * 4), 0.9)
    const box = chainBox(pills)
    if (hits(box.x, box.y, box.w, box.h, b * 0.15)) continue
    placed.push(box)
    pills.forEach((p) => pill(...p))
    n++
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
