// 3D fold-up oven. The cross from the sketch is a cube net: the middle row
// (grids 5, 6, 7, 8) plus grid 2 above and grid 10 below grid 6. Each of
// those six cells becomes a square face carrying the same chamfered blue
// modules as the 2D sketch (same rules as drawEdgeTower() / renderTower()
// in tower-module-portrait.js), raised as thin slabs. The faces are hinged
// and fold down around grid 6, which ends up as the lid, so the artwork
// sits on the outside of the cube.
//
// Written as a module with one function, createFoldOven(), so the combined
// page (drawing + 3D oven + interface) can drop it into any element.

import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import polygonClipping from 'https://cdn.jsdelivr.net/npm/polygon-clipping@0.15.7/+esm'

// the same colourways as darkColourways in tower-module-portrait.js
export const colourways = [
  { name: 'Electric blue', main: [222, 80, 95], bg: [225, 35, 8], accent: [35, 90, 100] },
  { name: 'Cobalt', main: [215, 85, 80], bg: [215, 40, 7], accent: [44, 85, 95] },
  { name: 'Cerulean', main: [200, 75, 90], bg: [205, 40, 8], accent: [25, 90, 100] },
  { name: 'Ultramarine', main: [230, 85, 85], bg: [232, 40, 7], accent: [45, 90, 100] },
  { name: 'Azure', main: [208, 70, 98], bg: [210, 35, 8], accent: [30, 85, 100] },
  { name: 'Prussian', main: [205, 80, 60], bg: [205, 45, 6], accent: [48, 80, 98] },
  { name: 'Royal', main: [225, 75, 75], bg: [228, 35, 7], accent: [20, 90, 100] },
  { name: 'Turquoise', main: [178, 75, 82], bg: [180, 40, 7], accent: [12, 85, 100] },
  { name: 'Teal', main: [184, 85, 62], bg: [185, 45, 6], accent: [35, 90, 100] },
  { name: 'Lagoon', main: [166, 75, 68], bg: [175, 35, 8], accent: [20, 90, 100] },
  { name: 'Emerald', main: [146, 92, 56], bg: [150, 45, 6], accent: [25, 90, 100] },
  { name: 'Burnt orange', main: [20, 90, 80], bg: [18, 45, 8], accent: [215, 85, 95] },
  { name: 'Rust', main: [12, 85, 68], bg: [12, 45, 7], accent: [205, 80, 95] },
  { name: 'Copper', main: [27, 85, 70], bg: [24, 45, 7], accent: [222, 80, 95] },
  { name: 'Saffron', main: [40, 95, 95], bg: [36, 45, 8], accent: [222, 80, 90] },
]

// ---------- settings ----------
const S = 1 // face size (one grid cell, made square)
const panelThick = 0.02 // the face plate
const levelThick = 0.014 // each level of a module stands this far proud of the one below
const holeInset = 0.15 // width of the face frame around the open centre (the shallowest edge modules)

// ---------- small helpers ----------
function seeded(seed) {
  // mulberry32: same seed, same oven
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hsbToColour(h, s, v) {
  s /= 100
  v /= 100
  const c = v * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = v - c
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return new THREE.Color().setRGB(r + m, g + m, b + m, THREE.SRGBColorSpace)
}

// ---------- the 2D modules (ported from tower-module-portrait.js) ----------
// Every shape comes out as { pts: [[x, y], ...] in the cell's own 2D coords
// (centre 0,0, y down), level, kind: 'blue' | 'gap', shade }.

function makeFaceShapes(cell, rand) {
  const R = (a, b) => a + rand() * (b - a)
  const shapes = []
  let towerIndex = 0

  // the 4 or 5 corners of a rectangle with one corner cut off
  function chamferedPts(w, h, corner, frac) {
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
    return pts
  }

  // one module: 4 chamfered rectangles, blue / gap / blue / gap, each
  // centred on the top edge of the one below, plus a gap-coloured one on
  // the base's right edge — as renderTower()
  function tower(baseCx, baseCy, w, h, rot) {
    const cos = Math.cos(rot), sin = Math.sin(rot)
    const place = (pts, ox, oy) =>
      pts.map(([x, y]) => {
        const lx = x + ox, ly = y + oy
        return [baseCx + lx * cos - ly * sin, baseCy + lx * sin + ly * cos]
      })
    const towerShade = [R(-0.1, 0.1), R(-0.1, 0.1)]
    let cy = 0, cw = w, ch = h
    for (let level = 0; level < 4; level++) {
      const pts = chamferedPts(cw, ch, Math.floor(rand() * 4), R(0.1, 0.6))
      const blue = level % 2 === 0
      const shade = level === 0 ? towerShade : [towerShade[0] + R(-0.2, 0.2), towerShade[1] + R(-0.2, 0.2)]
      shapes.push({ pts: place(pts, 0, cy), level, kind: blue ? 'blue' : 'gap', shade, towerIndex })
      if (level < 3) {
        cy -= ch / 2
        cw = w * R(0.1, 0.6)
        ch = h * R(0.1, 0.6)
      }
    }
    const extra = chamferedPts(w * R(0.1, 0.6), h * R(0.1, 0.6), Math.floor(rand() * 4), R(0.1, 0.6))
    shapes.push({ pts: place(extra, w / 2, 0), level: 1, kind: 'gap', shade: [0, 0], towerIndex })
    towerIndex++
  }

  // modules along one edge of the cell, growing inward — as drawEdgeTower()
  function edgeTowers(side, scale = 1) {
    const sizeLength = S * scale
    const mode = Math.floor(rand() * 3)
    let widths
    if (mode === 0) widths = [R(sizeLength * 0.4, sizeLength)]
    else if (mode === 1) widths = [sizeLength / 3, sizeLength / 3, sizeLength / 3]
    else widths = [0, 0, 0].map(() => R(sizeLength / 9, sizeLength / 3))
    const n = widths.length
    for (let i = 0; i < n; i++) {
      const w = widths[i]
      const h = S * R(0.15, 0.3) * scale
      const along = n === 1 ? 0 : -S / 2 + (S / n) * (i + 0.5)
      if (side === 'bottom') tower(along, S / 2 - h / 2, w, h, 0)
      else if (side === 'top') tower(along, -S / 2 + h / 2, w, h, Math.PI)
      else if (side === 'left') tower(-S / 2 + h / 2, along, w, h, Math.PI / 2)
      else tower(S / 2 - h / 2, along, w, h, -Math.PI / 2)
    }
  }

  // anchored at a point, facing 'rot' — as drawAnchoredTower()
  function anchored(ax, ay, w, h, rot) {
    tower(ax + (h / 2) * Math.sin(rot), ay - (h / 2) * Math.cos(rot), w, h, rot)
  }

  if (cell === 'flap-top' || cell === 'flap-bottom') {
    // a flap: the sketch's tab module (drawModuleTabs()), its base edge on
    // the hinge (y = 0), growing outward beyond the face
    const w = S * 0.35, h = S * 0.3
    if (cell === 'flap-top') tower(0, -h / 2, w, h, 0)
    else tower(0, h / 2, w, h, Math.PI)
  } else if (cell === 2) {
    // grid 2: 4 modules facing out from the centre, plus half-size edge modules
    anchored(0, 0, S * 0.35, S * 0.3, 0)
    anchored(0, 0, S * 0.35, S * 0.3, Math.PI)
    anchored(0, 0, S * 0.35, S * 0.3, -Math.PI / 2)
    anchored(0, 0, S * 0.35, S * 0.3, Math.PI / 2)
    for (const side of ['top', 'left', 'right']) edgeTowers(side, 0.5)
  } else {
    for (const side of ['top', 'bottom', 'left', 'right']) edgeTowers(side)
  }
  return shapes
}

// ---------- 3D ----------

// 2D points (x, y down) -> a three.js shape; laid flat (see layFlat) 2D y becomes 3D z
const toShape = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, -y)))
function layFlat(mesh, y) {
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = y
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

// the cut-out look, drawn flat like a vector drawing (no lighting or
// shading): each face is one sheet of blue with the dark pieces cut out as
// holes, not stacked on top. The modules are worked out as exact outlines,
// in the sketch's drawing order: each blue piece keeps only the part that no
// later piece (blue or dark) covers, and the dark pieces are simply holes.

const ring = (pts) => pts.map(([x, y]) => [x, y])
function visibleParts(shapes) {
  // from the last piece drawn back to the first, keeping what's covered so far
  const parts = []
  let cover = []
  for (let i = shapes.length - 1; i >= 0; i--) {
    const poly = [ring(shapes[i].pts)]
    try {
      if (shapes[i].kind !== 'gap') {
        const vis = cover.length ? polygonClipping.difference(poly, cover) : [poly]
        if (vis.length) parts.push({ shape: shapes[i], polys: vis })
      }
      cover = cover.length ? polygonClipping.union(cover, poly) : [poly]
    } catch (e) {
      // a rare sliver the clipper can't handle: leave it out
    }
  }
  return parts.reverse()
}

function partColour(sh, mats) {
  if (mats.line) return mats.paper
  if (sh.colour) return sh.colour
  const [m0, m1, m2] = mats.main
  return hsbToColour(m0, Math.min(100, Math.max(0, m1 * (1 + sh.shade[0]))), Math.min(100, Math.max(0, m2 * (1 + sh.shade[1]))))
}

const polyShape = ([outer, ...holes]) => {
  const sh = toShape(outer.slice(0, -1))
  for (const hole of holes) sh.holes.push(new THREE.Path(hole.slice(0, -1).map(([x, y]) => new THREE.Vector2(x, -y))))
  return sh
}

// Stitching, as in the sketch: short parallel dashes laddered across the
// narrow gaps between a face's pieces, each dash square across the line
// from one piece to the other. The gaps are the face's empty space; from
// the middle of each piece edge a line is run straight across it, and where
// it reaches another piece (not the face's edge) close enough, that's a
// crossing. The longest crossings get a ladder, spread out, a few a face.
function stitches(islands, lift) {
  const h = S / 2, on = (v) => Math.abs(Math.abs(v) - h) < 1e-4
  const square = [[[-h, -h], [h, -h], [h, h], [-h, h], [-h, -h]]]
  let free = []
  try { free = polygonClipping.difference(square, islands) } catch (e) { return [] }
  const found = []
  for (const poly of free) {
    const edges = []
    for (const r of poly) for (let i = 0; i < r.length - 1; i++) {
      const [ax, ay] = r[i], [bx, by] = r[i + 1]
      edges.push([ax, ay, bx, by, (on(ax) && on(bx) && ax === bx) || (on(ay) && on(by) && ay === by)])
    }
    const inside = (x, y) => {
      let n = 0
      for (const [ax, ay, bx, by] of edges) if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) n++
      return n % 2 === 1
    }
    edges.forEach(([ax, ay, bx, by, rim], i) => {
      const len = Math.hypot(bx - ax, by - ay)
      if (rim || len < 0.03) return
      const mx = (ax + bx) / 2, my = (ay + by) / 2
      for (const sgn of [-1, 1]) {
        const nx = (-(by - ay) / len) * sgn, ny = ((bx - ax) / len) * sgn
        if (!inside(mx + nx * 0.004, my + ny * 0.004)) continue
        let hit = Infinity, hitRim = false
        edges.forEach(([cx, cy, dx, dy, r2], j) => {
          if (j === i) return
          const ex = dx - cx, ey = dy - cy
          const den = nx * ey - ny * ex
          if (Math.abs(den) < 1e-9) return
          const t = ((cx - mx) * ey - (cy - my) * ex) / den
          const u = ((cx - mx) * ny - (cy - my) * nx) / den
          if (t > 1e-4 && u >= 0 && u <= 1 && t < hit) { hit = t; hitRim = r2 }
        })
        if (!hitRim && hit >= 0.1 && hit <= 0.3) found.push([hit, [mx, my], [mx + nx * hit, my + ny * hit]])
      }
    })
  }
  // the longest ladders first, none too near another
  found.sort((a, b) => b[0] - a[0])
  const kept = []
  for (const f of found) {
    const cx = (f[1][0] + f[2][0]) / 2, cy = (f[1][1] + f[2][1]) / 2
    if (kept.every((k) => Math.hypot(k.cx - cx, k.cy - cy) > 0.16)) kept.push({ f, cx, cy })
    if (kept.length === 6) break
  }
  const segs = []
  for (const { f: [gap, P, Q] } of kept) {
    const ux = (Q[0] - P[0]) / gap, uy = (Q[1] - P[1]) / gap
    const half = 0.026, step = 0.044, edge = 0.02
    const count = Math.max(1, Math.floor((gap - 2 * edge) / step) + 1)
    const start = (gap - (count - 1) * step) / 2
    for (let k = 0; k < count; k++) {
      const cx = P[0] + ux * (start + k * step), cy = P[1] + uy * (start + k * step)
      segs.push(cx - uy * half, lift, cy + ux * half, cx + uy * half, lift, cy - ux * half)
    }
  }
  return segs
}

// adds the visible parts of shapes to parent, completely flat: each part
// in its own flat colour at height lift, no thickness, no light or shade,
// and one fine outline round the sheet as a whole. clip: trim the sheet to
// the face's square, so nothing pokes into the neighbouring faces.
function addSheet(parent, shapes, mats, lift = 0, clip = false) {
  const square = [[[-S / 2, -S / 2], [S / 2, -S / 2], [S / 2, S / 2], [-S / 2, S / 2], [-S / 2, -S / 2]]]
  let all = []
  const pieceLines = []
  for (const part of visibleParts(shapes)) {
    let polys = part.polys
    try {
      if (clip) polys = polygonClipping.intersection(polys, square)
      all = all.length ? polygonClipping.union(all, polys) : polys
    } catch (e) {}
    if (!polys.length) continue
    if (mats.line) { for (const poly of polys) pieceLines.push(...poly); continue }
    // the line look: every piece drawn round in black, so the modules read
    // as line work; the sheets sit a hair behind their lines
    if (mats.line) for (const poly of polys) pieceLines.push(...poly)
    const off = mats.line ? 2 : -1
    const cap = new THREE.MeshBasicMaterial({ color: partColour(part.shape, mats), polygonOffset: true, polygonOffsetFactor: off, polygonOffsetUnits: off })
    for (const poly of polys) {
      const geo = new THREE.ShapeGeometry(polyShape(poly))
      // the front in the part's own colour, the back (seen from inside the
      // oven, or through its holes) in one plain flat blue
      for (const m of [cap, mats.back]) {
        const mesh = new THREE.Mesh(geo, m)
        mesh.rotation.x = -Math.PI / 2
        mesh.position.y = lift
        parent.add(mesh)
      }
    }
  }
  // no thickness: just a fine flat outline round the sheet's cut edges, so
  // a face seen edge-on still shows as a line
  // the stitches across the gaps between a face's pieces
  if (clip && mats.stitchPen) {
    const st = stitches(all, lift)
    if (st.length) parent.add(new LineSegments2(new LineSegmentsGeometry().setPositions(st), mats.stitchPen))
  }
  if (mats.line) {
    const segs = (rings) => {
      const out = []
      for (const r of rings) for (let i = 0; i < r.length - 1; i++) out.push(r[i][0], lift, r[i][1], r[i + 1][0], lift, r[i + 1][1])
      return out
    }
    // each sheet has a little thickness, going inwards: a white solid,
    // its edge drawn top and bottom, with a short line down at each corner
    const T = mats.thick
    for (const poly of all) {
      const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(polyShape(poly), { depth: T, bevelEnabled: false }), mats.solid)
      mesh.rotation.x = -Math.PI / 2
      mesh.position.y = lift - T
      parent.add(mesh)
    }
    // every edge of every piece, front and back, and a line down the
    // thickness at each corner: all in one thin pen
    const down = (pts) => pts.map((v, i) => (i % 3 === 1 ? v - T : v))
    const corners = []
    for (const r of pieceLines) for (let i = 0; i < r.length - 1; i++) corners.push(r[i][0], lift, r[i][1], r[i][0], lift - T, r[i][1])
    const top = segs(pieceLines)
    const pts = [...top, ...down(top), ...corners]
    if (pts.length) parent.add(new LineSegments2(new LineSegmentsGeometry().setPositions(pts), mats.pen))
  }
  if (!mats.line) for (const poly of all) {
    for (const r of poly) {
      const pts = r.map(([x, y]) => new THREE.Vector3(x, lift + 0.0005, y))
      parent.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mats.outline))
    }
  }
}

// the oven door: one of the cross's faces (grid 10) left partly unfolded,
// swung this far open on its own fold line, to hint at the fold-up
const doorOpen = 30 // degrees

function buildCutoutFace(shapes, mats, clip) {
  const face = new THREE.Group()
  addSheet(face, shapes, mats, 0, clip)
  return face
}

// hot plates: the sketch's baubles (renderRazorNotchTower): 7 notched
// rectangles, each centred on the first and nudged a little up, down, left
// or right, alternating the bauble's own colours with cut-away gaps
const baublePalettes = [
  [[0, 100, 45], [0, 55, 65], [0, 35, 85]], // red
  [[30, 70, 45], [30, 55, 65], [30, 35, 85]], // orange
  [[5, 60, 40], [5, 50, 60], [5, 30, 82]],
  [[160, 55, 40], [160, 45, 60], [160, 28, 85]], // teal
  [[270, 55, 40], [270, 40, 62], [270, 25, 85]], // purple
  [[325, 60, 45], [325, 45, 68], [325, 28, 90]], // pink
  [[15, 65, 42], [15, 50, 63], [15, 32, 87]], // rust
  [[60, 55, 45], [60, 42, 68], [60, 25, 88]], // olive
  [[130, 55, 40], [130, 42, 62], [130, 25, 85]], // leaf green
  [[350, 60, 45], [350, 45, 66], [350, 28, 90]], // crimson
]
function notchPts(w, h) {
  const hw = w / 2, hh = h / 2, n = Math.min(w, h) * 0.15
  return [[-hw + n, -hh], [hw - n, -hh], [hw - n, -hh + n], [hw, -hh + n], [hw, hh - n], [hw - n, hh - n],
    [hw - n, hh], [-hw + n, hh], [-hw + n, hh - n], [-hw, hh - n], [-hw, -hh + n], [-hw + n, -hh + n]]
}
function baubleShapes(cx, cy, w, h, palette, rand) {
  const R = (a, b) => a + rand() * (b - a)
  const shapes = []
  let ox = 0, oy = 0, cw = w, ch = h
  for (let level = 0; level < 7; level++) {
    const pts = notchPts(cw, ch).map(([x, y]) => [cx + ox + x, cy + oy + y])
    if (level % 2 === 1) shapes.push({ pts, kind: 'gap' })
    else shapes.push({ pts, colour: hsbToColour(...palette[(level / 2) % 3]) })
    cw = w * R(0.1, 0.6)
    ch = h * R(0.1, 0.6)
    const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rand() * 4)]
    const mag = R(0, w * 0.25)
    ox = dx * mag
    oy = dy * mag
  }
  return shapes
}
function buildHotPlates(rand, mats) {
  const plates = new THREE.Group()
  const picks = [...baublePalettes.keys()].sort(() => rand() - 0.5).slice(0, 4)
  const spots = [[-1, -1], [1, -1], [-1, 1], [1, 1]]
  spots.forEach(([sx, sy], i) => {
    const w = S * (0.17 + rand() * 0.06), h = w * (0.85 + rand() * 0.3)
    const cx = sx * S * 0.2, cy = sy * S * 0.2
    addSheet(plates, baubleShapes(cx, cy, w, h, baublePalettes[picks[i]], rand), mats, 0.004)
  })
  return plates
}

function buildFace(cell, rand, mats) {
  const shapes = makeFaceShapes(cell, rand)
  if (mats.cutout) return buildCutoutFace(shapes, mats, typeof cell !== 'string')
  const face = new THREE.Group()
  const isFlap = typeof cell === 'string'

  // the face plate: a square frame with its centre open, so you can see
  // into the oven. A flap's plate is just its base shape.
  let plate
  if (isFlap) plate = toShape(shapes[0].pts)
  else {
    const h = S / 2, i = S / 2 - holeInset
    plate = toShape([[-h, -h], [h, -h], [h, h], [-h, h]])
    plate.holes.push(new THREE.Path([[-i, -i], [-i, i], [i, i], [i, -i]].map(([x, y]) => new THREE.Vector2(x, -y))))
  }
  const panel = layFlat(new THREE.Mesh(new THREE.ExtrudeGeometry(plate, { depth: panelThick, bevelEnabled: false }), mats.panel), -panelThick)
  face.add(panel)
  face.userData.panel = panel

  for (const sh of shapes) {
    const geo = new THREE.ExtrudeGeometry(toShape(sh.pts), { depth: levelThick, bevelEnabled: false })
    let mat
    if (sh.kind === 'blue') {
      const [m0, m1, m2] = mats.main
      const c = hsbToColour(m0, Math.min(100, Math.max(0, m1 * (1 + sh.shade[0]))), Math.min(100, Math.max(0, m2 * (1 + sh.shade[1]))))
      mat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, metalness: 0 })
    } else mat = mats.gap
    // a hair of extra height per module so overlapping modules never flicker
    face.add(layFlat(new THREE.Mesh(geo, mat), sh.level * levelThick + sh.towerIndex * 0.0004))
  }
  return face
}

// hinge: a pivot on the shared edge, the face pushed out beyond it
// the oven rack: a wire shelf like a real one, a square frame with wires
// running from the door to the back and a bar across underneath, every
// wire a thin solid with its edges drawn. Built level, centred on 0.
// solid little parts (boxes, discs) with their edges drawn in pen
const box = (sx, sy, sz, x, y, z, ry = 0) => ({ geo: new THREE.BoxGeometry(sx, sy, sz), pos: [x, y, z], ry })
// a chamfered square, like the oven's pieces, w across with corners cut by c
const chamfer = (w, c) => {
  const h = w / 2
  return [[-h + c, -h], [h - c, -h], [h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c]]
}
const shapeOf = (pts, hole) => {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))
  if (hole) sh.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y)).reverse()))
  return sh
}
// a flat shape stood up as a solid h tall, its bottom at height y (upwards
// is -y, the oven being built upside down)
const prism = (shape, h, x, y, z) => ({ geo: new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }), pos: [x, y, z], rx: Math.PI / 2 })
function solidParts(parts, solid, pen) {
  const g = new THREE.Group()
  const edges = []
  const v = new THREE.Vector3()
  for (const { geo, pos, rx, ry } of parts) {
    const m = new THREE.Mesh(geo, solid)
    m.position.set(...pos)
    m.rotation.set(rx || 0, ry || 0, 0)
    m.updateMatrix()
    g.add(m)
    const e = new THREE.EdgesGeometry(geo, 30).attributes.position
    for (let i = 0; i < e.count; i++) {
      v.fromBufferAttribute(e, i).applyMatrix4(m.matrix)
      edges.push(v.x, v.y, v.z)
    }
  }
  g.add(new LineSegments2(new LineSegmentsGeometry().setPositions(edges), pen))
  return g
}

function buildRack(solid, pen) {
  const w = S - 0.07 // just inside the walls
  const f = 0.018 // the frame's thickness
  const bars = []
  for (const sgn of [-1, 1]) {
    bars.push(box(w, f, f, 0, 0, sgn * (w - f) / 2)) // front and back
    bars.push(box(f, f, w - 2 * f, sgn * (w - f) / 2, 0, 0)) // the sides
  }
  const n = 11
  for (let i = 1; i < n; i++) bars.push(box(0.008, 0.008, w - f, -w / 2 + (w * i) / n, 0, 0)) // the wires
  bars.push(box(w - f, 0.011, 0.011, 0, -0.009, 0)) // across the middle, underneath
  return solidParts(bars, solid, pen)
}

// The finishing touches, as on a real cooker. In the oven's own
// coordinates (built upside down: y = -S is the top, outside is -y; the
// door is at z = +S/2).
// Pots and pans for the hot plates, abstract, out of the oven's chamfered
// shapes: open ones with a wall and a floor, or lidded with a knob; long
// handles pointing out over the side, little lugs on the big pots.
function buildPot(kind, cx, cz, solid, pen) {
  const sx = Math.sign(cx) || 1
  const y0 = -S - 0.005 // sitting on the plate
  const k = {
    stock: { w: 0.21, h: 0.17, lid: false, lugs: true, handle: 0 },
    lidded: { w: 0.2, h: 0.12, lid: true, lugs: true, handle: 0 },
    sauce: { w: 0.17, h: 0.1, lid: false, lugs: false, handle: 0.22 },
    fry: { w: 0.24, h: 0.035, lid: false, lugs: false, handle: 0.26 },
  }[kind]
  const c = k.w * 0.24, wall = 0.012
  const parts = [
    prism(shapeOf(chamfer(k.w, c)), 0.014, cx, y0, cz), // the floor
    prism(shapeOf(chamfer(k.w, c), chamfer(k.w - 2 * wall, c * 0.8)), k.h - 0.002, cx, y0 - 0.002, cz), // the wall
  ]
  const top = y0 - k.h
  if (k.lid) {
    parts.push(prism(shapeOf(chamfer(k.w + 0.016, c)), 0.014, cx, top - 0.001, cz))
    parts.push(box(0.05, 0.025, 0.05, cx, top - 0.015 - 0.0125, cz))
  }
  if (k.lugs) for (const s of [-1, 1]) parts.push(box(0.035, 0.018, 0.07, cx + s * (k.w / 2 + 0.014), top + 0.03, cz))
  if (k.handle) {
    const L = k.handle
    parts.push(box(L, 0.018, 0.026, cx + sx * (k.w / 2 + L / 2 - 0.004), kind === 'fry' ? top + 0.012 : top + 0.025, cz))
  }
  return solidParts(parts, solid, pen)
}
// five knobs in a row along the front of the top: a disc with a grip
function buildKnobs(solid, pen) {
  const parts = []
  const turns = [0.4, -0.7, 0, 1.1, -0.3]
  turns.forEach((ry, i) => {
    const x = -0.3 + i * 0.15, z = 0.445
    parts.push({ geo: new THREE.CylinderGeometry(0.034, 0.034, 0.014, 10), pos: [x, -S - 0.007, z] })
    parts.push(box(0.058, 0.022, 0.016, x, -S - 0.025, z, ry))
  })
  return solidParts(parts, solid, pen)
}
// a bar handle across the top of the door, on two stand-offs. In the
// door's own coordinates (outside is +y, the free edge at z = +S/2).
function buildHandle(solid, pen) {
  const z = S / 2 - 0.1, out = 0.055
  return solidParts([
    box(0.56, 0.026, 0.026, 0, out, z),
    box(0.022, out, 0.022, -0.25, out / 2, z),
    box(0.022, out, 0.022, 0.25, out / 2, z),
  ], solid, pen)
}

function hinged(face, at, out) {
  const pivot = new THREE.Group()
  pivot.position.set(...at)
  face.position.set(...out)
  pivot.add(face)
  return pivot
}

export function createFoldOven(container, options = {}) {
  let colourway = options.colourway || colourways[1]
  let seed = options.seed ?? Math.floor(Math.random() * 1e9)

  // options: look ('line' = an architectural drawing: white sheets drawn
  // round in black on white), transparent (no background, for sitting on a page), spin
  // (turns slowly by itself), zoom (false stops scroll/pinch zooming),
  // distance (camera distance; smaller = the oven fills more of the frame)
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !!options.transparent })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = !(options.cutout ?? true) // the flat look has no shading
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(35, 1, 0.2, 60) // near kept well off 0 for depth precision (lines on sheets)
  camera.position.set(2.6, 1.8, 3.6).setLength(options.distance ?? 4.8).add(new THREE.Vector3(0, 0.5, 0))

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.target.set(0, 0.5, 0)
  controls.enableDamping = true
  controls.minDistance = 1.5
  controls.maxDistance = 12
  controls.maxPolarAngle = Math.PI // no ground any more, so it can be turned to see underneath
  controls.enableZoom = options.zoom ?? true
  controls.enablePan = false
  controls.autoRotate = !!options.spin
  controls.autoRotateSpeed = 1.2

  scene.add(new THREE.HemisphereLight(0xffffff, 0x223044, 1.2))
  const sun = new THREE.DirectionalLight(0xffffff, 2.2)
  sun.position.set(3, 6, 2.5)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: 0.5, far: 20 })
  sun.shadow.bias = -0.0005
  scene.add(sun)
  // a softer light from below, so the underside isn't lost in shadow
  const under = new THREE.DirectionalLight(0xffffff, 1.1)
  under.position.set(-2, -5, -1.5)
  scene.add(under)


  let oven = null
  let pivots = null
  let fold = options.fold ?? 1 // shown already folded
  // cutout (default): flat blue sheets with the dark pieces cut away; false = the stacked slabs
  const cutout = options.cutout ?? true
  let showPanels = options.panels ?? !cutout
  let flapAngle = options.flapAngle ?? -90 // degrees: -90 = folded in (default), 0 = straight out, + = bent outward
  let flapPivots = []
  let doorFlapPivots = []
  let doorAngle = doorOpen // degrees the door stands open (0 = shut)
  let spin = 0 // turn about the upright axis, radians
  let rack = null
  let extraParts = []
  let extras = options.extras ?? 1 // 0 = none yet, 1 = all on

  // the line look's pen, sized to the picture so a big video frame gets
  // proportionally the same line (about 1.3 pixels on a 1080 wide frame)
  let penMats = [0.0012].map((k) => {
    const m = new LineMaterial({ color: 0x000000, linewidth: 1 })
    m.userData.k = k
    return m
  })
  const buf = new THREE.Vector2()
  scene.onBeforeRender = (r) => {
    r.getDrawingBufferSize(buf)
    for (const m of penMats) {
      m.resolution.copy(buf)
      m.linewidth = Math.max(1, buf.x * m.userData.k)
    }
  }

  function build() {
    if (oven) {
      scene.remove(oven)
      oven.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
        for (const m of [o.material || []].flat()) if (!penMats.includes(m)) m.dispose()
      })
    }
    for (const part of [rack, ...extraParts]) part?.traverse((o) => { if (o.geometry) o.geometry.dispose() })
    const bg = colourway.bg
    const line = options.look === 'line'
    scene.background = options.transparent ? null : line ? new THREE.Color(0xffffff) : hsbToColour(bg[0], bg[1], bg[2] * 0.7)
    // the pens: the sheets' own first; the stitches' bolder one, black on
    // the line look, a pale blue on blue (they cross dark holes); the moving
    // parts' added below
    penMats = penMats.slice(0, 1)
    const stitchPen = new LineMaterial({ color: line ? 0x000000 : hsbToColour(colourway.main[0], colourway.main[1] * 0.45, 96), linewidth: 1 })
    stitchPen.userData.k = 0.0026
    penMats.push(stitchPen)
    const mats = {
      stitchPen,
      main: colourway.main,
      panel: new THREE.MeshStandardMaterial({ color: hsbToColour(bg[0], bg[1], bg[2] * 1.6), roughness: 0.85 }),
      gap: new THREE.MeshStandardMaterial({ color: hsbToColour(bg[0], bg[1], bg[2]), roughness: 0.85 }),
      cutout,
      line,
      paper: new THREE.Color(0xffffff),
      pen: penMats[0],
      thick: 0.01, // the sheets' thickness (a face is 1 across)
      // pushed well behind its own pen lines, so seen square on the lines
      // don't flicker in and out of the white
      solid: new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 24 }),
      // the cut edges of every sheet: one darker flat blue
      back: new THREE.MeshBasicMaterial({ color: line ? 0xffffff : hsbToColour(colourway.main[0], Math.min(100, colourway.main[1] * 1.05), colourway.main[2] * 0.62), side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: line ? 1 : -1, polygonOffsetUnits: line ? 1 : -1 }),
      outline: new THREE.LineBasicMaterial({ color: line ? 0x111111 : hsbToColour(colourway.main[0], Math.min(100, colourway.main[1] * 1.1), colourway.main[2] * 0.72) }),
    }

    const rand = seeded(seed)
    const f = {}
    for (const cell of [6, 2, 5, 7, 8, 10]) f[cell] = buildFace(cell, rand, mats)

    oven = new THREE.Group()
    oven.add(f[6]) // the crossing: the lid once folded
    const p5_ = hinged(f[5], [-S / 2, 0, 0], [-S / 2, 0, 0])
    const p7 = hinged(f[7], [S / 2, 0, 0], [S / 2, 0, 0])
    const p8 = hinged(f[8], [S / 2, 0, 0], [S / 2, 0, 0])
    f[7].add(p8) // grid 8 hangs off grid 7: it ends up as the floor
    const p2 = hinged(f[2], [0, 0, -S / 2], [0, 0, -S / 2])
    const p10 = hinged(f[10], [0, 0, S / 2], [0, 0, S / 2])
    oven.add(p5_, p7, p2, p10)
    pivots = { p5: p5_, p7, p8, p2, p10 }

    // TEST: flaps, as the sketch's tabs — on grids 5 and 7, one on each of
    // the edges that run along the cross's arm, sticking out past the cube
    // On the door side they're on the door instead: one on each of its side
    // edges, folded in at right angles, so they'd slot inside the side walls
    // (grids 5 and 7) if the door were shut.
    flapPivots = []
    doorFlapPivots = []
    // hinged a hair inside the edge, so once folded in a flap sits just
    // inside the neighbouring face instead of in the same plane (flicker)
    const e = S / 2 - 0.012
    // and a hair below the face, so lying flat its overlap with the face
    // isn't in the same plane either (the flicker as it unfolds)
    const under = -0.003
    for (const cell of [5, 7]) {
      for (const side of ['top', 'bottom']) {
        const flap = buildFace('flap-' + side, rand, mats)
        if (side === 'bottom' && cutout) {
          // on the door's edge next to this wall: -x for grid 5, +x for grid 7
          const dir = cell === 5 ? -1 : 1
          const turned = new THREE.Group() // the flap's hinge turned to run along the door's side
          turned.add(flap)
          flap.rotation.y = Math.PI // 'bottom' flaps grow towards +z; turn them to grow towards -z first
          turned.rotation.y = -dir * Math.PI / 2 // now growing out past the door's side edge
          const pivot = new THREE.Group()
          pivot.position.set(dir * e, under, 0)
          pivot.userData.dir = dir // folded in at right angles by setFlapAngle()
          pivot.add(turned)
          f[10].add(pivot)
          doorFlapPivots.push(pivot)
          continue
        }
        const pivot = hinged(flap, [0, 0, side === 'top' ? -e : e], [0, 0, 0])
        pivot.position.y = under
        pivot.userData.side = side
        f[cell].add(pivot)
        flapPivots.push(pivot)
      }
    }

    // the four hot plates on the lid (their own random numbers, so adding
    // them leaves the rest of the oven as it was)
    if (cutout) f[8].add(buildHotPlates(seeded(seed + 1), mats))

    // the rack, halfway up inside (the inside of the cube is below the
    // middle face here, since the oven is built upside down and flipped)
    // each moving part gets its own pen and solid, so it can fade in alone
    const partMats = () => {
      const pen = new LineMaterial({ color: line ? 0x000000 : mats.outline.color, linewidth: 1, transparent: true })
      pen.userData.k = 0.0012
      penMats.push(pen)
      const solid = new THREE.MeshBasicMaterial({ color: line ? 0xffffff : partColour({ shade: [0, 0.15] }, mats), transparent: true, polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 24 })
      return [solid, pen]
    }
    rack = cutout ? buildRack(...partMats()) : null

    // the handle, knobs and pan support, which drop on once it's folded:
    // each with where it ends up, and which way is out from there
    extraParts = []
    if (cutout) {
      const add = (part, parent, dir, how = {}) => {
        part.userData.home = part.position.clone()
        part.userData.dir = dir
        part.userData.parent = parent
        part.userData.dist = how.dist ?? 0.3
        part.userData.fall = !!how.fall
        extraParts.push(part)
      }
      add(buildKnobs(...partMats()), oven, new THREE.Vector3(0, -1, 0), { dist: 3.2, fall: true })
      add(buildHandle(...partMats()), f[10], new THREE.Vector3(0, 1, 0))
      // then the pots and pans fall out of the sky onto the plates, one
      // after another, in an order of their own
      const potMats = partMats()
      const kinds = ['stock', 'lidded', 'sauce', 'fry']
      const potRand = seeded(seed + 2)
      kinds.sort(() => potRand() - 0.5)
      ;[[-0.2, -0.2], [0.2, 0.2], [0.2, -0.2], [-0.2, 0.2]].forEach(([cx, cz], i) => {
        add(buildPot(kinds[i], cx, cz, ...potMats), oven, new THREE.Vector3(0, -1, 0), { dist: 3.2, fall: true })
      })
    }

    // stood on its head, so the door hinges at the bottom and grid 8 (the
    // floor of the net) is the top, carrying the hot plates
    if (cutout) oven.rotation.z = Math.PI
    oven.rotation.y = spin

    scene.add(oven)
    setPanels(showPanels)
    setFlapAngle(flapAngle)
    setFold(fold)
    setExtras(extras)
  }

  // t from 0 to 1: the knobs fall from the sky, the handle comes in from a
  // little way out, fading in; then the pots and pans fall from the sky
  // (from behind the border), speeding up as they drop
  function setExtras(t) {
    extras = t
    const n = extraParts.length
    extraParts.forEach((part, i) => {
      const len = part.userData.fall ? 0.22 : 0.3
      const p = Math.min(1, Math.max(0, (t - (i / Math.max(1, n - 1)) * (1 - len)) / len))
      const k = part.userData.fall ? 1 - p * p : 1 - p * p * (3 - 2 * p)
      const parent = part.userData.parent
      if (p > 0 && part.parent !== parent) parent.add(part)
      if (p === 0 && part.parent) part.parent.remove(part)
      part.position.copy(part.userData.home).addScaledVector(part.userData.dir, part.userData.dist * k)
      const fade = part.userData.fall ? 1 : Math.min(1, p * 2)
      part.children.forEach((c) => (c.material.opacity = fade))
    })
  }

  function setFold(t) {
    // t: 0 = flat cross, 1 = closed cube. Eased so the fold settles gently.
    fold = Math.min(1, Math.max(0, t))
    const a = (Math.PI / 2) * fold
    pivots.p5.rotation.z = a
    pivots.p7.rotation.z = -a
    // grid 8 starts folding a little later, so the lid closes last
    pivots.p8.rotation.z = -(Math.PI / 2) * Math.min(1, Math.max(0, fold * 1.25 - 0.25))
    pivots.p2.rotation.x = -a
    pivots.p10.rotation.x = a - (cutout ? (doorAngle * Math.PI) / 180 * fold : 0) // the door, left open
    // the rack lowers in from above once the walls are mostly up, fading in
    // as it comes, and is in place before the lid closes over it
    if (rack) {
      const p = Math.min(1, Math.max(0, (fold - 0.5) / 0.35))
      const k = p * p * (3 - 2 * p)
      if (p > 0 && !rack.parent) oven.add(rack)
      if (p === 0 && rack.parent) oven.remove(rack)
      rack.position.y = -S / 2 - 0.9 * (1 - k)
      const fade = Math.min(1, p * 2.5)
      rack.children.forEach((c) => (c.material.opacity = fade))
    }
    // lift as the walls hang down, so the cube always stands on the plinth
    oven.position.y = cutout ? panelThick + 0.001 : panelThick + S * Math.sin(a) + 0.001
  }

  function setPanels(on) {
    showPanels = on
    oven.traverse((o) => {
      if (o.userData.panel) o.userData.panel.visible = on
    })
  }

  function setFlapAngle(deg) {
    flapAngle = deg
    const a = (deg * Math.PI) / 180
    for (const p of flapPivots) p.rotation.x = p.userData.side === 'top' ? a : -a
    for (const p of doorFlapPivots) p.rotation.z = p.userData.dir * a
  }

  let target = null // animateTo() still works if the combined page wants to unfold it

  function resize() {
    const w = container.clientWidth, h = container.clientHeight
    renderer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(container)
  resize()

  const listeners = []
  renderer.setAnimationLoop(() => {
    if (target !== null) {
      const next = fold + Math.sign(target - fold) * 0.012
      if (Math.abs(target - fold) <= 0.012) {
        setFold(target)
        target = null
      } else setFold(next)
      listeners.forEach((fn) => fn(fold))
    }
    controls.update()
    renderer.render(scene, camera)
  })

  build()

  return {
    setFold(t) {
      target = null
      setFold(t)
    },
    animateTo(t) {
      target = t
    },
    onFold(fn) {
      listeners.push(fn)
    },
    setPanels,
    setFlapAngle,
    setExtras,
    // the door: degrees open (0 = shut; the default is doorOpen)
    setDoor(deg) {
      doorAngle = deg
      setFold(fold)
    },
    // turn the whole oven about its upright axis (radians)
    setSpin(rad) {
      spin = rad
      oven.rotation.y = rad
    },
    camera,
    controls,
    scene,
    renderer,
    setColourway(cw) {
      colourway = cw
      build()
    },
    newSeed() {
      seed = Math.floor(Math.random() * 1e9)
      build()
    },
    get fold() {
      return fold
    },
  }
}
