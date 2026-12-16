# Analysis — Milenium Designer 7.0

Reverse-engineering notes behind the **Milenium Rebuild** application. Static analysis only; the
original binary was never executed as part of this analysis.

- **Target:** `C:\Program Files\Protec\Milenium Designer\Milenium Designer.exe`
- **Size:** 128,158,208 bytes
- **SHA-256:** `48eb978318ebfd4e25d5f00eb9e3ebc6ad0aee3986328f3672ea33a27ebfd0a3`
- **Installed product:** Milenium Designer 7.0 (Protec, S.A.), MSI `{B2ECA57D-5C25-4143-A11C-212C7B01C94D}`
- **Host:** Windows x64; capture date 2026-11-18

## Evidence (REA session)

| Evidence | Operation | Result |
| --- | --- | --- |
| `ev_3d66148c776a3b73f14677e4978d670a98678a114349140b8742d4f59f09189e` | `inspect_managed_artifact` | PE32+ x86-64, 5 sections, **no CLI directory** → native, not .NET |
| `ev_35ffe62a3580901d0e0bad02f237b8b632c00cbefb2c1ec2ed892d0d16443880` | `inspect_pe_imports` | 35 DLLs, 4,431 imports, 140 delay imports, `libcef.dll` |
| `ev_1c55c2466cce0b49d9d4bb8ca3d5fd71d9eab7711e927fba74fa261505b945cd` | `inspect_pe_resources` | 4,034 resources, 8,087 directory entries, 12 MB resource section |
| `ev_952e097f76a71befb6832d3c7bdf55f4f12dccd1e78623cf2e218d794547bc0f` | `inspect_binary_hardening` | Unsigned; no ASLR, NX, CFG, HIGH_ENTROPY_VA |
| `ev_b48fdee11adfeda23ce39fffe4648e78a4d40afd8ef50992a9f4a52dddd9d4d3` | `inspect_native_exports` | `CreateRGTree`, `MilCalcularChecksum` |
| `ev_f80f45a51a535be1553bc9236f43b03bf80fbb1a11d6b18c2bac2404ed68b6cb` | `inspect_go_binary` | No Go build info |
| `ev_700023ea749fd8f0ace3c12697086d5eb864d4108413cce624c837199888429f` | `inspect_rust_binary` | No cargo-auditable metadata |

Tool observations are limited to headers, import/resource tables and exports. Native decompilation was
not performed: no Ghidra/IDA/Kuna provider is configured on this host, so pseudocode, call graphs and
function-level behaviour remain **unobserved**.

## What the binary is

A single, statically-linked **native C++/MFC (ATL) application** with Spanish internal naming
(`CGPresen`, `CProtecDatabase`, `CMFoto`, `CParti`, `DameClave`, `AjustesDeSalida`). The delay-loaded
`libcef.dll` confirms an embedded Chromium browser is started on demand.

### Shell and menus (UI Automation capture)

The installed app was launched and captured locally (see `reference/`). The window is an MFC frame
(class `Afx:...`), 1296×1000 px, with a **menu toolbar** labelled `Barra de menú` rather than a
classic Win32 menu (`GetMenu` returns null). Captured top-level menus:

- **System:** Connect…, Disconnect, Open new view, Close view, Filter View…, Refresh (F5),
  Preferences…, Keyboard commands…
- **Actions:** New advance article…, Search for advance article…, Search for contents…,
  View elements in edition, Comms, publication/process views, System Logfile…, Deleted publication
  log…, Global logfile…, MCM Analyzer Reports
- **Settings:** System options, Content type, Publication Type, Dimensions, Hyphenation,
  System Fonts, Dictionary management, System status, Access levels, Alarms, Color management,
  Automatic restart, Default output…, Comms, Metadata, Content management, Digital/Web/Arcano/Quay,
  Management of filters, Preferences Administration, Keyboard commands, Query logfile
- **Window:** open-view list, Close all views, Refresh
- **About…**

Status bar: `Press F1 for help` on the left, version `7.0.0.16` on the right. Startup shows a
**Connect to Database** dialog (connection `milenium_lso`, username, password, Default /
Active Directory options, OK/Cancel). The dialog was cancelled; no credentials were entered and no
server connection was made, so the connected design view could not be observed.

The rebuild mirrors this shell and menu structure, and keeps server-only commands disabled.

### Logged-in shell (read-only capture)

A later capture was taken with the user logged in, without executing a command or opening a page
(see `reference/design/`). The frame then showed:

- A **Navigator** dock titled `The Sun Daily  (avinaash)` with a publication dropdown, pin and close
  buttons, a print/refresh/hierarchy toolbar, and **five coloured view tabs** (tooltips include
  "View by Editions"), followed by a tree of edition templates with lock icons, page counts and
  expand chevrons.
- Hidden docks present in the frame: **Detail view**, **Pending advertisements**, and
  **Measurements and typography**.
- Hidden toolbars present in the frame: **Tools**, **Query bar**, **Radio bar**, **Dummies bar**,
  **Production bar**, **Elements bar**, **General Database bar**, **Text Edition bar**, and
  **Connections bar**. They were not visible in the current preview state.
- The **Window** menu exposes: Tabs, Cascade, Tile horizontally, Tile vertically, Hide the navigator
  (Alt+Enter), Show detail view (Ctrl+Shift+Q), Hide message bar, Search Queries (Ctrl+F9) and
  Comms Queries.
- After login, Actions enables advance-article commands (Ctrl+Alt+A / Ctrl+Alt+S), View elements in
  edition, Comms, publication/import process views and logfiles. Settings relabels several entries
  (Content Types, Publication Types, Hyphenation and justification, System statuses) and exposes
  Color management, Default output, Metadata and Content management as submenus.

The MDI area showed a page preview (advertising artwork) with no rulers or object toolbars. Because
opening a page would change application state, it was left untouched; the **page edit canvas and its
object toolbars/dialogs therefore remain unobserved**.

### String-level feature inventory (81k strings)

A read-only string pass over the executable recovered **81,564 unique strings**, including
**3,172 command-like labels**, **437 dialog titles**, **2,874 C++/RTTI class names** and **34 SQL
table identifiers**. The full classified inventory is in
[`analysis/features.md`](analysis/features.md), with raw data in `analysis/strings-*.txt`,
`analysis/commands.txt` and `analysis/dialog-titles.txt`.

Notable findings:

- The native UI is **Spanish** (menus/dialogs such as `Añadir artículo`, `Planillo`, `Página`,
  `Plancha`, `Ajuste de exportación a PDF`, `Hoja de estilo`), with an English menu-bar
  translation layer (`System`, `Actions`, `Settings`, …).
- **Page/edition model:** editions, sections, supplements, planillos (page plans), page statuses
  (`Página OK`, `En edición`), templates and master templates.
- **Articles/workflow:** advance articles, content types, collections, dossiers, assignments,
  statuses, alarms, version history and metadata.
- **Layout:** frames (marcos), text/image boxes, lines/Bezier strokes, **QR-code boxes**
  (`CLOQR`, `Añadir caja para código QR`), grouping, locking, alignment, grids, layers and image
  channels.
- **Typography:** character and paragraph style sheets, nested styles, kerning/tracking, indents,
  tabs, hyphenation/dictionary, vertical justification, small caps, OpenType glyphs.
- **Images:** JPEG/TIFF/PSD/EPS/PDF, IPTC/XMP, ICC profiles, channels, resolution, brightness/
  contrast/saturation, shadows, EPS→PDF.
- **Ads:** ad bookings, ad groups, pending advertisements, "check advertising" and ad page plans
  (`EDANU`, `EDCAJ`, `EDCIM`, `COMPROBARPUBLICIDAD`).
- **Output:** PDF/EPS export presets, plate separations, overprint, screening angle/lpi, ICC,
  imposition criteria and **print centres** (centros impresores).
- **System/web:** Comms, import/export processes, logfiles, access levels, alarms, metadata,
  Milenium Web / Arcano / Quay / MCM / CMS integration.
- **Data model excerpt:** `EDPAG`, `EDART`, `EDPLA`, `EDANU`, `EDSEC`, `EDEDI`, `EDCON`, `EDFON`,
  `EDCAJ`, `EDCIM`, `EDPGEPLA`, `EDPLAPUB`, `EDPUB`, `EDVARPUB`, `ERESCPUBART`.

These are static string labels, not proof that every feature is reachable without a server licence.
They are the best available map of the Designer's intended surface.

### UI language catalog (19,887 exact pairs)

The installed Common Files include the Designer's complete language table:
`C:\Program Files\Common Files\Protec\Language\MCM_U_Milenium Designer.txt`.

It is a UTF-8 **Spanish → English** catalog with **19,887 pairs**, **19,282 unique English
labels**, **1,762 menu/command labels** and **584 dialog titles**. This is the most reliable source
for the original UI vocabulary (cleaner than binary strings). Extracted files:

- `analysis/ui-pairs.tsv` — Spanish and English side by side
- `analysis/ui-english.txt` / `ui-spanish.txt` — unique labels
- `analysis/ui-menu.txt` — menu and command labels
- `analysis/ui-report.md` — dialog titles and menu/command samples

It confirms the **document-level menu bar** (File, Edit, View, Insert, Format, Tools, Window, Help)
and the associated commands (`Print preview...`, `Properties...`, `Export...`, `Cascade`, `Tile`,
`Save As...`, etc.) that appear once a page document is open — the state that was not reachable in
the read-only shell capture.

### MensaDll architecture and data model

`C:\Program Files\Common Files\Protec\MensaDll.dll` is the shared framework/UI library (19.4 MB).
Read-only extraction recovered **27,829 strings**, **579 RTTI classes**, **75 SQL tables**, **432 SQL
statements** and **185 column/ID identifiers**. A completed Ghidra import reports **45,814
procedures** and **17,551 analyzed strings** across an 8-segment PE (6.9 MB `.text`, 10.6 MB
`.rsrc`). Full detail: [`analysis/mensa-report.md`](analysis/mensa-report.md).

Notable classes:

- Frame/UI: `CProtecMDIFrameWnd`, `CProtecMDIChildWnd`, `CProtecPage`, `CProtecView`,
  `CChildFrameCS4`, `CFotoView`, `CTextoView`, `CProtecPreviewView`, `CProtecTabbedPane`,
  `CProtecDialogBar`, `CProtecSheet`.
- Dialogs: `CAsignarPreferenciasDlg`, `CListadoTHSDlg`, `CMostrarDatosXMPDlg`,
  `CGProImagenesAltaResolucionDlg`, `CDlgEDSIS`, `CAddNotificacion`, `CAsk`.
- Data access: `CProtecDatabase`, `CGConectBD`, `CMiOracleProtecRecordset`,
  `CDatosPlanilloCompleto`, `CDatosPlanilloXML`, `CDatExportImportXML`, `CUtilBD`.

Schema details visible in SQL:

- `EDCON` (content) includes QR properties: `QRACT`, `QRTXT`, `QRTIP`, `QRTAM`, `QRBOR`, `QRFOR`,
  `QRESP`, plus web fields `ANGULOWEB`, `FLIPVWEB`, `FLIPHWEB`, `PDFLINK`.
- `EDCAJ` (frame geometry) stores `X1,X2,Y1,Y2,ANGULO,SKEW`.
- `EDPAG`, `EDPAGEDI`, `EDPLA`, `EDPLAPUB`, `EDPGEPLA`, `EDEDI`, `EDSEC`, `EDTPU`, `EDDIM`,
  `EDESTADOS`, `EDPUB` describe pages, editions, plans and publications.
- `EDANU`/`EDCIM`/ads and `EDDEL` web flags (`ARCANO`, `QUAY`) cover advertising and web channels.
- `EDPREF`/`EDPREFGEN`/`EDBINPREF`/`EDMEN`/`EDMENOPE` store preferences and menu layout.

### Imported modules and what they imply

| Module | Inference |
| --- | --- |
| `MENSADLL.dll` | App framework: `CGPresen`, `CProtecDatabase`, MDI frames, status-bar messages, shared settings |
| `PARTIPRO.dll` | `CParti` hyphenation/dictionary engine (`CrearDiccionario`, `PosicionesPalabrasErroneas`, `TieneDieckmannInstalado`) |
| `CMFOTODLL.dll` | Photo handling: JPEG/PNG, PSD→BMP, EPS→PDF, IPTC/XMP, resolution and shadow (`CMFoto`, `EPS2PDFJOB`, `PDF2BMP`) |
| `MVideo.dll` | Video object support (`CMVideo`) |
| `XercesLib.dll` | XML parsing (Xerces 3.1) for imports/config |
| `DL150PDFL.dll` | Adobe PDF Library — PDF generation/preflight |
| `Unzip54.dll` | Archive extraction (`Wiz_SingleEntryUnzip`) |
| `libcef.dll` (delay) | Embedded browser for web/CMS preview |

### Resources

Custom resource types are present alongside standard icons/bitmaps/strings:

- `CARACTERES` — character/glyph data
- `ICC_COLOR` — colour profiles (several, largest ≈ 3.4 MB)
- `JPG` — bundled preview images
- `PLAYERS` — media/player assets
- `RECURSOSIPAD` — tablet/companion resources
- `WATERMARK` — watermark images
- 242 icon groups (application icons, toolbars, file types)

Payloads are opaque in the static resource inventory; no form/dialog definitions were recovered.

### Local configuration (registry)

`HKCU\Software\Protec,S.A.\AJUSTESDESALIDA\<publication>\<page>` stores print/PDF output presets:

- plate definitions (`Cyan/Magenta/Yellow/Black of process color`) with screen frequency (lpi),
  screen angle, direct-to-plate flags and plate ordering;
- PDF job options: bleed, rotation, overprint, downsampling thresholds, compression, image quality,
  crop marks, hyperlinks, copy count and restriction flags;
- per-publication output directories.

`HKLM\Software\Protec,S.A.\PARTIPRO\PATH` points at the shared dictionary directory.

### Local data formats

- **Wire stories:** Bernama XML (`BERNAMA_NEWS`) with `ID`, `RELEASE_DATE`, `CATEGORY`, `PRIORITY`,
  `AUTHOR`, `SLUG`, `HEADLINE`, `STORY` (HTML paragraphs), `INITIAL`.
- **Caches:** `%APPDATA%\Protec\Cache\MI_<publication>_<KEY>_<page>` (e.g. `DPB`, `DPC`, `THS`,
  `COL`, `FON`), plus `Fonts`, `Images`, `Log_CMS` and `temp\MILDES_*.tmp` working files.
- A magazine-style binary temp document was observed but not decoded.

## Mapping observed capability → rebuild

| Observed (evidence) | Rebuilt |
| --- | --- |
| Page geometry, margins, columns, bleed (print presets) | Page setup + guides, presets, template geometry |
| Story placement and linked text (wire XML) | Story list, drag/one-click placement, linked frames, XML import |
| Typography (MFC text engine, dictionary/hyphenation) | Typeface/size/leading/tracking/align, multi-column flow, CSS hyphenation |
| Photo objects with fit/crop and JPEG/PSD handling | Image frames with cover/contain, zoom, crop offsets, filters |
| Layers, lock/hide, z-order (MDI document model) | Layer panel, lock/hide, arrange controls |
| PDF output with page-size/bleed presets | Print-to-PDF at exact page size |
| Embedded browser preview | Browser-native preview mode (guides/handles hidden) |
| Per-user output settings | Project JSON + browser autosave |

## Deliberately not reconstructed

- Milenium server/LSO protocol, authentication and edition workflow.
- Proprietary page/story database schema (only the XML import format was observable).
- Adobe PDF Library features: preflight, separation output, PDF/X, imposition.
- ICC colour management and plate screening.
- Native photo codecs (PSD/EPS) — browser codecs only.
- CEF-embedded web preview; the rebuild uses a normal browser tab.

## Unknowns

1. The page edit canvas and its object toolbars/dialogs: the logged-in session was in a navigation
   and preview state. Opening a page would change application state, so it was left untouched.
2. Function-level behaviour and internal call graph (no decompiler provider).
3. Whether licence/dongle checks gate features.
4. Exact layout document format (`MILDES_*.tmp` was not decoded).
5. Server-side feature set (editions, page status, CMS integration).
6. Resource payload semantics for `PLAYERS`, `RECURSOSIPAD`, `WATERMARK`.

## Reproducing the analysis

```text
rea.binary_session({})
rea.inspect_managed_artifact({ path, detail: "summary" })
rea.inspect_pe_imports({ path, max_file_bytes: 200000000, detail: "summary" })
rea.inspect_pe_resources({ path, max_file_bytes: 200000000, detail: "summary" })
rea.inspect_binary_hardening({ path, max_file_bytes: 200000000, detail: "summary" })
rea.inspect_native_exports({ path, max_file_bytes: 200000000 })
```

`path` = the installed executable above. Outputs are retained in the REA session under the Evidence
IDs listed at the top. Registry and `%APPDATA%` observations are local filesystem/registry reads, not
REA Evidence.

## Legal note

This is a clean-room reimplementation for interoperability and study. No code, fonts, icons or
proprietary data from the original application are copied into the rebuild; demo articles and images
are generated. Milenium and Protec are trademarks of their respective owners.
