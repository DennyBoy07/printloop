# PrintLoop — test report (30 Dec 2026, v1.2 final improvement run)

## Unit tests — `node tests/test.js`
**72 passed, 0 failed, 72 total.**

Coverage new in v1.2 (11 tests):
- Asset library (3): ≥60 original assets across all 5 categories (63 total: 15 illustrations, 12 textures, 12 patterns, 12 badges, 12 frames), unique ids, no Kittl branding; search by name/keyword; SVG recolouring (FILL token replaced) and asset shapes insert on the canvas, validate, and serialise into SVG export.
- Comments (1): empty comment rejected, add/resolve/reopen/delete, open/resolved filtering, project still validates.
- Workflows (1): 3 flows, each runs with all steps done and ≥3 outputs on a real design; empty canvas skips every step with a warning; unknown flow errors.
- Creative Agent (2): 11 offline commands parsed to the right action (bigger/smaller, arch/wave, add star/heart, add text, colour, background, centre, remove warp); unknown prompts are refused honestly and point at BYOK, never a faked reply. Commands actually mutate the project (warp, font size 100→125, colour, asset insert, background); template commands are handed to the app; no text on canvas does not pretend to apply.
- Integrations (1): 6 providers (Printify, Etsy, Shopify, Printful, Gelato, Fourthwall), each with a key slot, HTTPS upload link and export size; Etsy payload has ≤13 tags and a note that API publish needs the user's own key.
- Social presets (1): 10 presets; Pinterest 1000×1500; captions carry the project name and hashtags; X keeps hashtags to 3.
- Text-to-vector (1): keyword "star"/"lightning" returns a real built-in vector; unknown keyword returns a labelled miss; BYOK path needs a key and says so.
- Share-via-link (1): full project (objects + warp + comments) round-trips through the URL hash and still validates; bad links return null; oversize designs are flagged tooLong.

Older coverage (61 tests): warp math, store, export, templates, mockups, tools (multi-select, booleans, colours, versions, pen, CMYK, folders, Font Finder), bundled fonts — as reported in the v1.1 section below.

## MCP server test — `node tests/mcp-test.js`
**PASSED — 11 checks.** A scripted JSON-RPC session over stdio against
`mcp-server.js`: initialize returns protocol 2024-11-05 + server info;
tools/list exposes all 6 tools (list_projects, get_project, create_design,
export_png, export_svg, list_templates); list_templates returns ≥30 real
templates; create_design writes a real project JSON file; list_projects finds
it; export_svg returns standalone SVG with the tee artboard size;
export_png is honest (returns the SVG + a note that PNG rasterisation needs
a browser canvas, never a fake raster PNG); get_project round-trips;
missing id and unknown tool return isError; ping replies.

## Headless smoke test — `node tests/smoke.js`
**PASSED.** With a stubbed DOM/canvas: `js/app.js` loads without throwing,
`window.PrintLoop` is exposed (v1.0.0), a default project exists
("My first design", 1200×1400 tee artboard), and `render()` runs clean.
All 8 modules load without error (platform.js added).

Note: no headless browser (Chromium/Playwright) is installed in this
environment, so the smoke test stubs the DOM and canvas rather than driving a
real browser. Real-browser checks (clicking, typing, image upload, font
upload, AI with a real key, video export, pen tool, Shape Builder, clipping
masks, guides, asset insert, agent commands, share link in two browsers, MCP
with a real Claude/Codex client) are listed in the README as "not yet tested
— you can test it yourself".

## Pre-upload re-test (Denny's 22 Dec rule)
After the final improvements in this run (asset library, comments, MCP,
flows, agent, integrations, social presets, share link, text-to-vector):
`node tests/test.js` → 72/72 pass; `node tests/mcp-test.js` → 11/11 pass;
`node tests/smoke.js` → PASSED; `node --check` on all js/ + mcp-server.js +
tests/ files → OK; every `$('id')` used in app.js (133) exists in
index.html.

---

# v1.1 improvement run (earlier the same day)

## Unit tests — `node tests/test.js`
**61 passed, 0 failed, 61 total.**

Coverage (new in v1.1, 28 tests):
- Multi-select (5): selection bounding box, move only selected ids, scale about the group centre (text scales via fontSize, shapes via w/h), delete exactly the selected ids, shift-click toggle.
- Document Colours (1): colours counted from the canvas, most-used first.
- Rulers & guides (3): snap within threshold only, guide lookup by proximity, ruler tick generation.
- Version history (1): unchanged snapshots deduped, cap at 20, restore by id.
- Pen tool (1): M/L/Q path commands, smooth nodes make quadratic segments, close-path flag, bounds, smooth/sharp toggle.
- Shape Builder booleans (2): rasterisation (rect full, ellipse/triangle partial), union/subtract/intersect/exclude masks on known inputs.
- Glyphs (1): 6 groups, 166 glyphs, insert at position or end.
- Local AI partials (3): bilinear upscale doubles size and keeps corner colours, reframe never shrinks below the original, erase brush zeroes alpha only inside the circle.
- CMYK (2): RGB→CMYK for white/black/red, CMYK PDF has DeviceCMYK + valid structure.
- Folders (1): create/rename/assign/delete.
- Font Finder (1): exact name scores 100 and ranks first, partial name matches, empty query returns nothing, Levenshtein sanity.
- Bundled fonts (2): ≥24 bundled families, all 33 TTF files present on disk, valid TrueType headers (0x00010000), size >10 KB each; system + bundled = 36 families.
- Export (2): 7 presets incl. Etsy 2000×2000, Shopify 2048×2048, POD 4500×5400; pen shapes serialise to SVG `<path>`.
- Store (1): new projects carry guides + folderId; pen shapes without points fail validation.
- Templates & mockups (2): ≥30 templates all valid; 10 mockups incl. phone case, tumbler, notebook, apron, all print areas in bounds.

Older coverage (33 tests): warp math (13), store (7), export (6), templates (4), mockups (2) — counts updated for the new totals (7 presets, 10 mockups, 30 templates).

One test was fixed during the v1.1 run: the Document Colours test first
expected `#ff0000` to sort first, but text/shadow/outline defaults also add
`#ffffff` and `#ffcf3f` to the palette. The extraction code was correct; the
test now checks the red count (2) and the sort order instead.
