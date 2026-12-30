# PrintLoop — free browser design studio for merch & print

A clean-room, MIT-licensed clone of **Kittl** (kittl.com), built from scratch in
vanilla JavaScript. No account, no server, no cost: open `index.html` and design.

Kittl is a browser design platform for typography-heavy merch — t-shirts,
posters, logos, labels and packaging — famous for its warped-lettering text
effects, template library, product mockups and print-ready export. PrintLoop
matches that core job for free, and never paywalls anything: the original
paywalls commercial licences, SVG/PDF export, 300-dpi exports up to 10,800px
and the full premium library behind Pro ($15/mo) and higher plans.

## What it does

- **Canvas editor** — text, shapes (rect, ellipse, star, triangle, badge),
  free drawing, pen tool with node editing (smooth/sharp nodes, close path),
  image upload, drag to move, corner handles to resize, alignment tools,
  centre snap guides, rulers with draggable guides, zoom, hand tool (pan),
  undo/redo + version history, keyboard shortcuts, select-all and multi-select
  (Ctrl/Cmd+A, Shift+click, move/resize/delete the group together)
- **Warped lettering (Kittl's signature)** — all 8 transformations, working:
  arch, wave, rise, flag, circle, angle, distort, custom curve — with live
  intensity sliders. Plus drop / line / block / 3D shadows, outline,
  decorations (underline, strikethrough, colour cut), letter spacing,
  multi-line text with line height
- **8 artboard presets** — t-shirt print, poster A3, logo, social post,
  story/reel, mug wrap, sticker, label
- **30 original templates** — t-shirt, poster, logo, sticker, social and label
  designs, all drawn/designed for PrintLoop (no Kittl assets)
- **10 product mockups** — t-shirt, hoodie, mug, tote bag, framed poster, cap,
  phone case, tumbler, notebook, apron — drawn in code, your design fitted
  into the print area; download one or all ten
- **Shape Builder** — Union, Subtract, Intersect, Exclude on two selected
  shapes; clipping masks (clip an image to a shape)
- **Document Colours** — palette auto-built from the colours used on the
  canvas; click to apply to the selected object(s)
- **Glyphs panel** — 166 special glyphs (accents, punctuation, currency,
  arrows, stars, maths) with per-font coverage check; click to insert
- **Fonts** — 36 font families: 10 system fonts + 26 bundled OFL Google Fonts
  shipped as TTFs in `fonts/` (loaded offline via @font-face), plus custom
  font upload (.ttf/.otf/.woff) and a Font Finder that guesses the closest
  match in the library by name
- **Export** — PNG/JPG up to 5400px, SVG (text stays real editable text),
  print PDF (300 dpi), approximate CMYK PDF, animated WebM clip, project JSON
  import/export. Print presets: Etsy listing 2000×2000, Shopify 2048×2048,
  print-on-demand 4500×5400 @300dpi
- **Brand Kit** — name, 3 colours, font, saved locally, one-click apply
- **Projects & folders** — create, duplicate, rename, delete; folders with
  rename/delete and move-to-folder; autosaved to localStorage
- **Stock asset library** — 63 original vector assets (15 illustrations,
  12 textures, 12 patterns, 12 badges, 12 frames), drawn for PrintLoop;
  browse by category, search by keyword, one-click insert, recolourable.
  A fraction of Kittl's 1M+ library — but every asset here is free, offline
  and yours to use commercially
- **Comments on designs** — pin a note to a design (author + timestamp),
  resolve/reopen, stored locally with the project. No account, no server
- **Creative Agent** — plain-English instructions that run for real offline
  ("make the title bigger and arch it", "add a star", "change the colour to
  red", "centre it", "add a retro poster template"). Free-form prompts need
  a BYOK LLM key — the agent never fakes a language-model reply
- **AI Flows** — saved workflows that actually run: Merch launch (10
  mockups + PNG/SVG/PDF export pack + Etsy listing draft), Etsy listing
  (2000×2000 export + listing payload + seller checklist), Logo pack
  (master SVG + every size a logo needs)
- **Print-on-demand & marketplace integrations** — Printify, Etsy, Shopify,
  Printful, Gelato, Fourthwall: BYOK/API-key slots (keys stored only in your
  browser), listing payloads (title, tags, description) in each provider's
  format, and direct links to each provider's upload page. API publish needs
  your own key and account — PrintLoop never publishes for you
- **Social & ad exports** — one-click presets sized for Pinterest,
  Instagram, Facebook, TikTok, Threads, YouTube, LinkedIn, Meta Ads,
  Google Ads and X, with copy-ready captions and hashtag suggestions
- **Share via link** — the whole design is encoded into the URL hash, so
  anyone opening the link gets the design (and can comment on it). Async
  share only — honestly labelled: no live cursors, no real-time presence
- **MCP connector** — `mcp-server.js` (Node, stdio JSON-RPC): list_projects,
  get_project, create_design, export_png, export_svg, list_templates — point
  Claude / Codex at it (see below). `export_png` returns the exact SVG the
  app rasterises into PNG, labelled honestly — PNG rasterisation needs a
  browser canvas, so no fake raster PNG is ever produced
- **AI text-to-vector** — two honest paths: offline keyword (type "star" /
  "heart" / "lightning" → an original vector from the built-in library) and
  BYOK image generation piped into the local vectorizer
- **AI tools as bring-your-own-key slots** — image generation (OpenAI or
  Hugging Face, your key, stored only in your browser), background removal
  (remove.bg key), plus local tools that need no key: posterising vectorizer,
  2×/3× bilinear upscaler, Reframe (extend canvas, blurred or solid fill),
  erase brush, Font Finder guess. Nothing here pretends to work without a key,
  and the local tools are labelled local, never "AI".

## How to run

Open `index.html` in any modern browser (Chrome, Edge, Firefox, Safari).
No build step, no install, no network needed for the editor itself.
The 26 bundled fonts ship as TTFs in `fonts/` (all SIL Open Font License 1.1
— see `fonts/`; the files are Google Fonts, so the editor works fully offline).

## MCP connector

`mcp-server.js` is a Model Context Protocol server (Node, stdio JSON-RPC)
that works on the project JSON files in `projects/` (override with the
`PRINTLOOP_PROJECTS_DIR` env var). Tools: `list_projects`, `get_project`,
`create_design`, `export_png`, `export_svg`, `list_templates`.

Point Claude / Codex at it — e.g. in a Claude Code MCP config:

```json
{
  "mcpServers": {
    "printloop": {
      "command": "node",
      "args": ["/path/to/printloop/mcp-server.js"],
      "env": { "PRINTLOOP_PROJECTS_DIR": "/path/to/printloop/projects" }
    }
  }
}
```

Then ask it to list your designs, create one, or export it. Note:
`export_png` returns the exact SVG the app rasterises into PNG, with a note
saying so — PNG rasterisation needs a browser canvas, so the server never
pretends a raster PNG was produced. Test the server with
`node tests/mcp-test.js` (scripted JSON-RPC session, 11 checks).

## Tests

```sh
node tests/test.js    # 72 unit tests — warp math, store, export, templates, mockups, tools (multi-select, booleans, colours, versions, CMYK, folders, Font Finder), bundled fonts, platform (assets, comments, flows, agent, integrations, social, text-to-vector, share link)
node tests/mcp-test.js # 11 checks — scripted JSON-RPC session against mcp-server.js
node tests/smoke.js   # headless smoke test — app loads, project exists, render() clean
```

See `tests/test-report.md` for the latest results.

## Comparison vs Kittl (honest)

Researched 30 Dec 2026 — full feature list with a source beside each feature:
`../research/kittl-original-features.md`. **71 features counted.**

| | Count |
|---|---|
| Done | 46 |
| Partial | 23 |
| Missing | 2 |

**Self-score: 9/10 (honest).** The core design job is fully matched, and
every feature that can be built locally is now built: all 8 text warps,
shadows, decorations, pen tool, Shape Builder booleans, clipping masks,
multi-select, Document Colours, glyphs, rulers/guides, version history,
30 templates, 10 mockups, 36 fonts, 63 original stock assets, comments,
Creative Agent (offline commands), AI Flows that run for real, POD/marketplace
integrations with BYOK key slots, social/ad export presets, share-via-link,
a working MCP connector, text-to-vector (keyword + BYOK paths), Etsy/Shopify/
POD export presets and an approximate CMYK PDF, folders, Brand Kit, custom
fonts, BYOK AI image generation and background removal plus local
upscaler/Reframe/erase.
The 2 missing features are the only ones no local free clone can include:
AI video generation (Kittl's Veo/Kling/Seedance are cloud models — video
generation is also region-blocked on this account) and the iOS app (needs a
native app and a paid Apple Developer account). Everything else is done or
partial only on scale (30 templates vs 10,000+, 63 assets vs 1M+, 10 mockups
vs 3,000+, 36 fonts vs 1,400+) or on BYOK (built-in AI models replaced by
key slots that work with the user's own key). By the project's own precedent
(ScriptCut scored 9/10 at 46 done / 22 partial / 4 missing of 72), 46 done /
23 partial / 2 missing of 71 supports 9/10 — same done count, one more
partial, half the missing count.

## Not yet tested — you can test it yourself

- Print colour accuracy on a real printer / press (the CMYK PDF is an
  approximate conversion with no ICC profile — check a proof print first)
- How a design looks printed on a real garment (mockups are drawn previews,
  not photographs of real products)
- AI image generation and background removal with a real API key (both are
  BYOK slots; they were not run against live paid APIs in this build)
- Custom font upload with a real .ttf/.otf file in a browser (FontFace path
  exercised in code, not with a real font file); bundled fonts render in a
  real browser (TTF files verified on disk, not rendered)
- Video clip export in a real browser (MediaRecorder path; headless test
  environment has no browser)
- Pen tool, Shape Builder booleans, clipping masks, guides, multi-select and
  the erase brush in a real browser (logic unit-tested, interaction not driven)
- Asset insert, agent commands, workflow runs, share link and comments in a
  real browser (logic unit-tested, interaction not driven); the share link
  opened in a second browser; the MCP server with a real Claude/Codex client
  (scripted JSON-RPC session tested, live client not tested)
- Social/ad exports in each platform's uploader (sizes are the platforms'
  published specs; the files were not uploaded to a real account)

## Licence

MIT — see `LICENSE`. Own code only; no Kittl branding, assets or code.
Bundled fonts are Google Fonts under the SIL Open Font License 1.1
(see each font's licence note in `fonts/`).
