# Ghost Kitchen — handover

Written 30 Nov 2026, for picking the project up on the studio computer.

## Where everything is

| What | Where |
|---|---|
| Project folder | `Dropbox/CODING/VISUAL STUDIO CODE FILES/GHOST KITCHEN` |
| Briefs and reference images | `Dropbox/CODING/GHOST KITCHEN` (separate folder; latest brief is `PROMPT PHASE 3 261128.docx`) |
| Code on GitHub | https://github.com/stenstenstensten/ghost-kitchen (public) |
| Live site (dark, the main one) | https://stenstenstensten.github.io/ghost-kitchen/ |
| Live site (white) | https://stenstenstensten.github.io/ghost-kitchen/tower-module-portrait.html |
| Gallery of all versions (private, Claude) | https://claude.ai/artifact/9iLfEDmz5hY3oZWPNFe67N |
| Recipe collection | https://github.com/stenstenstensten/recipeRepository |

Everything is saved in Git and pushed to GitHub. Nothing is half-finished.

## The project now

Three outputs (from the phase 3 brief):

1. **Interactive drawing** — the main sketch. The fold-up oven, shown upright so it reads as a cross. Each tap zooms to the next bauble = the next recipe step.
2. **3D oven** — not started. The oven folded up on a plinth (three.js), same page as 1.
3. **Tea towels** — about 12, one recipe each, as gifts.

## Files that matter

- `tower-module-portrait.js` — **the main sketch.** Everything below is in here.
- `index.html` — the digital version and the front page: the sketch filling the screen, dark background, each recipe in its own colourway. **This is the chosen look.** (`tower-module-dark.html`, its old address, now just forwards here; the old early sketch that used to be `index.html` is `print-grid.html`.)
- `tower-module-portrait.html` — the same sketch on white (the original indigo).
- `essay-post.html` (+ `essay-post.js`) — the essay as a 4:5 Instagram post: the words on the rough grid, the first letter and two lines in the dot alphabet, the words stay still, a dash of the grid twitching now and then; `?colour=` picks the colourway.
- `fold-oven-animation.html` — the 3D oven folding up, 4:5 for posts (`?look=line` for the line drawing, `?ratio=9:16` for stories).
- `tower-module-colours.html` — test sheet: every colourway, each in its own copy of the sketch (a different drawing each), side by side. `index.html?colour=Saffron` picks a colourway.
- `recipes/` — one file per recipe (title, 12 steps, cartoon names, blue) plus `index.json` listing them.
- `gallery.html` — the tabbed viewer used for the artifact link.
- `exports/` — PNG exports (not in Git, just in Dropbox). `exports/print/` has the 50 × 70 cm prints.
- Older work, kept for reference: `tower-module.js` (landscape version), `sketch.js`, `oven-shapes.js`, `panel-module.js`, `oven-3d/`, the `tower-module.backup…`/`archive…` files.

## How the sketch works

- The artwork is generated **landscape** (the original 4 × 3 grid of ovens), then **turned 90°** for display, so the cross stands upright.
- It's always drawn at the same small size (`lookSize`) and scaled to the screen, so it has the same chunky look on every device.
- The "slugs" (red/black/white outline dashes) are traced around every shape by reading the drawn pixels.
- 12 baubles are placed in open spots. Each step's **cartoon** is drawn into the artwork above or below its bauble (alternating), with its own slug outline.
- Text box along the bottom: the first letter in the custom dot alphabet (3 × 4 grid of chamfered squares), the rest in IBM Plex Sans, one letter per cell of a fine white grid. Title at full view, step text at each zoom.
- The recipe loads from the recipe repo's `ghost-kitchen/` folder on GitHub; if that isn't there (it isn't yet), from the local `recipes/` folder.
- Dark version: the finished artwork is recoloured into the recipe's own colourway.

## Settings you might want to change

All near the top of `tower-module-portrait.js` (search for the name):

| Setting | Does |
|---|---|
| `lookSize` (460) | Smaller = chunkier slugs and lines. 460 = the "50% of iPhone" look you chose |
| `pixelDensity(3)` in `setup()` | Detail in the zooms |
| `crispZoom` | `true` = crisp square pixels when zoomed, `false` = soft |
| `pixelText` | First letter in the dot alphabet |
| `textGrid` | Letter-per-cell grid; `false` = stretched text |
| `upperCaseText` | All caps |
| `showCartoons` | Cartoons on/off |
| `cartoonPlacements` | `['above', 'below']` |
| `gapFrac` (in `drawFontTest`) | Space round each dot letter |
| `darkColourways` | The 15 colourways: 7 blues, 3 turquoises (Turquoise, Teal, Lagoon), Emerald, 3 dark oranges (Burnt orange, Rust, Copper), Saffron |
| `cartoons` (near the bottom) | All the cartoon pictures, drawn as rows of letters |
| `pixelFont` | The dot alphabet |

## Recipe file format

```json
{
  "title": "Chicken Meatball Soup",
  "serves": 4,
  "source": "recipeChickenMeatballSoup",
  "steps": ["12 short steps, roughly equal length", "..."],
  "icons": ["herbs", "bowl", "..."],
  "colourway": "Cobalt"
}
```

`icons` names one cartoon per step (must exist in `cartoons`). `colourway` names one of the colourways.

**Done:** Chicken Meatball Soup (Cobalt), Red Lentil Soup (Cerulean).
**Blues still free:** Electric blue, Steel blue, Ultramarine, Azure, Sky, Prussian, Royal, Cornflower, Denim, Ice blue.

Existing cartoons: lemon, herbs, bowl, tray, pan, garlic, pot, carrot, celery, stock, pasta, meatballs, zucchini, chilli, spices, lentils, mushroom, beetroot, onion, flour, rocket, yoghurt.

## Next steps

1. **You:** write/revise all 12 recipes in the recipe repo.
2. **Claude:** for each, write the 12 steps, pick cartoons (drawing new ones as needed — fish, prawn, banana, noodles…), assign a blue. Send the steps to you to check.
3. Put the step files in the recipe repo's `ghost-kitchen/` folder so the live site reads them (ask before pushing).
4. Later: tea-towel exports per recipe, the 3D oven, an About tab for the website.

## Exports — how they were made

Done in the browser preview with a small local script that receives the canvas as PNG (Claude can redo this).

- iPhone: 1179 × 2556; also 75% and 50% versions (`exports/iphone*`).
- Print 50 × 70 cm at 300 dpi: 5906 × 8268. Page set to 500 × 700 and pixel density 11.81; takes about 8 minutes each.
- Transparent versions: background made transparent afterwards (Pillow in Python). For indigo-on-black, the background is RGB 3,3,3 so it can be separated from the black slug edges.

## Known loose ends

- Some bauble colours are pink/purple (the 12 bauble palettes weren't changed for the dark version).
- A few narrow cartoons (chilli) can still get a stray slug across them.
- Zooms near the edge of the drawing can't centre fully.
- The dark version's text box uses a darker shade of the blue; one print had it changed by hand to the main blue. Say if that should be the default.
- GitHub Pages is public.

## Setting up the studio computer

1. **Files:** if Dropbox is installed there, the folder is already synced. Otherwise: `git clone git@github.com:stenstenstensten/ghost-kitchen.git`.
2. **VS Code** with the Live Server extension (it'll suggest it). Right-click an `.html` file → Open with Live Server.
3. **Claude Code / Claude desktop app**, opened on the project folder. The preview server is set up in `.claude/launch.json` (needs Python 3).
4. **Pushing to GitHub** needs this computer's SSH key added to GitHub (Settings → SSH keys), or sign in with the GitHub app.
5. **Your rules for Claude** live on this computer only (`~/.claude/CLAUDE.md`). They're copied into the project's `CLAUDE.md`, so Claude follows them in this project anywhere. To use them in other projects on the studio computer, copy that section into `~/.claude/CLAUDE.md` there.
