// PORTRAIT VERSION of tower-module.js. The artwork is generated exactly as
// in the landscape sketch (4x3 grid, same ovens), then rotated 90 degrees
// clockwise for display. It's generated at the window's size (turned on its
// side), so it stays responsive to any screen shape, so the cross form reads: a vertical bar of 4 cells
// with the arms on the second row. The airmail border is gone; just a plain
// white margin, the artwork and the text box.
//
// New Ghost Kitchen sketch: same grid structure as sketch.js (4x3 main grid,
// header row, far-right column), but every decorative function stripped out
// — this file draws only bare grid borders plus one new module: a 'tower'
// of 4 chamfered rectangles (black, white, black, white), each OVERLAID on
// the one below, centred on its top edge, with each overlay's width/height
// a random 0.1-0.6x fraction of that instance's own base shape.
//
// Each of the 5 target grid cells gets 4 towers, one per edge (top, bottom,
// left, right) — each anchored flush against its edge of the cell and
// rotated to grow inward, toward the cell's centre.

let cols = 4
let rows = 3
let cellW, cellH
let headerH, gridTop, gridLeft
let extraColW, bottomRowH

let strokeColour
let bgColour
let seedColour // single dark-blue seed every module's colour is a slight offset of

// every tower gets queued here instead of drawn immediately, so that once
// the whole sketch's set of towers is known, exactly 4 of them (chosen at
// random from the total) can be picked out for the colour treatment below
let towerQueue = []

// grid cells the tower instances sit in
let towerGrids = [2, 4, 5, 6, 7, 8, 10]

// EASY CONTROL — set to false to switch off the dashed-outline pass and
// every razor object, leaving just the chamfered-rectangle tower modules
let showRazorAndOutlines = true

// the razor-stack objects placed each draw(), in click order — each
// {x, y, w, h}. A snapshot of the fully-rendered artwork (see the end of
// draw()) plus this list is all the click/tap zoom system needs; it never
// re-runs the generative drawing itself. 12 total: the first batch of 7
// (outlined when they land on white) plus a second, unlined batch of 5.
let razorObjects = []
let artSnapshot = null
let crispZoom = true // false = the old soft, blurry zoom
let pageW, pageH // page (window) size — see layoutPage()
let artLW, artLH // the landscape canvas the artwork is generated on
let gridMargin // space kept around the 12-cell grid in the full view
// how big the artwork is drawn (its art area's shorter side, in px) before
// it's scaled to the screen: smaller = chunkier slugs and lines. 460 matches
// the '50% of iPhone' export
let lookSize = 460

// TEMPORARY — custom-letter test: a pangram laid over the full view, each
// letter built from the sketch's chamfered-rectangle module. false = off
let showFontTest = false
let pixelText = true // first letter of the text box in the custom dot alphabet
let showCartoons = true // each step's cartoon (named in the recipe's icons list)
// where each step's cartoon sits, taking turns: above its bauble, then below
// it (see bakeCartoon())
let cartoonPlacements = ['above', 'below']
let outlineSkipZones = [] // ellipses {x, y, rx, ry} the outline never draws inside — see bakeCartoon()
let cartoonOverride = null // when set, every cartoon part is drawn in this colour (the white knockout)
let fontTestLines = ['THE QUICK', 'BROWN FOX', 'JUMPS OVER', 'THE LAZY', 'GOOSE']

// EXPERIMENT — one dedicated 3-colour palette per razor object (index 0-11,
// matching objects 1-12), white stays the shared alternating background for
// all of them. Hand-picked hues spread around the wheel; each a dark/mid/
// light progression of that hue, echoing the old single-hue steel/paleSteel
// pair but with 3 steps and a distinct colour per object instead of 1 grey
// shared by all. Built in setup() (see below), not here — color() isn't
// available until p5 has initialised, so it can't run at top-level scope.
let razorPalettes = []

// 0 = full view; 1-7 = zoomed to that razorObjects entry. Advanced by a
// click/tap, wrapping back to 0 after the 7th object.
let focusIndex = 0

// frame styling — see renderView() / drawTextBox()
// text box font. p5 adds its own quotes, so no fallback list here. p5 1.x
// can't pick a font weight, so tower-module.html loads only the weight wanted
// (ExtraLight, 200) and the browser falls back to it
let boxFont = 'IBM Plex Sans'
let textBlue // dark blue (used by the font test grid), set in setup()
let boxFill, boxText // text box background and text colours, set in setup()
let upperCaseText = true // TRYING: all caps in the text box
let textGrid = true // TRYING: one letter per grid cell; false = stretched lines
let gridLineWeight = 0.5 // the grid's fine white lines

// the recipe shown in the step box: {title, steps: [12 strings]}. Picked
// at random from the recipe repo's ghost-kitchen/index.json, falling back to
// the local recipes/ copy when GitHub can't be reached (or offline).
// Null until loaded — the strip just shows nothing until then.
let recipe = null
let recipeSources = [
  'https://raw.githubusercontent.com/stenstenstensten/recipeRepository/main/ghost-kitchen/',
  'recipes/',
]

async function loadRecipe() {
  for (let base of recipeSources) {
    try {
      let list = await (await fetch(base + 'index.json', { cache: 'no-store' })).json()
      let file = list[floor(Math.random() * list.length)]
      recipe = await (await fetch(base + file, { cache: 'no-store' })).json()
      renderView()
      return
    } catch (e) {
      // not there (yet) — try the next source
    }
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight)
  pixelDensity(3) // supersample so the render (and the artSnapshot used for zooming) holds more real detail — isSolidPixel() accounts for this when indexing pixels[]
  colorMode(HSB, 360, 100, 100)
  rectMode(CENTER)
  //randomSeed(10); // keep the random chamfers/lean directions stable across resizes

  strokeColour = color(0, 0, 0)
  bgColour = color(0, 0, 100)
  seedColour = color(240, 75, 60) // dark indigo blue

  razorPalettes = [
    [color(0, 100, 45), color(0, 55, 65), color(0, 35, 85)], // 1: red
    [color(30, 70, 45), color(30, 55, 65), color(30, 35, 85)], // 2: orange
    [color(5, 60, 40), color(5, 50, 60), color(5, 30, 82)], // 3: green
    [color(160, 55, 40), color(160, 45, 60), color(160, 28, 85)], // 4: teal
    [color(215, 60, 45), color(215, 45, 65), color(215, 28, 88)], // 5: blue
    [color(270, 55, 40), color(270, 40, 62), color(270, 25, 85)], // 6: purple
    [color(325, 60, 45), color(325, 45, 68), color(325, 28, 90)], // 7: pink
    // 8-12: the second, unlined batch — 5 more hues interspersed with the
    // ones above so all 12 stay visually distinct
    [color(15, 65, 42), color(15, 50, 63), color(15, 32, 87)], // 8: rust
    [color(60, 55, 45), color(60, 42, 68), color(60, 25, 88)], // 9: olive/yellow
    [color(130, 55, 40), color(130, 42, 62), color(130, 25, 85)], // 10: leaf green
    [color(245, 55, 42), color(245, 42, 64), color(245, 25, 88)], // 11: indigo
    [color(350, 60, 45), color(350, 45, 66), color(350, 28, 90)], // 12: crimson
  ]

  textBlue = color(240, 80, 35)

  // TRYING: blue box with white text. To go back to white box / blue text:
  // boxFill = bgColour, boxText = textBlue
  boxFill = seedColour
  boxText = color(0, 0, 100)

  loadRecipe()
  // canvas text only uses a web font once it's loaded — redraw when it is
  document.fonts.load('200 16px "IBM Plex Sans"').then(() => renderView())
}

// ported from sketch.js's computeLayout(), extended with a matching column
// on the left (same width as the far-right one) and a row at the bottom
// (triple the header row's height). headerH + bottomRowH (3x headerH) is
// exactly cellH, so the height side reduces to cellH * (rows + 1).
function computeLayout() {
  cellH = height / (rows + 1)
  headerH = cellH / 4
  bottomRowH = headerH * 3
  extraColW = headerH // left/right side columns: same width as the header row's height
  cellW = (width - extraColW * 2) / cols
  gridTop = headerH
  gridLeft = extraColW
}

// generate on a landscape canvas sized to the art area turned on its side,
// snapshot it, then switch the canvas back to the portrait page and show
// the snapshot rotated. All the pixel sampling (outlines, open spots) runs
// on the landscape canvas, exactly as in the original sketch.
function draw() {
  // wait for the recipe, since its steps choose the cartoons drawn in
  if (!recipe) return
  layoutPage()
  let f = frameLayout()

  // size the landscape canvas so its 12-cell grid, plus a small margin
  // all round, is exactly the art area turned on its side. computeLayout()
  // makes the grid 3/4 of the canvas height (the header and bottom rows
  // take the rest) and the canvas width minus half a cell (the side
  // columns), so work back from the grid size to the canvas size
  //
  // The artwork is drawn at a fixed size (lookSize) and then scaled to fit
  // the screen, so it has the same chunky look on every screen. The outline
  // slugs and fine lines are a fixed number of pixels, so drawing smaller
  // makes them bigger relative to everything else.
  let k = lookSize / min(f.artW, f.artH)
  let aw = f.artW * k
  let ah = f.artH * k
  gridMargin = min(aw, ah) * 0.03
  let gw = ah - gridMargin * 2 // grid width, landscape
  let gh = aw - gridMargin * 2 // grid height, landscape
  artLW = round(gw + gh / 6)
  artLH = round((gh * 4) / 3)
  resizeCanvas(artLW, artLH, true)

  generateArt()

  // freeze the fully-rendered artwork so the click/tap zoom system (see
  // mouseClicked()/renderView()) can pan/scale it without ever re-running
  // the (expensive) generative drawing
  artSnapshot = get()
  colourThumbs = null // colour test: rebuild from the new artwork
  baseSnapshot = null
  if (window.DARK_MODE) applyDarkColourway()

  resizeCanvas(round(pageW), round(pageH), true)
  focusIndex = 0
  renderView()
}

// the page is the whole window, whatever its shape — the artwork is
// generated to fit it, so it always presents upright as a cross
function layoutPage() {
  pageW = windowWidth
  pageH = windowHeight
}

// the original sketch's draw(): the whole generative artwork
function generateArt() {
  computeLayout()
  background(bgColour)

  towerQueue = []
  outlineSkipZones = []

  for (let i = 0; i < towerGrids.length; i++) {
    let index = towerGrids[i]
    let row = floor((index - 1) / cols)
    let col = (index - 1) % cols
    let x = gridLeft + cellW * (col + 0.5)
    let y = gridTop + cellH * (row + 0.5)

    if (index === 2) {
      drawCenterFacingTowers(x, y, cellW, cellH)
      drawEdgeTower(x, y, cellW, cellH, 'top', 0.5)
      drawEdgeTower(x, y, cellW, cellH, 'left', 0.5)
      drawEdgeTower(x, y, cellW, cellH, 'right', 0.5)
    } else if (index === 4) {
      drawMiniGridTowers(x, y, cellW, cellH)
    } else {
      for (let side of ['top', 'bottom', 'left', 'right']) {
        drawEdgeTower(x, y, cellW, cellH, side)
      }
    }
  }

  // grid 1: a single module on its own, no edges/rotation, just centred
  let x1 = gridLeft + cellW * 0.5
  let y1 = gridTop + cellH * 0.5 + cellH * 0.2 // slightly low, so the tower's upward growth has room
  drawTower(x1, y1, cellW * 0.35, cellH * 0.3, 0)

  // grid 1: also add edge-anchored modules on its top and left edges
  // (scaled down to match grid 4's mini-grid modules)
  let y1Centre = gridTop + cellH * 0.5
  drawEdgeTower(x1, y1Centre, cellW, cellH, 'top', 0.5)
  drawEdgeTower(x1, y1Centre, cellW, cellH, 'left', 0.5)

  // grid 3: top edge
  let x3 = gridLeft + cellW * 2.5
  let y3 = gridTop + cellH * 0.5
  drawEdgeTower(x3, y3, cellW, cellH, 'top', 0.5)

  // grid 9: bottom and left edges
  let x9 = gridLeft + cellW * 0.5
  let y9 = gridTop + cellH * 2.5
  drawEdgeTower(x9, y9, cellW, cellH, 'bottom', 0.5)
  drawEdgeTower(x9, y9, cellW, cellH, 'left', 0.5)

  // grid 11: bottom edge
  let x11 = gridLeft + cellW * 2.5
  let y11 = gridTop + cellH * 2.5
  drawEdgeTower(x11, y11, cellW, cellH, 'bottom', 0.5)

  // grid 12: bottom and right edges
  let x12 = gridLeft + cellW * 3.5
  let y12 = gridTop + cellH * 2.5
  drawEdgeTower(x12, y12, cellW, cellH, 'bottom', 0.5)
  drawEdgeTower(x12, y12, cellW, cellH, 'right', 0.5)

  // grid 12: also the top two mini-grids relocated from grid 4, aligned
  // with grid 12's own top edge (same relative offset grid 4 used for its
  // top row, just against grid 12's centre instead)
  let miniW12 = cellW / 2
  let miniH12 = cellH / 2
  for (let qCol = 0; qCol < 2; qCol++) {
    let miniCx12 = x12 - cellW / 4 + qCol * (cellW / 2)
    let miniCy12 = y12 - cellH / 4
    drawMiniGridCell(miniCx12, miniCy12, miniW12, miniH12)
  }

  drawModuleTabs()

  flushTowerQueue()

  razorObjects = []

  if (showRazorAndOutlines) {
    // sampled by loadPixels() before the grid borders exist, so those thin
    // lines never register as 'solid' and disrupt the outline tracing
    drawSolidEdgeOutline()

    //drawGridStructure()

    // composition test: where future recipe elements (chicken, cabbage, stock,
    // herbs etc.) will hover — drawn last, on top of everything, as plain
    // 'hovering disc' placeholders
    //drawRecipeElementTestCircles()

    // EXPERIMENT: razor-inspired base modules for future recipe elements,
    // separate from the oven structure's chamfered-rectangle towers. 12
    // instances, each hunting for a white-or-solid uniform patch wide enough
    // to hold it (shrinking to fit if needed), restricted to the 12 main
    // grids only — not the header row, bottom strip, or left/right columns.
    // Never rotated. Any instance that lands on white gets the same
    // dashed-halo outline treatment as the tower modules, in its own
    // palette colour.
    loadPixels() // fresh snapshot — includes the outline pass drawn just above
    let whiteThreshold = 240
    // both dimensions driven off the same base (the smaller of cellW/cellH),
    // so the objects stay roughly square regardless of the screen's aspect ratio
    let razorBase = min(cellW, cellH)
    let maxRazorW = razorBase * 0.45
    let maxRazorH = razorBase * 0.45
    let minRazorW = razorBase * 0.12
    let minRazorH = razorBase * 0.12
    let mainGridBounds = {
      minX: gridLeft,
      maxX: gridLeft + cellW * cols,
      minY: gridTop,
      maxY: gridTop + cellH * rows,
    }

    for (let i = 0; i < 12; i++) {
      let spot = findOpenSpot(
        maxRazorW,
        maxRazorH,
        minRazorW,
        minRazorH,
        whiteThreshold,
        mainGridBounds,
        razorObjects,
      )
      if (!spot) continue

      // renderRazorRingTower (the circular/capsule one) is on hold — keeping
      // the function defined for later, just not in the current distribution
      renderRazorNotchTower(spot.x, spot.y, spot.w, spot.h, 0, i)
      razorObjects.push({ x: spot.x, y: spot.y, w: spot.w, h: spot.h })
      //drawRazorLabel(spot.x, spot.y, spot.w, spot.h, razorObjects.length)

      loadPixels() // refresh so we can trace this object's own edges, and so the next spot search sees it too

      if (spot.onWhite) {
        drawRazorObjectOutline(
          spot.x,
          spot.y,
          spot.w,
          spot.h,
          razorPalettes[i][0],
        )
        loadPixels() // the outline itself changed pixels — refresh again
      }

      if (showCartoons) bakeCartoon(razorObjects.length - 1, spot)
    }
  }

  noLoop()
}

// draws a step's cartoon into the artwork itself (on the landscape canvas,
// turned so it shows upright once the view is rotated), so the outline
// 'slugs' can wrap around it like everything else. Steps take turns: above
// the bauble, then below it. Each gets a white knockout round it and then
// its own traced outline.
function bakeCartoon(k, spot) {
  let name = recipe && recipe.icons ? recipe.icons[k] : null
  if (!cartoons[name]) return
  let placement = cartoonPlacements[k % cartoonPlacements.length]
  // on screen, up is the landscape canvas's -x direction
  let size = spot.h * 1.0
  let offset = spot.w / 2 + size * 0.75
  let cx = spot.x + (placement === 'above' ? -offset : offset)
  let cy = spot.y

  // white knockout: the cartoon's own shape in white, spread out a little
  // in every direction, so there's a clean gap for the outline to sit in
  // (at least wide enough for the outline, which sits 0.06 cells out)
  let d = max(size * 0.14, min(cellW, cellH) * 0.06 * 1.8)
  cartoonOverride = bgColour
  for (let a = 0; a < TWO_PI; a += QUARTER_PI) {
    drawCartoon(name, cx + cos(a) * d, cy + sin(a) * d, size, -HALF_PI)
  }
  cartoonOverride = null

  drawCartoon(name, cx, cy, size, -HALF_PI)

  // remember where it went, so the zoom can frame bauble and cartoon together
  razorObjects[k].cartoon = { x: cx, y: cy, w: size, h: size }

  // no outline inside the cartoon itself
  outlineSkipZones.push({ x: cx, y: cy, rx: size * 0.72, ry: size * 0.72 })

  loadPixels()
  drawRazorObjectOutline(cx, cy, size * 1.3, size * 1.3, color(0, 100, 100))
  // and once more on top, so no stray bit of outline sits over the picture
  drawCartoon(name, cx, cy, size, -HALF_PI)
  loadPixels()
}

// small numbered badge identifying a razor object (1-7), sat just above it
function drawRazorLabel(x, y, w, h, number) {
  let dia = min(cellW, cellH) * 0.16
  let labelY = y - h / 2 - dia * 0.7

  noStroke()
  fill(0, 0, 100)
  stroke(strokeColour)
  strokeWeight(1.5)
  circle(x, labelY, dia)

  noStroke()
  fill(0, 0, 0)
  textAlign(CENTER, CENTER)
  textSize(dia * 0.6)
  text(number, x, labelY)
}

// draws the current view: the full artwork (focusIndex 0), or a zoomed
// crop centred on razorObjects[focusIndex - 1] (1-7) — always reading from
// the cached artSnapshot, never re-running the generative drawing.
function renderView() {
  if (!artSnapshot) return
  if (window.COLOUR_TEST) return drawColourTest()

  // the artwork sits inside the frame, above the text box
  let f = frameLayout()
  background(pageBg || bgColour)

  // the snapshot is landscape; the art area is portrait. Crops are taken in
  // the snapshot's own (landscape) coordinates, so their width:height is the
  // art area's height:width
  let aspect = f.artH / f.artW

  if (focusIndex === 0) {
    // the 12-cell grid plus its margin, which was sized to fill the art
    // area exactly — anything beyond (header/side flaps) falls outside
    drawRotated(
      gridLeft - gridMargin,
      gridTop - gridMargin,
      cellW * cols + gridMargin * 2,
      cellH * rows + gridMargin * 2,
      f,
    )
  } else {
    let obj = razorObjects[focusIndex - 1]
    if (!obj) return
    // frame the bauble and its cartoon together
    if (obj.cartoon) obj = unionBox(obj, obj.cartoon)

    // crop rectangle keeps the art area's (turned) aspect ratio, so the
    // zoomed image never looks stretched, sized around the object
    let cropH = max(obj.w, obj.h) * 2.5
    let cropW = cropH * aspect
    if (cropW < obj.w * 2.5) {
      cropW = obj.w * 2.5
      cropH = cropW / aspect
    }
    cropW = min(cropW, artLW)
    cropH = min(cropH, artLH)

    let cropX = constrain(obj.x - cropW / 2, 0, artLW - cropW)
    let cropY = constrain(obj.y - cropH / 2, 0, artLH - cropH)

    // scale up without the browser's smoothing, so the zoom shows crisp
    // square pixels (rough) rather than a soft blur. How big those pixels
    // are is set by pixelDensity() in setup()
    drawingContext.imageSmoothingEnabled = !crispZoom
    drawRotated(cropX, cropY, cropW, cropH, f)
    drawingContext.imageSmoothingEnabled = true
  }

  if (recipe) drawTextBox(f)
  if (showFontTest && focusIndex === 0) drawFontTest(f)
}

// smallest centre-anchored box {x, y, w, h} holding both boxes
function unionBox(a, b) {
  let x1 = min(a.x - a.w / 2, b.x - b.w / 2)
  let x2 = max(a.x + a.w / 2, b.x + b.w / 2)
  let y1 = min(a.y - a.h / 2, b.y - b.h / 2)
  let y2 = max(a.y + a.h / 2, b.y + b.h / 2)
  return { x: (x1 + x2) / 2, y: (y1 + y2) / 2, w: x2 - x1, h: y2 - y1 }
}

// draws a crop of the landscape snapshot into the portrait art area,
// turned 90 degrees clockwise (the landscape's left edge becomes the top)
function drawRotated(sx, sy, sw, sh, f) {
  push()
  translate(f.artX + f.artW / 2, f.artY + f.artH / 2)
  rotate(HALF_PI)
  image(artSnapshot, -f.artH / 2, -f.artW / 2, f.artH, f.artW, sx, sy, sw, sh)
  pop()
}

// frame geometry shared by renderView() and the text box, on the page: a plain white margin, the text box along the bottom, and the art
// area above it. Uses the page size (not width/height), since the canvas is
// temporarily landscape while the artwork is generated.
function frameLayout() {
  let b = min(pageW, pageH) * 0.03 // white margin
  let boxH = (pageH - b * 2) * 0.1
  let boxX = b
  let boxY = pageH - b - boxH
  let boxW = pageW - b * 2
  return {
    b,
    boxX,
    boxY,
    boxW,
    boxH,
    artX: b,
    artY: b,
    artW: pageW - b * 2,
    artH: boxY - b * 1.5,
  }
}

// the softening trick used on the text box: draws
// whatever drawFn draws 5 times — in place, then nudged up, down, left and
// right by d — each at 35% opacity, so overlaps build up solid colour in the
// middle and the edges fade. xScale shrinks the sideways nudge (for text
// that's been stretched horizontally).
function softly(d, drawFn, xScale = 1) {
  let ctx = drawingContext
  let prevAlpha = ctx.globalAlpha
  ctx.globalAlpha = 0.35
  for (let [ox, oy] of [[0, 0], [0, -d], [0, d], [-d * xScale, 0], [d * xScale, 0]]) {
    push()
    translate(ox, oy)
    drawFn()
    pop()
  }
  ctx.globalAlpha = prevAlpha
}

// the text box, full width inside the border along the bottom: white band,
// then a plain blue panel, then the text — a drop cap the full height of
// the text block, then the recipe title (full view) or the zoomed object's
// step
function drawTextBox(f) {
  let isTitle = focusIndex === 0
  let body = isTitle ? recipe.title : recipe.steps[focusIndex - 1]
  if (!body) return
  if (upperCaseText) body = body.toUpperCase()

  let x = f.boxX
  let y = f.boxY
  let w = f.boxW
  let boxH = f.boxH

  let whiteBand = f.b * 0.3

  rectMode(CORNER)
  noStroke()
  fill(pageBg || bgColour)
  rect(x, y, w, boxH)
  // a plain blue panel (the white letter grid is drawn on it below)
  fill(boxFill)
  rect(x + whiteBand, y + whiteBand, w - whiteBand * 2, boxH - whiteBand * 2)
  rectMode(CENTER)

  // the letter grid fills the panel with just a small inset; stretched text
  // keeps more breathing room
  let pad = textGrid ? boxH * 0.04 : boxH * 0.16
  let left = x + whiteBand + pad
  let top = y + whiteBand + pad
  let right = x + w - whiteBand - pad
  let bottom = y + boxH - whiteBand - pad
  let innerH = bottom - top

  noStroke()
  textFont(boxFont)
  textStyle(NORMAL)

  // drop cap: cap height (~0.7 of the font size) fills the text block —
  // or, in the grid, its own cell with a small margin all round
  let capMargin = textGrid ? innerH * 0.1 : 0
  let capSize = (innerH - capMargin * 2) / 0.7
  textSize(capSize)
  textAlign(LEFT, BASELINE)
  fill(boxText)
  let textSoft = f.b * 0.04 // much smaller nudge than the panel, so it stays readable
  // the drop cap in the custom dot alphabet (see drawPixelLetter())
  let pixel = textGrid && pixelText
  let capW
  if (pixel) {
    let capH = innerH - capMargin * 2
    capW = capH * 0.75
    drawPixelLetter(body.charAt(0), left + capMargin, top + capMargin, capW, capH, 999, boxText)
  } else {
    softly(textSoft, () => text(body.charAt(0), left + capMargin, bottom - capMargin))
    capW = textWidth(body.charAt(0))
  }

  let textLeft = textGrid ? left + capW + capMargin * 2 : left + capW + pad * 0.6
  let textW = right - textLeft

  // body text: the title on one line, a step split into two balanced lines.
  // Sized so the lines' cap heights (plus the gaps between them) fill the
  // text block top to bottom, then each line stretched or squeezed
  // horizontally to run the full width of the box
  let lines = isTitle ? [body.slice(1)] : splitBalanced(body.slice(1))
  let n = lines.length

  if (textGrid) {
    drawLetterGrid(lines, left, textLeft, right, top, bottom, textSoft, false)
    return
  }

  let size = innerH / (n * 0.7 + (n - 1) * 0.35)
  let capH = size * 0.7
  textSize(size)
  for (let i = 0; i < n; i++) {
    push()
    translate(textLeft, top + capH + i * (capH + size * 0.35))
    let sx = textW / textWidth(lines[i])
    scale(sx, 1)
    // nudge divided by the stretch, so the softening is even both ways
    softly(textSoft, () => text(lines[i], 0, 0), 1 / sx)
    pop()
  }
}

// alternative to stretching the text: each line's width divided into one
// cell per character (letters and spaces), ruled with very fine white lines,
// with one unstretched letter centred in each cell. The drop cap gets its
// own full-height cell on the left.
function drawLetterGrid(lines, left, textLeft, right, top, bottom, textSoft, pixel) {
  let n = lines.length
  let rowH = (bottom - top) / n
  let size = (rowH * 0.62) / 0.7 // cap height ~62% of the row
  let capH = size * 0.7
  let textW = right - textLeft

  // fine white grid
  noFill()
  stroke(boxText)
  strokeWeight(gridLineWeight)
  rectMode(CORNER)
  rect(left, top, right - left, bottom - top)
  rectMode(CENTER)
  line(textLeft, top, textLeft, bottom) // drop cap's cell
  for (let i = 0; i < n; i++) {
    let rowTop = top + i * rowH
    if (i > 0) line(textLeft, rowTop, right, rowTop)
    let cellW = textW / lines[i].length
    for (let c = 1; c < lines[i].length; c++) {
      let cx = textLeft + c * cellW
      line(cx, rowTop, cx, rowTop + rowH)
    }
  }

  // one letter per cell, squeezed only if it's wider than its cell
  noStroke()
  fill(boxText)
  textSize(size)
  textAlign(CENTER, BASELINE)
  for (let i = 0; i < n; i++) {
    let baseline = top + i * rowH + (rowH + capH) / 2
    let cellW = textW / lines[i].length
    for (let c = 0; c < lines[i].length; c++) {
      let ch = lines[i][c]
      if (ch === ' ') continue
      if (pixel) {
        // dot letter, 3:4, with white space round it inside its cell
        let lh = rowH * 0.76
        let lw = lh * 0.75
        if (lw > cellW * 0.76) {
          lw = cellW * 0.76
          lh = lw / 0.75
        }
        let lx = textLeft + (c + 0.5) * cellW - lw / 2
        let ly = top + i * rowH + (rowH - lh) / 2
        drawPixelLetter(ch, lx, ly, lw, lh, i * 50 + c, boxText)
        continue
      }
      let sx = min(1, (cellW * 0.85) / textWidth(ch))
      push()
      translate(textLeft + (c + 0.5) * cellW, baseline)
      scale(sx, 1)
      softly(textSoft, () => text(ch, 0, 0), 1 / sx)
      pop()
    }
  }
  textAlign(LEFT, BASELINE)
}

// splits text into two lines at the space nearest its middle
function splitBalanced(str) {
  let mid = str.length / 2
  let best = -1
  for (let i = 0; i < str.length; i++) {
    if (str[i] === ' ' && (best < 0 || abs(i - mid) < abs(best - mid))) best = i
  }
  if (best < 0) return [str]
  return [str.slice(0, best), str.slice(best + 1)]
}

// click/tap cycles: full view -> object 1 -> object 2 -> ... -> object 7
// -> back to full view. touchStarted() returns false to stop the browser
// from also synthesising a mouseClicked() for the same tap — belt-and-
// braces backed by the debounce in advanceFocus(), since some environments
// fire both handlers for a single click/tap regardless.
function mouseClicked() {
  advanceFocus()
}

function touchStarted() {
  advanceFocus()
  return false
}

let lastAdvanceTime = -1000

function advanceFocus() {
  if (!artSnapshot || window.COLOUR_TEST) return

  let now = millis()
  if (now - lastAdvanceTime < 200) return // collapse duplicate click+touch firings
  lastAdvanceTime = now

  focusIndex = (focusIndex + 1) % (razorObjects.length + 1)
  renderView()
}

// one circle per grid slot in recipeTestGrids, centred in that grid (with a
// vertical nudge — see below), at 40% of the grid's (shorter) dimension —
// a stand-in for where an illustrated recipe element will eventually sit
let recipeTestGrids = [1, 3, 9, 11, 12]

function drawRecipeElementTestCircles() {
  let dia = min(cellW, cellH) * 0.4
  let shift = dia * 0.5 // 50% of the circle's height

  fill(bgColour)
  stroke(strokeColour)
  strokeWeight(2)

  for (let index of recipeTestGrids) {
    let row = floor((index - 1) / cols)
    let col = (index - 1) % cols
    let x = gridLeft + cellW * (col + 0.5)
    let y = gridTop + cellH * (row + 0.5)

    if (index === 1 || index === 3) {
      y -= shift // top row: push up, closer to the top of the grid
    } else {
      y += shift // bottom row (9, 11, 12): push down, closer to the bottom
    }

    circle(x, y, dia)
  }
}

// shared overlay skeleton: sizes are random 0.1-0.6x fractions of the base
// level's w/h, same as before. Levels no longer march upward — each stays
// centred on the base position, nudged a random amount (0 to 25% of the
// base width) in one of the 4 cardinal directions, computed fresh from
// centre each time rather than drifting cumulatively. drawShape(cx, cy, w,
// h, col) draws one level's shape; colourForLevel(level) picks its fill.
function renderOverlayTower(
  baseCx,
  baseCy,
  w,
  h,
  rot,
  levelCount,
  colourForLevel,
  drawShape,
) {
  push()
  translate(baseCx, baseCy)
  rotate(rot)

  let baseW = w
  let baseH = h
  let curCx = 0
  let curCy = 0
  let curW = w
  let curH = h

  let cardinalDirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]

  for (let level = 0; level < levelCount; level++) {
    drawShape(curCx, curCy, curW, curH, colourForLevel(level))

    if (level < levelCount - 1) {
      curW = baseW * random(0.1, 0.6)
      curH = baseH * random(0.1, 0.6)

      let [dx, dy] = random(cardinalDirs)
      let mag = random(0, baseW * 0.25)
      curCx = dx * mag
      curCy = dy * mag
    }
  }

  pop()
}

// EXPERIMENT — razor blade #1: a rounded capsule with a circular hole
// punched through the middle via erase()/noErase(), which reveals whatever
// was drawn earlier (background, or previous levels of this same stack) —
// echoing the razor's central hole. Colour alternates with white, same as
// the original chamfered-rect tower. EXPERIMENT: 7 levels now (was 5) — one
// more solid, one more white — and paletteIndex picks this object's own
// 3-colour palette from razorPalettes, cycling across the 4 solid levels.
function renderRazorRingTower(baseCx, baseCy, w, h, rot, paletteIndex) {
  let colourForLevel = razorColourForLevel(paletteIndex)
  renderOverlayTower(
    baseCx,
    baseCy,
    w,
    h,
    rot,
    7,
    colourForLevel,
    drawRazorRing,
  )
}

// white on odd levels; the 4 solid (even) levels cycle through this
// object's 3-colour palette (0, 2, 4, 6 -> palette[0, 1, 2, 0])
function razorColourForLevel(paletteIndex) {
  let palette = razorPalettes[paletteIndex % razorPalettes.length]
  return (level) => {
    if (level % 2 === 1) return color(0, 0, 100)
    let solidIndex = level / 2
    return palette[solidIndex % palette.length]
  }
}

function drawRazorRing(cx, cy, w, h, col) {
  push()
  translate(cx, cy)
  noStroke()
  fill(col)
  rect(0, 0, w, h, min(w, h) / 2)

  erase()
  circle(0, 0, min(w, h) * 0.55)
  noErase()

  pop()
}

// EXPERIMENT — razor blade #2: a rectangle with a small step-notch cut into
// each of its 4 corners (rather than one big diagonal chamfer) — echoing
// the razor outline's clipped/tabbed corners. Same 7-level / palette-per-
// object treatment as renderRazorRingTower() above.
function renderRazorNotchTower(baseCx, baseCy, w, h, rot, paletteIndex) {
  let colourForLevel = razorColourForLevel(paletteIndex)
  renderOverlayTower(
    baseCx,
    baseCy,
    w,
    h,
    rot,
    7,
    colourForLevel,
    drawRazorNotch,
  )
}

function drawRazorNotch(cx, cy, w, h, col) {
  push()
  translate(cx, cy)
  noStroke()
  fill(col)

  let pts = getRazorNotchPoints(w, h)
  beginShape()
  for (let p of pts) vertex(p[0], p[1])
  endShape(CLOSE)

  pop()
}

function getRazorNotchPoints(w, h) {
  let hw = w / 2
  let hh = h / 2
  let n = min(w, h) * 0.15 // notch size

  return [
    [-hw + n, -hh],
    [hw - n, -hh],
    [hw - n, -hh + n],
    [hw, -hh + n],
    [hw, hh - n],
    [hw - n, hh - n],
    [hw - n, hh],
    [-hw + n, hh],
    [-hw + n, hh - n],
    [-hw, hh - n],
    [-hw, -hh + n],
    [-hw + n, -hh + n],
  ]
}

// every drawTower() call above just queued itself — now that the whole
// sketch's tower list is known, every tower gets its own colour: a slight
// (10%) random offset of the single dark-blue seedColour, so the whole
// sketch reads as one consistent palette rather than a few colour accents
// against plain black.
function flushTowerQueue() {
  let n = towerQueue.length

  // 15% of all stacks (independent of colour) get the base-level edge comb
  // — see drawEdgeCombLines()
  let combCount = round(n * 0.15)
  let combIndices = new Set()
  while (combIndices.size < min(combCount, n)) {
    combIndices.add(floor(random(n)))
  }

  for (let i = 0; i < n; i++) {
    let t = towerQueue[i]
    let baseColour = randomNearColour(seedColour, 0.1)
    renderTower(
      t.baseCx,
      t.baseCy,
      t.w,
      t.h,
      t.rot,
      baseColour,
      combIndices.has(i),
    )
  }
}

// the single module used as tabs: one pair per grid (5 and 7), each pair
// straddling that grid's top and bottom edges — bottom edge on the shared
// edge, growing outward into the neighbouring grid (1/3 above, 9/11 below)
function drawModuleTabs() {
  let tabW = cellW * 0.35
  let tabH = cellH * 0.3

  for (let gridCol of [0, 2]) {
    // grid 5 (col 0) and grid 7 (col 2), both row 1
    let x = gridLeft + cellW * (gridCol + 0.5)
    let topY = gridTop + cellH * 1 // shared edge with grid 1/3 above
    let bottomY = gridTop + cellH * 2 // shared edge with grid 9/11 below

    // bottom edge of the module on the grid's top edge, growing up
    drawTower(x, topY - tabH / 2, tabW, tabH, 0)

    // top edge of the module on the grid's bottom edge, growing down
    drawTower(x, bottomY + tabH / 2, tabW, tabH, PI)
  }
}

// borders — ported structure from sketch.js, no fill/decoration — plus the
// 1-12 debug numbering on the main grid cells, same as sketch.js's drawGrid().
// Also draws the far-left column and bottom row, both outside the main
// 12-grid structure (same as the pre-existing header row / far-right column).
function drawGridStructure() {
  noFill()
  stroke(strokeColour)
  strokeWeight(1)

  for (let col = 0; col < cols; col++) {
    rect(gridLeft + cellW * (col + 0.5), headerH / 2, cellW, headerH)
  }

  let index = 1
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      let x = gridLeft + cellW * (col + 0.5)
      let y = gridTop + cellH * (row + 0.5)
      //rect(x, y, cellW, cellH);

      noStroke()
      fill(strokeColour)
      textAlign(CENTER, CENTER)
      textSize(12)
      //text(index, x, y)
      noFill()
      stroke(strokeColour)

      index++
    }
  }

  // far-right column
  let rightX = gridLeft + cellW * cols + extraColW / 2
  for (let row = 0; row < rows; row++) {
    rect(rightX, gridTop + cellH * (row + 0.5), extraColW, cellH)
  }

  // far-left column (mirrors the far-right one)
  let leftX = extraColW / 2
  for (let row = 0; row < rows; row++) {
    rect(leftX, gridTop + cellH * (row + 0.5), extraColW, cellH)
  }

  // bottom row (mirrors the header row, at 3x its height)
  let bottomY = gridTop + cellH * rows + bottomRowH / 2
  for (let col = 0; col < cols; col++) {
    rect(gridLeft + cellW * (col + 0.5), bottomY, cellW, bottomRowH)
  }
}

function windowResized() {
  redraw() // draw() re-fits the page to the window and regenerates
}

// places a tower so its flat (local bottom, anchor) edge sits at
// (anchorX, anchorY), facing in whatever direction 'rot' points it —
// the shared math behind both drawCenterFacingTowers() and
// drawQuadrantTowers() below
function drawAnchoredTower(anchorX, anchorY, w, h, rot) {
  let baseCx = anchorX + (h / 2) * sin(rot)
  let baseCy = anchorY - (h / 2) * cos(rot)
  drawTower(baseCx, baseCy, w, h, rot)
}

// grid 2's flipped test: 4 modules whose flat (anchor) edge sits at the
// grid's own centre point, each facing outward — up, down, left, right —
// instead of anchored at the cell's outer edges and growing inward
function drawCenterFacingTowers(cx, cy, cellW, cellH) {
  let wUD = cellW * 0.35
  let hUD = cellH * 0.3
  let wLR = cellH * 0.35 // axes swap once rotated 90 degrees
  let hLR = cellW * 0.3

  drawAnchoredTower(cx, cy, wUD, hUD, 0) // up
  drawAnchoredTower(cx, cy, wUD, hUD, PI) // down
  drawAnchoredTower(cx, cy, wLR, hLR, -HALF_PI) // left
  drawAnchoredTower(cx, cy, wLR, hLR, HALF_PI) // right
}

// grid 4: split into 2 mini-grids (bottom row only — the top row now sits
// at the top of grid 12 instead), each getting exactly one module per edge,
// flat edge against the outer edge, growing inward — 4 edges x 2 mini-grids
// = 8 module stacks total
function drawMiniGridTowers(cx, cy, cellW, cellH) {
  let miniW = cellW / 2
  let miniH = cellH / 2

  for (let qCol = 0; qCol < 2; qCol++) {
    let miniCx = cx - cellW / 4 + qCol * (cellW / 2)
    let miniCy = cy + cellH / 4 // bottom row only
    drawMiniGridCell(miniCx, miniCy, miniW, miniH)
  }
}

// one mini-grid's worth of modules: a single module on each of its 4 edges
// — shared by grid 4's mini-grids and grid 12's relocated top row
function drawMiniGridCell(miniCx, miniCy, miniW, miniH) {
  for (let side of ['top', 'bottom', 'left', 'right']) {
    drawSingleEdgeTower(miniCx, miniCy, miniW, miniH, side)
  }
}

// exactly one module flush against a cell's edge, growing inward — the
// single-module counterpart to drawEdgeTower()'s 1-or-3-module logic,
// reusing drawAnchoredTower()'s anchor-at-a-point math with the anchor
// placed at the edge's own midpoint
function drawSingleEdgeTower(cx, cy, cellW, cellH, side) {
  let edgeLength = side === 'left' || side === 'right' ? cellH : cellW
  let w = random(edgeLength * 0.3, edgeLength)
  let h = cellH * random(0.15, 0.3)

  if (side === 'bottom') {
    drawAnchoredTower(cx, cy + cellH / 2, w, h, 0)
  } else if (side === 'top') {
    drawAnchoredTower(cx, cy - cellH / 2, w, h, PI)
  } else if (side === 'left') {
    drawAnchoredTower(cx - cellW / 2, cy, w, h, HALF_PI)
  } else {
    // right
    drawAnchoredTower(cx + cellW / 2, cy, w, h, -HALF_PI)
  }
}

// positions and rotates a tower so its base sits flush against one edge of
// a cell's extent, growing inward — 'side' is which cell edge it's anchored
// to. The tower is always built growing in local -y; rotating the whole
// thing is what makes it face inward from whichever side it's on.
function drawEdgeTower(cx, cy, cellW, cellH, side, scale = 1) {
  // edgeLength (true, unscaled) positions/spaces modules along the real
  // edge; sizeLength is what their actual widths are drawn from — scale
  // shrinks the modules themselves without moving them off the true edge
  let edgeLength = side === 'left' || side === 'right' ? cellH : cellW
  let sizeLength = edgeLength * scale

  // one depth factor per edge (0.6-1x), shared by every module on that
  // edge — so a grid with 4 edges gets 4 independent factors
  let depthFactor = random(0.6, 1)

  // per edge, one of 3 equally likely arrangements: one partial-length
  // module, or three modules (equal or random length)
  let mode = floor(random(3))
  let widths
  if (mode === 0) {
    widths = [random(sizeLength * 0.4, sizeLength)]
  } else if (mode === 1) {
    let w3 = sizeLength / 3
    widths = [w3, w3, w3]
  } else {
    let slot = sizeLength / 3
    widths = [
      random(slot * 0.3, slot),
      random(slot * 0.3, slot),
      random(slot * 0.3, slot),
    ]
  }

  let n = widths.length
  for (let i = 0; i < n; i++) {
    let w = widths[i]
    let h = cellH * random(0.15, 0.3) * scale

    // position along the edge: centred if there's just one, otherwise
    // centred within its own 1/3 slot of the edge
    let along = n === 1 ? 0 : -edgeLength / 2 + (edgeLength / n) * (i + 0.5)

    let baseCx, baseCy, rot
    if (side === 'bottom') {
      rot = 0
      baseCx = cx + along
      baseCy = cy + cellH / 2 - h / 2
    } else if (side === 'top') {
      rot = PI
      baseCx = cx + along
      baseCy = cy - cellH / 2 + h / 2
    } else if (side === 'left') {
      rot = HALF_PI
      baseCx = cx - cellW / 2 + h / 2
      baseCy = cy + along
    } else {
      // right
      rot = -HALF_PI
      baseCx = cx + cellW / 2 - h / 2
      baseCy = cy + along
    }

    drawTower(baseCx, baseCy, w, h, rot)
  }
}

// queues a tower instead of drawing it immediately — see flushTowerQueue()
function drawTower(baseCx, baseCy, w, h, rot) {
  towerQueue.push({ baseCx, baseCy, w, h, rot })
}

// a shade of seedColour: same hue, saturation/brightness each nudged by up
// to +/- pct (clamped 0-100) — reads as the same colour, not a hue shift
function randomNearColour(seedColour, pct) {
  let h = hue(seedColour)
  let range = 100 * pct
  let s = constrain(saturation(seedColour) + random(-range, range), 0, 100)
  let b = constrain(brightness(seedColour) + random(-range, range), 0, 100)
  return color(h, s, b)
}

// the module: 4 chamfered rectangles overlaid from (baseCx, baseCy),
// alternating colour/white, each centred on the top (long) edge of the one
// below — sizes are random fractions of the base shape (0.1-0.6x its width
// and height), not a fixed half of the previous level, so overlay sizes
// and proportions vary independently of each other. rot orients the whole
// tower (base position + growth direction) as one rigid unit. Every tower
// now gets its own baseColour (a slight offset of the shared seedColour,
// picked in flushTowerQueue()) — level 0 uses that colour exactly, and
// every other even level a variation of it (still within 20%).
function renderTower(baseCx, baseCy, w, h, rot, baseColour, addEdgeComb) {
  push()
  translate(baseCx, baseCy)
  rotate(rot)

  let baseW = w
  let baseH = h
  let curCx = 0
  let curCy = 0
  let curW = w
  let curH = h

  let level0ChamferCorner, level0ChamferFrac
  let levelCount = 4

  for (let level = 0; level < levelCount; level++) {
    // white stays white; without a base colour, both black levels are
    // plain black. With one, level 0 is that colour exactly and every
    // other even level is a variation of it.
    let col
    if (level % 2 === 1) {
      col = color(0, 0, 100)
    } else if (!baseColour) {
      col = color(0, 0, 0)
    } else if (level === 0) {
      col = baseColour
    } else {
      col = randomNearColour(baseColour, 0.2)
    }
    let chamferCorner = floor(random(4))
    let chamferFrac = random(0.1, 0.6)

    if (level === 0) {
      level0ChamferCorner = chamferCorner
      level0ChamferFrac = chamferFrac
    }

    drawChamferedRect(curCx, curCy, curW, curH, col, chamferCorner, chamferFrac)

    if (level < levelCount - 1) {
      // next shape's centre lands on the midpoint of this rect's top edge —
      // curCx is unchanged since that midpoint shares the same x
      curCy = curCy - curH / 2
      curW = baseW * random(0.1, 0.6)
      curH = baseH * random(0.1, 0.6)
    }
  }

  // for 1/4 of all stacks (picked in flushTowerQueue()): a comb of
  // perpendicular tick lines around all 5 edges of the base (level 0) shape
  if (addEdgeComb) {
    let basePts = getChamferedRectPoints(
      baseW,
      baseH,
      level0ChamferCorner,
      level0ChamferFrac,
    )
    drawEdgeCombLines(basePts, cellW * 0.025, cellW * 0.025)
  }

  // test: one more overlay on the base module, centred on the edge that's
  // clockwise-next from the top edge (where the first overlay sits) — i.e.
  // the base's right edge (top -> right -> bottom -> left, clockwise).
  // Red for now so it's easy to see; meant to end up white.
  let extraW = baseW * random(0.1, 0.6)
  let extraH = baseH * random(0.1, 0.6)
  drawChamferedRect(
    baseW / 2,
    0,
    extraW,
    extraH,
    color(0, 0, 100),
    floor(random(4)),
    random(0.1, 0.6),
  )

  pop()
}

// the 4 or 5 vertices of a rectangle with exactly one corner chamfered —
// cut inward by the same distance along both edges meeting at that corner,
// that distance being chamferFrac (0.1-0.6x) of the rectangle's short edge.
// Shared by drawChamferedRect() (fill) and drawEdgeCombLines() (base outline).
function getChamferedRectPoints(w, h, chamferCorner, chamferFrac) {
  let hw = w / 2
  let hh = h / 2
  let c = chamferFrac * min(w, h)

  let corners = [
    [-hw, -hh], // top-left
    [hw, -hh], // top-right
    [hw, hh], // bottom-right
    [-hw, hh], // bottom-left
  ]

  let pts = []
  for (let i = 0; i < 4; i++) {
    if (i === chamferCorner) {
      let [x, y] = corners[i]
      let prev = corners[(i + 3) % 4]
      let next = corners[(i + 1) % 4]
      let dPrev = [Math.sign(prev[0] - x), Math.sign(prev[1] - y)]
      let dNext = [Math.sign(next[0] - x), Math.sign(next[1] - y)]
      pts.push([x + dPrev[0] * c, y + dPrev[1] * c])
      pts.push([x + dNext[0] * c, y + dNext[1] * c])
    } else {
      pts.push(corners[i])
    }
  }

  return pts
}

// a rectangle with exactly one corner chamfered — see getChamferedRectPoints()
function drawChamferedRect(cx, cy, w, h, col, chamferCorner, chamferFrac) {
  push()
  translate(cx, cy)
  noStroke()
  fill(col)

  let pts = getChamferedRectPoints(w, h, chamferCorner, chamferFrac)

  beginShape()
  for (let p of pts) vertex(p[0], p[1])
  endShape(CLOSE)

  pop()
}

// a comb of tick marks around every edge of a polygon (here, the base
// shape's 5 edges): one line per 'spacing' interval along each edge,
// starting at that edge's first vertex, each perpendicular to the edge and
// extending outward by 'extend'. Assumes pts are wound consistently (as
// getChamferedRectPoints() produces) so the (uy, -ux) normal always points
// outward regardless of which corner is chamfered.
function drawEdgeCombLines(pts, spacing, extend) {
  stroke(strokeColour)
  strokeWeight(1)

  let n = pts.length
  for (let i = 0; i < n; i++) {
    let p1 = pts[i]
    let p2 = pts[(i + 1) % n]
    let dx = p2[0] - p1[0]
    let dy = p2[1] - p1[1]
    let edgeLen = sqrt(dx * dx + dy * dy)
    if (edgeLen < 0.0001) continue

    let ux = dx / edgeLen
    let uy = dy / edgeLen
    let nx = uy // outward normal
    let ny = -ux

    for (let t = 0; t < edgeLen; t += spacing) {
      let px = p1[0] + ux * t
      let py = p1[1] + uy * t
      line(px, py, px + nx * extend, py + ny * extend)
    }
  }
}

// EXPERIMENTAL — reads the actual rendered canvas (so it automatically
// accounts for every level of every tower and all their overlaps, rather
// than re-deriving geometry) and traces a thin red line just outside every
// solid (non-white) edge, offset 0.06*cellW outward. 'Solid' means anything
// that isn't near-white — black shapes and the 4 random-coloured special
// towers alike. At each boundary sample, the offset point is only marked if
// it's still white itself — i.e. there's an actual white gap to sit in;
// tight corners/narrow gaps with no room are skipped rather than drawn into
// the neighbouring solid shape.
let compassDirs = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
]

// the per-point half of the outline trace, factored out so both the
// full-canvas pass (drawSolidEdgeOutline()) and the per-object pass
// (drawRazorObjectOutline()) share it. If (x, y) is a solid boundary point
// with a white gap to sit in, draws the layered black/white/accent tangent
// segment there; otherwise does nothing.
function traceOutlinePoint(
  x,
  y,
  step,
  checkRadius,
  offsetDist,
  whiteThreshold,
  accentColour,
) {
  if (!isSolidPixel(x, y, whiteThreshold)) return

  // outward direction: average of the compass directions that lead to a
  // white neighbour — zero if this point is fully interior (no white
  // nearby), in which case it's not an edge at all
  let dirX = 0,
    dirY = 0
  for (let [dx, dy] of compassDirs) {
    if (
      !isSolidPixel(x + dx * checkRadius, y + dy * checkRadius, whiteThreshold)
    ) {
      dirX += dx
      dirY += dy
    }
  }

  let len = sqrt(dirX * dirX + dirY * dirY)
  if (len < 0.0001) return // interior point, or a symmetric pinch — skip

  let nx = dirX / len
  let ny = dirY / len
  let offX = x + nx * offsetDist
  let offY = y + ny * offsetDist

  if (offX < 0 || offX >= width || offY < 0 || offY >= height) return
  if (isSolidPixel(offX, offY, whiteThreshold)) return // no white gap here — skip
  // keep out of baked cartoons: their little internal gaps (between leaves,
  // round the stepped edges) would otherwise fill up with outline
  for (let z of outlineSkipZones) {
    let u = (offX - z.x) / z.rx
    let v = (offY - z.y) / z.ry
    if (u * u + v * v < 1) return
  }

  // short tangent segment at the offset point, so adjacent samples read as
  // one wrapped line rather than a scatter of dots
  let tx = -ny,
    ty = nx
  let half = step * 0.75

  // three layered passes at the same segment, widest first: black, then
  // white (slightly narrower, so a sliver of black shows as a border),
  // then the accent colour on top, narrower still
  stroke(0, 0, 0)
  strokeWeight(4)
  line(offX - tx * half, offY - ty * half, offX + tx * half, offY + ty * half)

  stroke(0, 0, 100)
  strokeWeight(3)
  line(offX - tx * half, offY - ty * half, offX + tx * half, offY + ty * half)

  stroke(accentColour)
  strokeWeight(1)
  line(offX - tx * half, offY - ty * half, offX + tx * half, offY + ty * half)
}

function drawSolidEdgeOutline() {
  loadPixels()

  let step = 3 // sampling grid spacing, in pixels
  let checkRadius = step * 2 // how far out to look for a white neighbour
  let offsetDist = cellW * 0.06
  let whiteThreshold = 240 // r/g/b all above this counts as 'white'
  let accentColour = color(0, 100, 100) // red

  for (let y = step; y < height - step; y += step) {
    for (let x = step; x < width - step; x += step) {
      traceOutlinePoint(
        x,
        y,
        step,
        checkRadius,
        offsetDist,
        whiteThreshold,
        accentColour,
      )
    }
  }

  drawEnclosedPocketMarkers(step, whiteThreshold)
}

// EXPERIMENT — repeats drawSolidEdgeOutline()'s dashed halo effect around a
// single razor object that landed on white (not the whole canvas), using
// that object's own palette colour as the accent instead of red. Scoped to
// a local box around the object (with margin) rather than a full-canvas
// scan, since only this one object's edges need tracing.
function drawRazorObjectOutline(cx, cy, w, h, accentColour) {
  let step = 3
  let checkRadius = step * 2
  let offsetDist = min(cellW, cellH) * 0.06
  let whiteThreshold = 240
  // just enough reach for the trace itself (checkRadius to sense the
  // boundary direction, offsetDist to place the dash, a little slack) —
  // NOT proportional to the object's own size. A margin sized off the
  // object was scanning (and outlining, in this object's colour) whatever
  // unrelated tower-module edges happened to be nearby, not just this
  // object's own boundary.
  let margin = checkRadius + offsetDist + step * 2

  let minX = max(step, cx - w / 2 - margin)
  let maxX = min(width - step, cx + w / 2 + margin)
  let minY = max(step, cy - h / 2 - margin)
  let maxY = min(height - step, cy + h / 2 + margin)

  for (let y = minY; y < maxY; y += step) {
    for (let x = minX; x < maxX; x += step) {
      traceOutlinePoint(
        x,
        y,
        step,
        checkRadius,
        offsetDist,
        whiteThreshold,
        accentColour,
      )
    }
  }
}

// finds white space that's fully enclosed by solid shapes on every side —
// i.e. has no path back out to the open background — and marks each
// distinct pocket with a small red circle at its centroid. Placeholder for
// a future drawing element (TBC); for now, just the marker.
function drawEnclosedPocketMarkers(step, whiteThreshold) {
  let gridCols = floor(width / step)
  let gridRows = floor(height / step)

  // classify every sample on the same grid used for the outline pass
  let solid = []
  for (let gy = 0; gy < gridRows; gy++) {
    let row = []
    for (let gx = 0; gx < gridCols; gx++) {
      row.push(isSolidPixel(gx * step, gy * step, whiteThreshold))
    }
    solid.push(row)
  }

  // flood-fill inward from every white cell on the grid's border — anything
  // reached is 'open', i.e. connected to the outer background
  let open = []
  for (let gy = 0; gy < gridRows; gy++)
    open.push(new Array(gridCols).fill(false))

  let stack = []
  for (let gx = 0; gx < gridCols; gx++) {
    if (!solid[0][gx]) stack.push([gx, 0])
    if (!solid[gridRows - 1][gx]) stack.push([gx, gridRows - 1])
  }
  for (let gy = 0; gy < gridRows; gy++) {
    if (!solid[gy][0]) stack.push([0, gy])
    if (!solid[gy][gridCols - 1]) stack.push([gridCols - 1, gy])
  }

  while (stack.length > 0) {
    let [gx, gy] = stack.pop()
    if (gx < 0 || gy < 0 || gx >= gridCols || gy >= gridRows) continue
    if (open[gy][gx] || solid[gy][gx]) continue
    open[gy][gx] = true
    stack.push([gx + 1, gy], [gx - 1, gy], [gx, gy + 1], [gx, gy - 1])
  }

  // whatever white cells are left (not solid, not reached from the border)
  // are enclosed pockets — group each into its own connected component and
  // mark its centroid
  let visited = []
  for (let gy = 0; gy < gridRows; gy++)
    visited.push(new Array(gridCols).fill(false))

  noStroke()

  for (let gy = 0; gy < gridRows; gy++) {
    for (let gx = 0; gx < gridCols; gx++) {
      if (solid[gy][gx] || open[gy][gx] || visited[gy][gx]) continue

      let pocket = []
      let fillStack = [[gx, gy]]
      visited[gy][gx] = true
      while (fillStack.length > 0) {
        let [cx, cy] = fillStack.pop()
        pocket.push([cx, cy])
        for (let [nx, ny] of [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ]) {
          if (nx < 0 || ny < 0 || nx >= gridCols || ny >= gridRows) continue
          if (visited[ny][nx] || solid[ny][nx] || open[ny][nx]) continue
          visited[ny][nx] = true
          fillStack.push([nx, ny])
        }
      }

      // blank out any outline lines the earlier pass drew through this
      // pocket (it didn't know yet that this space was enclosed), then
      // stamp the marker on the cleared space
      fill(bgColour)
      for (let [cx, cy] of pocket) {
        rect(cx * step, cy * step, step, step)
      }

      let sumX = 0,
        sumY = 0
      for (let [cx, cy] of pocket) {
        sumX += cx
        sumY += cy
      }
      let centreX = (sumX / pocket.length) * step
      let centreY = (sumY / pocket.length) * step

      fill(250, 50, 100) // red
      //circle(centreX, centreY, cellW * 0.04)
    }
  }
}

function isSolidPixel(x, y, whiteThreshold) {
  x = constrain(floor(x), 0, width - 1)
  y = constrain(floor(y), 0, height - 1)

  // pixels[] is (width*density) x (height*density) — but truncated, not
  // rounded, to a whole pixel count: the browser floors (not rounds) when
  // JS assigns canvas.width = width*density, since that's an unsigned-long
  // coercion. round() here was wrong and only happened to work when
  // width*density was already a whole number — otherwise the stride is off
  // by one, and that error compounds down the image into a diagonal shear.
  // p5's pixelWidth/pixelHeight would be the safer source for this, but
  // they aren't bound as globals in this p5 version's global mode. floor()
  // the scaled coords too: at a fractional density, x*density/y*density
  // aren't guaranteed integers, and a fractional array index silently
  // reads as undefined, not a nearby pixel.
  let d = pixelDensity()
  let stride = floor(width * d)
  let px = floor(x * d)
  let py = floor(y * d)
  let idx = 4 * (py * stride + px)
  let r = pixels[idx],
    g = pixels[idx + 1],
    b = pixels[idx + 2]
  return !(r > whiteThreshold && g > whiteThreshold && b > whiteThreshold)
}

// checks every sampled point within a w x h box centred at (cx, cy): if the
// whole box stays inside bounds (defaults to the canvas edges) AND every
// sampled point is the SAME (all white, or all solid — never a mix), returns
// {ok: true, isSolid}; otherwise {ok: false}. EXPERIMENT: previously only
// accepted all-white boxes — now a uniform solid patch (i.e. fully inside a
// tower module, no white showing) counts too.
function isAreaUniform(cx, cy, w, h, whiteThreshold, bounds) {
  let minX = bounds ? bounds.minX : 0
  let maxX = bounds ? bounds.maxX : width
  let minY = bounds ? bounds.minY : 0
  let maxY = bounds ? bounds.maxY : height

  let step = 5
  if (
    cx - w / 2 < minX ||
    cy - h / 2 < minY ||
    cx + w / 2 > maxX ||
    cy + h / 2 > maxY
  ) {
    return { ok: false }
  }

  let firstIsSolid = null
  for (let y = cy - h / 2; y <= cy + h / 2; y += step) {
    for (let x = cx - w / 2; x <= cx + w / 2; x += step) {
      let solid = isSolidPixel(x, y, whiteThreshold)
      if (firstIsSolid === null) {
        firstIsSolid = solid
      } else if (solid !== firstIsSolid) {
        return { ok: false }
      }
    }
  }
  return { ok: true, isSolid: firstIsSolid }
}

// true if two centre-anchored boxes overlap at all
function boxesOverlap(cx1, cy1, w1, h1, cx2, cy2, w2, h2) {
  return (
    Math.abs(cx1 - cx2) < (w1 + w2) / 2 && Math.abs(cy1 - cy2) < (h1 + h2) / 2
  )
}

// searches random points within bounds (defaults to the whole canvas) for
// one with a uniform area (either all white, or all solid) at least
// maxW x maxH that doesn't overlap any box already in placedObjects (each
// {x, y, w, h}) — the white/solid pixel check alone can't tell an empty
// solid patch from one that already has an object sitting on it, so this
// catches that case explicitly. Shrinks the tested box (down to minW x
// minH) before giving up on a point and trying another. Returns
// {x, y, w, h, onWhite} for the first fit found, or null.
function findOpenSpot(
  maxW,
  maxH,
  minW,
  minH,
  whiteThreshold,
  bounds,
  placedObjects,
) {
  let minX = bounds ? bounds.minX : 0
  let maxX = bounds ? bounds.maxX : width
  let minY = bounds ? bounds.minY : 0
  let maxY = bounds ? bounds.maxY : height

  let attempts = 0
  while (attempts < 400) {
    attempts++
    let cx = random(minX, maxX)
    let cy = random(minY, maxY)

    for (let frac = 1; frac >= minW / maxW; frac -= 0.15) {
      let w = maxW * frac
      let h = maxH * frac

      let overlapsPlaced = false
      if (placedObjects) {
        for (let obj of placedObjects) {
          if (boxesOverlap(cx, cy, w, h, obj.x, obj.y, obj.w, obj.h)) {
            overlapsPlaced = true
            break
          }
        }
      }
      if (overlapsPlaced) continue

      let result = isAreaUniform(cx, cy, w, h, whiteThreshold, bounds)
      if (result.ok) {
        return { x: cx, y: cy, w, h, onWhite: !result.isSolid }
      }
    }
  }
  return null
}

// ============================================================================
// CUSTOM LETTERS (test) — a 3x4 dot alphabet where every dot is drawn as the
// sketch's own chamfered-rectangle module (see getChamferedRectPoints())
// ============================================================================

// 4 rows of 3 dots per letter (the same 3 x 4 as the sketch's grid), 1 = dot.
// B, E, S (3 x 5), N (4 x 4) and M, W (5 x 4) break the rule to read better
let pixelFont = {
  A: ['010', '101', '111', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['111', '100', '100', '111'],
  D: ['110', '101', '101', '110'],
  E: ['111', '100', '111', '100', '111'],
  F: ['111', '100', '110', '100'],
  G: ['111', '100', '101', '111'],
  H: ['101', '111', '101', '101'],
  I: ['111', '010', '010', '111'],
  J: ['001', '001', '101', '111'],
  K: ['101', '110', '110', '101'],
  L: ['100', '100', '100', '111'],
  M: ['10001', '11011', '10101', '10001'],
  N: ['1001', '1101', '1011', '1001'],
  O: ['111', '101', '101', '111'],
  P: ['111', '101', '111', '100'],
  Q: ['111', '101', '111', '001'],
  R: ['111', '101', '110', '101'],
  S: ['111', '100', '111', '001', '111'],
  T: ['111', '010', '010', '010'],
  U: ['101', '101', '101', '111'],
  V: ['101', '101', '101', '010'],
  W: ['10001', '10101', '11011', '10001'],
  X: ['101', '010', '010', '101'],
  Y: ['101', '101', '010', '010'],
  Z: ['111', '011', '110', '111'],
}

// steady pseudo-random number 0-1 from a seed number, so each dot keeps the
// same chamfer and shade every time the view redraws
function hash01(n) {
  let x = Math.sin(n * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

// one letter in a cell at (x, y), cell size w x h: the cell split into the
// letter's own dot grid (usually 3x4), each dot filling its whole square
function drawPixelLetter(ch, x, y, w, h, seed, baseColour = seedColour) {
  let glyph = pixelFont[ch]
  if (!glyph) return
  let rows = glyph.length
  let cols_ = glyph[0].length
  let dw = w / cols_
  let dh = h / rows
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols_; c++) {
      if (glyph[r][c] !== '1') continue
      let n = seed * 100 + r * cols_ + c
      let col = color(
        hue(seedColour),
        constrain(saturation(baseColour) + (hash01(n) - 0.5) * 30, 0, 100),
        constrain(brightness(baseColour) + (hash01(n + 7) - 0.5) * 30, 0, 100),
      )
      drawChamferedRect(
        x + dw * (c + 0.5),
        y + dh * (r + 0.5),
        dw,
        dh,
        col,
        floor(hash01(n + 3) * 4),
        0.25 + hash01(n + 5) * 0.3,
      )
    }
  }
}

// the test layer: a white panel over the art area with the pangram set in
// a grid of fine-ruled letter cells, one letter per cell
function drawFontTest(f) {
  noStroke()
  fill(0, 0, 100, 0.88)
  rectMode(CORNER)
  rect(f.artX, f.artY, f.artW, f.artH)

  let maxChars = max(fontTestLines.map((l) => l.length))
  let cellW = (f.artW * 0.9) / maxChars
  // white space round each letter, so neighbours don't touch; the letter
  // itself keeps its 3:4 shape inside it
  let gapFrac = 0.12
  let cellH = cellW * (1 - gapFrac * 2) * (4 / 3) + cellW * gapFrac * 2
  let totalH = cellH * fontTestLines.length
  if (totalH > f.artH * 0.9) {
    let k = (f.artH * 0.9) / totalH
    cellW *= k
    cellH *= k
    totalH *= k
  }
  let top = f.artY + (f.artH - totalH) / 2

  for (let i = 0; i < fontTestLines.length; i++) {
    let line_ = fontTestLines[i]
    let left = f.artX + (f.artW - cellW * maxChars) / 2
    let y = top + i * cellH
    for (let c = 0; c < maxChars; c++) {
      let x = left + c * cellW
      noFill()
      stroke(textBlue)
      strokeWeight(gridLineWeight)
      rect(x, y, cellW, cellH)
      noStroke()
      let ch = line_[c]
      let g = cellW * gapFrac
      if (ch && ch !== ' ') drawPixelLetter(ch, x + g, y + g, cellW - g * 2, cellH - g * 2, i * 20 + c)
    }
  }
  rectMode(CENTER)
}

// ============================================================================
// CARTOONS — small pictures of each step's ingredient or tool, built the same
// way as the custom letters: a little grid where every filled square is the
// sketch's chamfered-rectangle module (see getChamferedRectPoints())
// ============================================================================

// draws a named cartoon centred at (x, y), fitting within about s x s. rot
// turns it (the artwork is drawn sideways, so cartoons go in at -90 degrees
// to show upright)
function drawCartoon(name, x, y, s, rot = 0) {
  let cartoon = cartoons[name]
  if (!cartoon) return
  let grid = cartoon.grid
  let rows = grid.length
  let cols_ = grid[0].length
  let cell = s / max(cols_, rows)
  push()
  translate(x, y)
  rotate(rot)
  let seed = 0
  for (let i = 0; i < name.length; i++) seed += name.charCodeAt(i) * (i + 1)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols_; c++) {
      let key = grid[r][c]
      // the white knockout fills the whole grid, gaps included, so no stray
      // outline shows through between the squares
      if (key === '.' && !cartoonOverride) continue
      let n = seed * 100 + r * cols_ + c
      let col = cartoonOverride
        ? cartoonOverride
        : color(
            cartoon.colours[key][0],
            constrain(cartoon.colours[key][1] + (hash01(n) - 0.5) * 24, 0, 100),
            constrain(cartoon.colours[key][2] + (hash01(n + 7) - 0.5) * 24, 0, 100),
          )
      drawChamferedRect(
        (c - (cols_ - 1) / 2) * cell,
        (r - (rows - 1) / 2) * cell,
        cell,
        cell,
        col,
        cartoonOverride ? 0 : floor(hash01(n + 3) * 4),
        cartoonOverride ? 0 : 0.25 + hash01(n + 5) * 0.3,
      )
    }
  }
  pop()
}

// each cartoon: a grid of letters (one per square, '.' = empty) and the
// [hue, saturation, brightness] each letter stands for
let cartoons = {
  lemon: {
    grid: [
      '...g.g...',
      '..yyyyy..',
      '.yhyyyyy.',
      'dyyyyyyyd',
      '.yyyyyyy.',
      '..yyyyy..',
    ],
    colours: { g: [110, 60, 55], y: [52, 85, 98], d: [46, 90, 86], h: [56, 30, 100] },
  },
  herbs: {
    grid: [
      '...g...',
      '.g.g.g.',
      'gg.s.gg',
      '.g.s.g.',
      'gg.s.gg',
      '...s...',
      '..bbb..',
      '...s...',
    ],
    colours: { g: [105, 60, 55], s: [100, 55, 38], b: [30, 50, 45] },
  },
  bowl: {
    grid: [
      '.pppppp.',
      'wwwwwwww',
      '.bbbbbb.',
      '..bbbb..',
      '...ff...',
    ],
    colours: { p: [10, 35, 85], w: [210, 20, 85], b: [210, 30, 70], f: [210, 25, 58] },
  },
  tray: {
    grid: [
      '.mm.mm.mm.',
      '.mm.mm.mm.',
      'llllllllll',
      'tttttttttt',
    ],
    colours: { m: [15, 40, 80], l: [220, 8, 75], t: [220, 10, 55] },
  },
  pan: {
    grid: [
      '...m.m.m..',
      'hhkkkkkkhh',
      '..kkkkkk..',
      '...kkkk...',
    ],
    colours: { m: [20, 60, 50], h: [25, 50, 38], k: [220, 15, 28] },
  },
  garlic: {
    grid: [
      '...t...',
      '...c...',
      '..ccc..',
      '.cscsc.',
      'ccscscc',
      '.cscsc.',
      '..rrr..',
    ],
    colours: { t: [35, 30, 70], c: [45, 12, 95], s: [40, 22, 80], r: [35, 40, 60] },
  },
  pot: {
    grid: [
      '....kk....',
      '.llllllll.',
      'hpppppppph',
      '.pppppppp.',
      '.pppppppp.',
      '..pppppp..',
    ],
    colours: { k: [220, 12, 30], l: [220, 12, 42], h: [220, 10, 30], p: [220, 12, 62] },
  },
  carrot: {
    grid: [
      '.g.g.',
      '..g..',
      'ooooo',
      'ooooo',
      '.ooo.',
      '.ooo.',
      '..o..',
      '..o..',
    ],
    colours: { g: [105, 60, 50], o: [25, 85, 95] },
  },
  celery: {
    grid: [
      'g.gg.g',
      '.gggg.',
      '.cdcd.',
      '.cdcd.',
      '.cdcd.',
      '.cdcd.',
      '.cdcd.',
      '.cdcd.',
    ],
    colours: { g: [100, 60, 50], c: [85, 40, 80], d: [85, 48, 68] },
  },
  stock: {
    grid: [
      '.sggggg.',
      '..ggggg.',
      '..aaaaah',
      '..aaaaah',
      '..aaaaa.',
      '...aaa..',
    ],
    colours: { s: [210, 15, 85], g: [210, 15, 88], a: [35, 70, 85], h: [210, 15, 68] },
  },
  pasta: {
    grid: [
      '....a....',
      '...b.a...',
      '..a.b.a..',
      '.b.a.b.a.',
    ],
    colours: { a: [42, 45, 90], b: [38, 55, 78] },
  },
  meatballs: {
    grid: [
      '..mmm..',
      '..hmm..',
      '..mmm..',
      'mmm.mmm',
      'hmm.hmm',
      'mmm.mmm',
    ],
    colours: { m: [20, 55, 55], h: [25, 35, 75] },
  },
  zucchini: {
    grid: [
      '.zzzzzzzz.',
      'szlzlzlzzf',
      '.zzzzzzzz.',
    ],
    colours: { z: [120, 60, 40], l: [110, 40, 62], s: [35, 50, 40], f: [55, 70, 85] },
  },
  chilli: {
    grid: [
      '.g..',
      '.gg.',
      'rrr.',
      'rhr.',
      'rrr.',
      '.rr.',
      '.rr.',
      '..r.',
    ],
    colours: { g: [110, 60, 45], r: [2, 85, 85], h: [8, 50, 100] },
  },
  spices: {
    grid: [
      '.kkkk.',
      '.kkkk.',
      'gggggg',
      'gllllg',
      'grrrrg',
      'grrrrg',
      '.gggg.',
    ],
    colours: { k: [220, 15, 30], g: [200, 12, 88], l: [45, 20, 96], r: [15, 80, 78] },
  },
  lentils: {
    grid: [
      '..oooo..',
      '.oodooo.',
      'wwwwwwww',
      '.bbbbbb.',
      '..bbbb..',
    ],
    colours: { o: [18, 80, 90], d: [15, 85, 70], w: [40, 15, 92], b: [40, 25, 80] },
  },
  mushroom: {
    grid: [
      '..bbbb..',
      '.bbsbbb.',
      'bbbbbsbb',
      'bbbbbbbb',
      '.uuuuuu.',
      '...cc...',
      '..cccc..',
    ],
    colours: { b: [25, 55, 50], s: [30, 30, 75], u: [35, 30, 75], c: [40, 15, 92] },
  },
  beetroot: {
    grid: [
      'g....g',
      '.g..g.',
      '..ss..',
      '.bbbb.',
      'bhbbbb',
      'bbbbbb',
      '.bbbb.',
      '..bb..',
      '..b...',
    ],
    colours: { g: [110, 55, 45], s: [330, 65, 50], b: [330, 70, 45], h: [330, 45, 65] },
  },
  onion: {
    grid: [
      '..dd..',
      '.pppp.',
      'plpplp',
      'plpplp',
      'plpplp',
      '.pppp.',
      '..rr..',
    ],
    colours: { d: [320, 50, 45], p: [320, 50, 55], l: [320, 35, 72], r: [35, 40, 60] },
  },
  flour: {
    grid: [
      '.ffff.',
      '.kkkk.',
      'bbbbbb',
      'bwwwwb',
      'bwwwwb',
      'bbbbbb',
      'bbbbbb',
    ],
    colours: { f: [45, 8, 96], k: [35, 45, 65], b: [35, 40, 80], w: [45, 15, 98] },
  },
  rocket: {
    grid: [
      '...g...',
      '..ggg..',
      'g.gdg.g',
      'gggdggg',
      '.ggdgg.',
      'g.gdg.g',
      '..gdg..',
      '...s...',
    ],
    colours: { g: [100, 60, 50], d: [100, 65, 38], s: [90, 30, 75] },
  },
  yoghurt: {
    grid: [
      '...ww...',
      '.wwwwww.',
      'tttttttt',
      '.bbbbbb.',
      '..bbbb..',
    ],
    colours: { w: [50, 5, 98], t: [15, 40, 80], b: [15, 50, 70] },
  },
}

// ============================================================================
// COLOUR TEST (only when the page sets window.COLOUR_TEST — see
// tower-module-colours.html). The artwork is generated once in the base
// colours, then recoloured pixel by pixel into each colourway, so every
// option shows the exact same drawing side by side. The base colourway is
// unchanged everywhere else.
// ============================================================================

// main: the towers' colour (replaces the indigo), accent: the outline slugs'
// red core, bg: the background (replaces white), ink: the outline edges
// (replaces black). Colours are [hue, saturation, brightness].
//
// The dark set used by the digital version (tower-module-dark.html): each
// recipe names its own fixed one ("colourway" in its file). All blues, each
// a slightly different shade.
let darkColourways = [
  { name: 'Electric blue', main: [222, 80, 95], accent: [35, 90, 100], bg: [225, 35, 8], ink: [0, 0, 0] },
  { name: 'Cobalt', main: [215, 85, 80], accent: [44, 85, 95], bg: [215, 40, 7], ink: [0, 0, 0] },
  { name: 'Cerulean', main: [200, 75, 90], accent: [25, 90, 100], bg: [205, 40, 8], ink: [0, 0, 0] },
  { name: 'Steel blue', main: [210, 40, 80], accent: [80, 70, 90], bg: [215, 20, 9], ink: [0, 0, 0] },
  { name: 'Ultramarine', main: [230, 85, 85], accent: [45, 90, 100], bg: [232, 40, 7], ink: [0, 0, 0] },
  { name: 'Azure', main: [208, 70, 98], accent: [30, 85, 100], bg: [210, 35, 8], ink: [0, 0, 0] },
  { name: 'Sky', main: [198, 55, 95], accent: [40, 95, 98], bg: [205, 30, 9], ink: [0, 0, 0] },
  { name: 'Prussian', main: [205, 80, 60], accent: [48, 80, 98], bg: [205, 45, 6], ink: [0, 0, 0] },
  { name: 'Royal', main: [225, 75, 75], accent: [20, 90, 100], bg: [228, 35, 7], ink: [0, 0, 0] },
  { name: 'Cornflower', main: [220, 50, 92], accent: [50, 85, 95], bg: [222, 25, 9], ink: [0, 0, 0] },
  { name: 'Denim', main: [212, 55, 68], accent: [35, 80, 95], bg: [214, 30, 8], ink: [0, 0, 0] },
  { name: 'Ice blue', main: [195, 35, 98], accent: [28, 90, 100], bg: [200, 25, 8], ink: [0, 0, 0] },
]

let pageBg = null // page and text-box surround colour; null = bgColour (white)

// digital version: recolour the finished artwork into one of the dark
// colourways, and match the page and text box to it
// (pass an index to choose one, e.g. when exporting all 12)
let baseSnapshot = null // the artwork in its original colours, before recolouring
function applyDarkColourway(i) {
  // each recipe has its own fixed blue, named in its file ("colourway");
  // random only if it doesn't name one
  if (i === undefined && recipe && recipe.colourway) {
    i = darkColourways.findIndex((cw) => cw.name === recipe.colourway)
    if (i < 0) i = undefined
  }
  if (i === undefined) i = floor(Math.random() * darkColourways.length)
  let cw = darkColourways[i]
  if (!baseSnapshot) baseSnapshot = artSnapshot
  artSnapshot = recolour(baseSnapshot, cw)
  pageBg = color(...cw.bg)
  boxFill = color(cw.main[0], cw.main[1], cw.main[2] * 0.7)
}

// RGB 0-255 -> [h 0-360, s 0-100, b 0-100]
function rgbToHsb(r, g, b) {
  let mx = Math.max(r, g, b)
  let mn = Math.min(r, g, b)
  let d = mx - mn
  let h = 0
  if (d > 0) {
    if (mx === r) h = ((g - b) / d) % 6
    else if (mx === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return [h, mx === 0 ? 0 : (d / mx) * 100, (mx / 255) * 100]
}

// [h, s, b] -> [r, g, b] 0-255
function hsbToRgb(h, s, v) {
  s /= 100
  v /= 100
  let c_ = v * s
  let x = c_ * (1 - Math.abs(((h / 60) % 2) - 1))
  let m = v - c_
  let [r, g, b] = h < 60 ? [c_, x, 0] : h < 120 ? [x, c_, 0] : h < 180 ? [0, c_, x] : h < 240 ? [0, x, c_] : h < 300 ? [x, 0, c_] : [c_, 0, x]
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}

// recolours a copy of img from the base colours into colourway cw
function recolour(img, cw) {
  let out = img.get()
  out.loadPixels()
  let px = out.pixels
  let bg = hsbToRgb(...cw.bg)
  let ink = hsbToRgb(...cw.ink)
  let accent = hsbToRgb(...cw.accent)
  for (let i = 0; i < px.length; i += 4) {
    let r = px[i], g = px[i + 1], b = px[i + 2]
    let rgb = null
    if (r > 235 && g > 235 && b > 235) rgb = bg // white background (and white details)
    else if (Math.max(r, g, b) < 45) rgb = ink // black outline edges
    else {
      let [h, s, v] = rgbToHsb(r, g, b)
      if (h > 205 && h < 265 && s > 25) {
        // the indigo family: same relative shade, new colour
        rgb = hsbToRgb(cw.main[0], Math.min(100, (s / 75) * cw.main[1]), Math.min(100, (v / 60) * cw.main[2]))
      } else if ((h < 12 || h > 350) && s > 80 && v > 80) {
        rgb = accent // the slugs' red core
      }
    }
    if (rgb) {
      px[i] = rgb[0]
      px[i + 1] = rgb[1]
      px[i + 2] = rgb[2]
    }
  }
  out.updatePixels()
  return out
}

let colourThumbs = null

// a sheet of every colourway, each a small upright copy of the full view
function drawColourTest() {
  background(20)
  let f = frameLayout()
  let cols_ = 4
  let rows_ = 3
  let gap = pageW * 0.02
  let labelH = 18
  let cellW = (pageW - gap * (cols_ + 1)) / cols_
  let cellH = (pageH - gap * (rows_ + 1)) / rows_ - labelH
  let tw = cellW
  let th = (tw * f.artH) / f.artW
  if (th > cellH) {
    th = cellH
    tw = (th * f.artW) / f.artH
  }

  if (!colourThumbs) {
    // one upright thumbnail of the full view (at 2x for crispness)...
    let g = createGraphics(round(tw * 2), round(th * 2))
    g.pixelDensity(1)
    g.push()
    g.translate(g.width / 2, g.height / 2)
    g.rotate(HALF_PI)
    g.image(
      artSnapshot,
      -g.height / 2,
      -g.width / 2,
      g.height,
      g.width,
      gridLeft - gridMargin,
      gridTop - gridMargin,
      cellW_(),
      cellH_(),
    )
    g.pop()
    let base = g.get()
    g.remove()
    // ...recoloured into each colourway
    colourThumbs = darkColourways.map((cw) => recolour(base, cw))
  }

  textFont(boxFont)
  textAlign(LEFT, TOP)
  textSize(12)
  noStroke()
  for (let i = 0; i < darkColourways.length; i++) {
    let x = gap + (i % cols_) * (cellW + gap) + (cellW - tw) / 2
    let y = gap + floor(i / cols_) * (cellH + labelH + gap)
    image(colourThumbs[i], x, y, tw, th)
    fill(230)
    text(i + 1 + '. ' + darkColourways[i].name, x, y + th + 4)
  }
}

// the full view's crop size (12-cell grid plus margin), in snapshot pixels
function cellW_() {
  return cellW * cols + gridMargin * 2
}
function cellH_() {
  return cellH * rows + gridMargin * 2
}
