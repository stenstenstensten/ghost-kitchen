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

  // slugs: the sketch's outline dashes, black / page colour / accent core
  // (as the dark version recolours them), drawn as short wandering lines
  const k = b / 14
  function slug(pts) {
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const [wid, col] of [[4 * k, 'rgb(0,0,0)'], [3 * k, css(cw.bg)], [1.4 * k, css(cw.accent)]]) {
      ctx.beginPath()
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.strokeStyle = col
      ctx.lineWidth = wid
      ctx.stroke()
    }
  }

  // 1. slugs hugging the edges of things, as they hug the shapes in the sketch
  for (const box of keepOut) {
    const runs = 1 + Math.floor(rand() * 2)
    for (let r = 0; r < runs; r++) {
      const off = b * 0.35
      const side = Math.floor(rand() * 4)
      const len = (side % 2 ? box.h : box.w) * R(0.15, 0.45)
      const along = (side % 2 ? box.h : box.w) * R(0, 1) - len / 2
      let pts
      if (side === 0) pts = [[box.x + along, box.y - off], [box.x + along + len, box.y - off]]
      else if (side === 2) pts = [[box.x + along, box.y + box.h + off], [box.x + along + len, box.y + box.h + off]]
      else if (side === 1) pts = [[box.x + box.w + off, box.y + along], [box.x + box.w + off, box.y + along + len]]
      else pts = [[box.x - off, box.y + along], [box.x - off, box.y + along + len]]
      pts = pts.map(([x, y]) => [clamp(x, b * 0.4, W - b * 0.4), clamp(y, b * 0.4, H - b * 0.4)])
      slug(pts)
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

  // 3. loose slugs wandering in what's left
  for (let n = 0, t = 0; n < 16 && t < 3000; t++) {
    const len = b * R(1.2, 3.5)
    const steps = 10
    let x = R(0, W), y = R(0, H), a = R(0, Math.PI * 2)
    const pts = [[x, y]]
    for (let i = 0; i < steps; i++) {
      a += R(-0.45, 0.45)
      x += Math.cos(a) * (len / steps)
      y += Math.sin(a) * (len / steps)
      pts.push([x, y])
    }
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
    const bx = Math.min(...xs), by = Math.min(...ys)
    const bw = Math.max(...xs) - bx, bh = Math.max(...ys) - by
    if (hits(bx, by, bw, bh, b * 0.2)) continue
    placed.push({ x: bx, y: by, w: bw, h: bh })
    slug(pts)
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
await document.fonts.load('200 16px "IBM Plex Sans"')
relayout()
let timer
window.addEventListener('resize', () => {
  clearTimeout(timer)
  timer = setTimeout(relayout, 150)
})
