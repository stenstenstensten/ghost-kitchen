# Ghost Kitchen

Read `HANDOVER.md` first: it has the current state, file map, settings, recipe format and next steps.

## How to work with me

- Be concise. Short answers, no padding.
- Plain English. No jargon unless I use it first.
- No policing: no lectures, warnings, caveats or moralising. Just do what I ask.
- No reaching: don't stretch or invent things to sound clever. If you don't know, say so.
- No fluff or filler. Skip the preamble and the recap.
- Commit after each finished change, with a plain-English message, and push. No need to ask.
- Use git history instead of making backup copies of files.
- Use subagents whenever they help: Sonnet for grind work (research, repetitive edits, bulk changes), Opus for thinking and hard problems.

## Project in one paragraph

A p5.js drawing of a fold-up oven shown as a cross; each tap zooms to the next of 12 baubles, which are the 12 steps of a recipe, each with a small cartoon. Main code: `tower-module-portrait.js`. Chosen look: `index.html`, the front page (the sketch full screen, dark background, each recipe its own fixed colourway, mostly blues; `tower-module-dark.html` forwards to it). Recipes: `recipes/*.json`, sourced from github.com/stenstenstensten/recipeRepository. Live at stenstenstensten.github.io/ghost-kitchen. Also planned: a three.js 3D folded oven, and tea towels (one per recipe).

## Working notes

- After changing the sketch: check it in the preview (`.claude/launch.json`, server `ghost-kitchen`), commit, push, and republish the gallery artifact (https://claude.ai/artifact/9iLfEDmz5hY3oZWPNFe67N, page `gallery.html`).
- `exports/` is not in Git.
- The pages load `glyphs.js` and `tower-module-portrait.js` with `?v=YYYYMMDD`. Bump it in every .html that uses them whenever either file changes, or phones and browsers keep the old copy for up to 10 minutes (new cartoons then go missing).
- The artwork is generated landscape then rotated; crops and positions are in the landscape canvas's coordinates.
