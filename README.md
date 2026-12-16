# Milenium Rebuild — Editorial Layout Studio

A working reconstruction of the core **Milenium Designer 7** pagination workflow, rebuilt as a
self-contained browser application. No install, no build step, no server required.

Double-click **`LAUNCH.bat`** (or open `index.html` in Chrome/Edge).

The shell follows the installed **Milenium Designer 7.0.0.16**: the same menu bar
(System, Actions, Edit, Image, Text, Item, Settings, Display, Window, About...), the same navigator
tree and the same page-spread canvas, a classic grey MDI workspace, blue tool-window captions, and
the `Press F1 for help` status bar with version `7.0.0.16`. Reference captures of the real shell are
in [`reference/`](reference/README.md).

---

## Current release — R75 (frozen)

Final 1.1.3 freeze, 8 December 2026. **Frozen release candidate; no feature work.**

- **406 Node checks passed**
- **100 browser checks passed, 0 console errors**
- 61 source files / 15,837 lines
- 36 Node test modules, 152 documentation files, 33 screenshots, 19 fixtures
- Installer, portable, bundle and backup chain verified
- Pre-R75 backup and the recent backup chain verified
- This is the terminal milestone: 1.1.3 is frozen; no R76 unless scope is explicitly reopened.

Latest feature set:

| Area | Status |
| --- | --- |
| Production page formats + migration/reflow | 289×368, 290×390, AT, A3/A4, scale/resize/reflow |
| Linked text frames | same-page/cross-page chains, overflow frames, cleanup, inline formatting, indent/spacing/alignment, lists/decorations |
| PDF export | None/p15/Epaper presets, 0 mm bleed, production trim, CMYK/gray/RGB, embedded fonts |
| PDF metadata | Info dictionary + XMP, PRTC-style fields; not PDF/X |
| Spot colour | Real `/Separation` for shape fills/strokes, page backgrounds, text fills and outlines |
| Spot opacity | PDF `/ExtGState` for spot fills, strokes and text; tint stays independent |
| Text outline | Colour/width/spec in the inspector; exported as text render mode 2 |
| Separation preview | Ink/plate report with local plate names and CSV |
| Plate preview | Black/white plate view with tint, outlines and page selection |
| Ink coverage | Spot and CMYK/gray plate area, solid-equivalent percentages and CSV |
| TAC estimate | C+M+Y+K per-cell total with 300% default limit and warnings |
| Total ink | Spot-inclusive per-cell total with its own 300% limit |
| Overprint review | Overlapping plate pairs with high/medium risk and CSV; inspection only |
| PDF overprint | Per-object fill/stroke flags written as `/OP`, `/op`, `/OPM 1` |
| EPS | Geometry, wrapped text with mapped fonts/outlines, QR, ads; strokes, overprint and spot Separation spaces |
| Plate names in PDF | Local plate label becomes the `/Separation` ink name; original name is the fallback |
| Colour specs | Colour picker clears stale spot/CMYK/gray specs so screen and PDF agree |
| Fonts | bundled substitutes + licence-confirmed local production font import |
| Prepress | colour-space/image/font/geometry checks, proof PDF/CSV, coverage/TAC and overlap review |
| Workflow | page status, closure, role transitions, production dummy, cutoff/ad checks |
| Desktop package | Electron 45.4.1, version 1.1.3, branded icon, NSIS installer + portable exe with data beside the exe; both unsigned |
| Release records | `RELEASE.md`, `SHA256SUMS.txt`, `release-manifest.json` |
| Release bundle | `release/Milenium-Rebuild-1.1.3-win64.zip` with binaries, manifest and checksums |
| Planillo/ads | ad slots, bookings, editions, revisions, creative PDF/PSD |
| PDF/X | **not claimed**; no OutputIntent or independent validator |
| Production server/DB | **not inspected**; read-only evidence only |

Full evidence and limits:

- `docs/151-R75-final-freeze.md`
- `docs/149-R74-consolidation.md`
- `docs/150-feature-inventory-R74.md`
- `docs/147-R73-installer-113.md`
- `docs/148-feature-inventory-R73.md`
- `docs/145-R72-package-verification.md`
- `docs/146-feature-inventory-R72.md`
- `docs/143-R71-font-export-audit.md`
- `docs/144-feature-inventory-R71.md`
- `docs/141-R70-portable-fallback.md`
- `docs/142-feature-inventory-R70.md`
- `docs/139-R69-upgrade-112.md`
- `docs/140-feature-inventory-R69.md`
- `docs/137-R68-release-bundle.md`
- `docs/138-feature-inventory-R68.md`
- `docs/135-R67-release-manifest.md`
- `docs/136-feature-inventory-R67.md`
- `docs/133-R66-bug-audit-2.md`
- `docs/134-feature-inventory-R66.md`
- `docs/131-R65-portable-data.md`
- `docs/132-feature-inventory-R65.md`
- `docs/129-R64-portable.md`
- `docs/130-feature-inventory-R64.md`
- `docs/127-R63-bug-audit.md`
- `docs/128-feature-inventory-R63.md`
- `docs/125-R62-upgrade-path.md`
- `docs/126-feature-inventory-R62.md`
- `docs/123-R61-installer-smoke.md`
- `docs/124-feature-inventory-R61.md`
- `docs/121-R60-desktop-branding.md`
- `docs/122-feature-inventory-R60.md`
- `docs/119-R59-desktop-package.md`
- `docs/120-feature-inventory-R59.md`
- `docs/117-R58-release-candidate.md`
- `docs/118-feature-inventory-R58.md`
- `docs/107-R53-release-audit.md`
- `docs/108-feature-inventory-R53.md`
- `docs/109-R54-report.md`
- `docs/110-feature-inventory-R54.md`
- `docs/111-R55-report.md`
- `docs/112-feature-inventory-R55.md`
- `docs/113-R56-report.md`
- `docs/114-feature-inventory-R56.md`
- `docs/115-R57-report.md`
- `docs/116-feature-inventory-R57.md`
- `docs/81-R40-release-report.md`
- `docs/82-feature-inventory-R40.md`
- `docs/32-R19-research.md` through `docs/106-feature-inventory-R52.md`

---

## What it does

A newspaper page designer with the workflows that matter for day-to-day layout:

| Area | Included |
| --- | --- |
| **Pages** | Tabloid / broadsheet / A3 / A4 presets, custom size, margins, columns, gutters, bleed, background, duplicate/delete/rename |
| **Page spread** | Every page of the edition side by side at one zoom, edition strips (`1 First Edition`, `2 Running Change`, `3 Final`) with CMYK chips, crop marks, column guides, baseline grid |
| **Templates** | Front page, inside page, sport page, blank — each rebuilt from real newspaper structure |
| **Stories** | Wire-story list, Bernama XML import, article preview, drag-to-place or one-click placement |
| **Text frames** | Typeface, size, leading, tracking, alignment, colour, bold/italic/uppercase, multi-column flow, padding, fit-to-frame |
| **Image frames** | Drag to place, cover/contain/stretch, zoom, crop offsets, radius, border, grayscale/sepia, scale/centre/recover commands |
| **Shapes** | Rules and boxes with fill, stroke, radius (mastheads, section bars, dividers) |
| **Editing** | Drag, resize from 8 handles, snapping to margins/columns/objects with live guides, arrow-key nudging, cut/copy/paste |
| **Item tools** | Duplicate with parameters, merge/divide boxes, group/ungroup, lock, spacing & alignment, visibility conditions, save to catalog |
| **Output** | Print-ready PDF via the browser print dialog, EPS export, article XML/text export, printer settings |
| **Safety** | Undo/redo history, autosave to `localStorage`, generated demo content |

## Shell, canvas and menus

The left dock follows the logged-in **Navigator**: `The Sun Daily  (avinaash)` caption with dropdown,
pin and close, print/refresh/hierarchy toolbar, five coloured view tabs, and the tree the installed
Designer shows — the working edition `TSD_02112026 MasterCopy`, its sections (`Frontpage`,
`News without Borders`, `Sports`) and pages, followed by the closed editions
(`TSD_01112026 MasterCopy`, `TS_11062024 MasterCopy`, `Test_epaper_protec`, `Test A4`,
`template 24 pages Full Wrap`, `template 24 pages`, `Sample MockUp (Marketing)`, `protecepaper`,
`Protec`, `PAGES HELD BACK`, `NewTemplate 2023 - 32 pages`, `NewTemplate 04092023 (So`) with page
counts and lock icons.

The canvas is the observed **spread view**: pages side by side, edition strip under each page, red
crop marks, dashed column guides, optional baseline grid, and the bottom page bar with page/plate
buttons, previous/next, zoom slider with percentage (opens at 42 % like the capture) and the edition
dropdown.

The menu bar is the **captured one, item for item**, including separators, shortcut text, check marks
and submenus (`analysis/designer-menus.json`):

| Menu | Captured items |
| --- | --- |
| **System** | Connect…, Disconnect, Open new view, Close view, Filter View…, Refresh (F5), Preferences…, Keyboard commands…, publication node |
| **Actions** | New advance article…, Search for advance articles… (Ctrl+Alt+A), Search for contents… (Ctrl+Alt+S), View elements in edition ▸ (In system / Own), Comms ▸, Web processes, import processes, System/Deleted/Global logfile, MCM Analyzer Reports, Export as EPS/PDF, Printer settings, Print preview, Print… (Ctrl+P) |
| **Edit** | Undo, Redo, Cut, Copy, Paste, Special paste ▸, Select All (Ctrl+L), Cancel selection, Get text… (Ctrl+A), Get image… (Ctrl+F), Save the created edition (Ctrl+S), Import article…, Export article as XML/text, Withdraw article… |
| **Image** | Increase/Reduce Scale, Actual size, Center, Fit, Fit/Fill maintaining proportions, Image layers…, Image properties…, Color management…, Recover original image, Export image… |
| **Text** | Character… (Ctrl+Shift+D), Paragraph… (Ctrl+Shift+R), Hyphenation…, Search/Replace… (Ctrl+B), Uppercase/Lowercase ▸, Change size ▸, Clean ▸, Insert special characters ▸, Spelling and grammar… (Ctrl+F6), Personal dictionaries…, Rules administrator…, check-while-typing, Fill with false text (Alt+T), Hyperlinks ▸, Notes ▸, Variables ▸, Macros ▸, Insert barcode ▸, Versioning ▸, Draw the outlines |
| **Item** | Modify, Drop shadow…, Mode ▸, Content ▸, Merge, Divide, Edit Form (F10), Duplicate (Ctrl+D), Duplicate with parameters (Ctrl+Alt+D), Send behind / to back, Bring forward / to front, Spacing and alignment, Group, Ungroup, Lock (F6), Vertical Adjustment ▸, Add box for the QR code…, Visibility conditions…, Save in catalog… |
| **Settings** | System options, Content/Publication Types, Dimensions, Hyphenation and justification, System Fonts, Dictionary management, System statuses, Access levels, Alarms, Color management, Default output adjustments, Comms, Metadata, Content management, Digital channels, Arcano, Quay, filters, Preferences Administration, Keyboard commands, Query logfile |
| **Display** | Update, Expansion ▸, Display mode ▸ (Ctrl+Alt+T: Fast/Normal/High quality/Text only), Test adjustment…, Test colors, Display by status/author, Show rules, Display guides (Alt+F7), Attraction to guides, Lock guides, Baseline grid (Ctrl+F7), Smart guides, Runaround (F7), Modules (Shift+F7), Visual indicators, Workspace, Invisible characters, Gexceeded text, Text for Internet, Advertising, partial images, Page or plate information box ▸ |
| **Window** | Tabs, Cascade, Tile horizontally/vertically, Hide the navigator (Alt+Enter), Show detail view (Ctrl+Shift+D), Hide message bar, Search/Comms Queries, then the pane list: Catalog, Tools, Measurements and typography, Paragraph/Character styles, Macros, Tabulation, Glyphs, Colors, Frames, Templates, Layers, Gutter styles, Distance models, Descriptors, Boxes adjusted to typography, Associated Collection |
| **About…** | About dialog |

Working commands are wired to real behaviour: image scaling/fit/centre, text case, size steps,
cleaning, search & replace, fill with false text, hyperlinks, alignment, grouping, locking,
merge/divide, duplicate with parameters, visibility, save to catalog, baseline grid and guide
toggles, display modes, EPS export alongside PDF, article XML/text export, printer settings.
Server-only entries (Comms, logfiles, access levels, Arcano/Quay, macros, versioning, spelling
dictionaries) report their real dependency instead of pretending to work.

## Reference library

The **Ref** button (or **About → Reference library…**) opens the extracted Milenium reference data
inside the app:

| Tab | Contents |
| --- | --- |
| Designer labels | 19,887 Spanish → English UI pairs from the Designer module |
| All catalogs | 29,377 unique pairs across all 46 Protec language catalogs |
| Menus | 1,762 original menu/command labels |
| **Live menus** | **The 10 menus captured from the running Designer: 165 items, 56 submenu entries, 24 docked panels, 9 toolbars** |
| Dialogs | 588 dialog titles |
| Data model | 102 tables and 403 columns |
| Classes | 3,111 C++/RTTI classes from the EXE and Protec DLLs |
| SQL | 432 statements from `MensaDll.dll` |
| Preferences | 347 `SPREF` keys in 14 groups |
| Output | 51 ICC profiles / joboptions + Protec registry summary |
| Ghidra | 10 decompiled functions with addresses, strings and pseudocode |
| Features | Full classified feature inventory |
| MensaDll | Framework architecture, dialogs and data-access classes |

All of it is bundled locally in `data/reference-data.js` (≈5 MB) and works offline.

## Quick start

1. Double-click **`LAUNCH.bat`** — or open `index.html` directly.
2. The demo issue opens with three pages and six fictional stories.
3. Drag a story from **Stories** or an image from **Assets** onto the active page.
4. Select a box to edit it in the **Inspector** (right panel).
5. Click **Export PDF**, then choose *Save as PDF*. Keep paper size **Tabloid 11×17 in** and margins **None**,
   and enable **Background graphics** for exact output.

If your browser restricts local files, run **`serve.cmd`** (needs Python) and open
<http://localhost:8123>.

## Keyboard

| Key | Action |
| --- | --- |
| `Ctrl+Z` / `Ctrl+Y` | Undo / redo |
| `Ctrl+S` | Download project JSON |
| `Ctrl+P` | Export PDF |
| `Ctrl+D` | Duplicate selection |
| `Delete` | Delete selection |
| `Esc` | Deselect / close dialog |
| Arrows | Nudge 1 mm |
| `Shift`+Arrows | Nudge 10 mm |
| `Enter` or double-click | Edit text |
| `Ctrl` `+` / `-` / `0` | Zoom in / out / fit |

## Importing real wire copy

**Stories → Import XML** accepts Bernama `BERNAMA_NEWS` files. Recognised fields:

`ID`, `RELEASE_DATE`, `CATEGORY`, `PRIORITY`, `AUTHOR`, `SLUG`, `HEADLINE`, `STORY` (HTML paragraphs),
`INITIAL`. Multiple files and multiple records per file are supported. HTML is sanitised on import.

## Project files

**Save** downloads a `.milenium.json` file containing pages, objects, stories and assets (images are
embedded as data URLs). **Open** restores it. The current document also autosaves to browser storage.

## Scope and honesty

This is an **independent reimplementation**, not the original software and not a wrapper around it.
The shell, navigator, spread canvas and menus were **captured read-only from the running
`7.0.0.16` application** (window tree, docked panes, toolbars and all ten menus). It does **not**
include, and cannot include:

- the Milenium server, LSO/Comms connection, Oracle schema, user accounts or server edition workflow;
- ICC colour management, OutputIntent/PDF-X, CTP/RIP output or the Adobe PDF Library;
- native EPS/PSD rendering or the embedded Chromium (CEF) preview;
- import of Milenium's proprietary page/story databases;
- server-side style sheets or publication-registry data.

Local equivalents are documented above: offline workflow, prepress checks, plate preview,
coverage/TAC, overlap review, QR encoding, ad bookings and local styles.

Demo headlines, body copy and photographs are fictional and generated (the images are inline SVG
placeholders). The bundled fonts are **not** copied from the application; the app uses system fonts.

See **`ANALYSIS.md`** for the REA evidence behind the reconstruction, what was observed, and what
remains unknown. Raw extracts live under `analysis/`, including
[`designer-menus.json`](analysis/designer-menus.json) (live menu capture) and
[`ui-catalog-all.tsv`](analysis/ui-catalog-all.tsv) (29,377 pairs from 46 language catalogs).

No Milenium Designer data was edited, saved or deleted during any of this work.


## Project structure (R1)

```
index.html          shell markup, loads src/state.js + src/app.js (module)
styles.css          classic MFC-style theme
src/                core, model, storage, render, editor, pages, output, ui, state, app
src/layout/         R2 text engine (canvas renderer archived under legacy/r2)
data/reference-data.js   extracted Milenium reference data (offline)
tests/              node-smoke.mjs (static) and smoke.html (browser), plus fixtures
legacy/app.js       pre-modularisation monolith, kept for rollback
docs/               analysis, development plan, technical plan, audit, R1 report
analysis/           read-only extraction evidence
reference/          read-only captures of the installed application
```

### Tests

```
node tests/node-smoke.mjs      # 10 static checks, no dependencies
node tests/layout.test.mjs     # 10 layout-engine checks
```

Open `tests/smoke.html` through a local server for the 14 in-browser checks
(they run the real application in an iframe and print pass/fail):

```
python -m http.server 8136
# http://127.0.0.1:8136/tests/smoke.html
```
