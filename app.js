/* Milenium Rebuild — editorial layout studio
 * A working reconstruction of the core Milenium Designer pagination workflow:
 * pages, guides, linked text frames, images, layers, wire-story import, PDF export.
 */
(() => {
  "use strict";

  /* ------------------------------------------------------------------ */
  /* Constants                                                           */
  /* ------------------------------------------------------------------ */

  const MM = 96 / 25.4;               // css px per millimetre at 96 dpi
  const PT = 96 / 72;                 // css px per point at 96 dpi
  const LS_KEY = "milenium.rebuild.doc.v2";
  const SNAP_MM = 2;

  const PAGE_PRESETS = {
    tabloid:   { width: 279.4, height: 431.8, label: "Tabloid 11×17 in" },
    broadsheet:{ width: 380,   height: 578,   label: "Broadsheet" },
    a3:        { width: 297,   height: 420,   label: "A3" },
    a4:        { width: 210,   height: 297,   label: "A4" }
  };

  // Section plan captured from the navigator of the installed Designer.
  const STANDARD_SECTIONS = [
    ["Frontpage", 1],
    ["News without Borders", 5],
    ["World", 3],
    ["Speak Up", 2],
    ["Property Take", 1],
    ["Sunbiz", 8],
    ["LYFE", 6],
    ["Sun Connect", 1],
    ["Sports", 3],
    ["Media & Marketing", 0],
    ["Community", 1]
  ];

  const SECTION_INITIALS = ["zali", "MAX", "JEng", "jOe", "kana", "Dzul", "Zikry"];
  // Page names read from the navigator of TSD_19112026 (author initials per page).
  const PAGE_NAMES = {
    1: "Page 1-zali", 2: "Page 2 - MAX", 3: "Page 3 - JEng", 4: "Page 4 - jOe", 5: "Page 5 - kana",
    6: "Page 6-Dzul", 7: "Page 7-Dzul", 8: "Page 8 - jOe", 9: "Page 9 - JEng", 10: "Page 10-zali",
    11: "Page 11 - MAX", 12: "Page 12 - zA", 13: "Page 13 - kana", 14: "Page 14-Dzul", 15: "Page 15 - JEng",
    16: "Page 16 - MAX", 17: "Page 17-zali", 18: "Page 18 - JEng", 19: "Page 19 - jOe", 20: "Page 20 - kana",
    21: "Page 21 - MAX", 22: "Page 22 - zA", 23: "Page 23 - kana", 24: "Page 24-Dzul", 25: "Page 25 - MAX",
    27: "Page 27 - Zikry", 28: "Page 28 - Zikry", 29: "Page 29 - Zikry", 30: "Page 30 - Zikry"
  };
  const pageLabel = (n) => PAGE_NAMES[n] || ("Page " + n + " - " + SECTION_INITIALS[(n - 1) % SECTION_INITIALS.length]);

  const FONTS = [
    { id: "georgia", label: "Georgia (serif)", css: "Georgia, 'Times New Roman', serif" },
    { id: "times", label: "Times New Roman", css: "'Times New Roman', Times, serif" },
    { id: "garamond", label: "Garamond", css: "Garamond, 'EB Garamond', Georgia, serif" },
    { id: "arial", label: "Arial", css: "Arial, Helvetica, sans-serif" },
    { id: "arialnarrow", label: "Arial Narrow", css: "'Arial Narrow', 'Helvetica Neue Condensed', Arial, sans-serif" },
    { id: "segoe", label: "Segoe UI", css: "'Segoe UI', Tahoma, sans-serif" },
    { id: "impact", label: "Impact (display)", css: "Impact, 'Haettenschweiler', 'Arial Black', sans-serif" }
  ];

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ------------------------------------------------------------------ */
  /* Utilities                                                           */
  /* ------------------------------------------------------------------ */

  const uid = (p = "o") => p + Math.random().toString(36).slice(2, 9);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const num = (v, fallback = 0) => (Number.isFinite(+v) ? +v : fallback);
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const fmt = (v, d = 1) => {
    const n = num(v);
    return (Math.round(n * Math.pow(10, d)) / Math.pow(10, d)).toString();
  };
  const words = (html) => {
    const t = String(html || "").replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/gi, " ");
    return (t.match(/[A-Za-z0-9\u00C0-\u024F']+/g) || []).length;
  };
  const today = () => new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

  // Milenium names editions "TSD_<DDMMYYYY> MasterCopy" (publication code + edition date).
  function editionNameFor(d) {
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return "TSD_" + dd + mm + yyyy + " MasterCopy";
  }

  const isoDate = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  function sanitizeHtml(html) {
    const tpl = document.createElement("template");
    tpl.innerHTML = String(html || "");
    tpl.content.querySelectorAll("script,style,iframe,object,embed,link,meta,form,input,button,textarea,select").forEach((n) => n.remove());
    tpl.content.querySelectorAll("*").forEach((el) => {
      for (const attr of [...el.attributes]) {
        if (/^on/i.test(attr.name)) el.removeAttribute(attr.name);
        if ((attr.name === "href" || attr.name === "src") && /^\s*(javascript|data:text\/html)/i.test(attr.value)) {
          el.removeAttribute(attr.name);
        }
      }
    });
    return tpl.innerHTML;
  }

  function plainToHtml(text) {
    return String(text || "").split(/\n{2,}/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");
  }

  function download(name, text, mime = "application/json") {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  let toastTimer = null;
  function toast(message, ms = 2600) {
    const el = $("#toast");
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, ms);
  }

  /* ------------------------------------------------------------------ */
  /* Demo content                                                        */
  /* ------------------------------------------------------------------ */

  function svgPhoto(kind) {
    const base = {
      city: ["#1d2b45", "#4c6b8a", "#c8a26a"],
      hall: ["#2a2118", "#7a5c3a", "#d9c7a1"],
      pitch: ["#10281c", "#2f6b45", "#cfe0a8"],
      market: ["#301a1c", "#8a4a3c", "#e0b382"]
    }[kind] || ["#222", "#555", "#aaa"];

    const scenes = {
      city: `<path d="M0 430 L0 270 L90 270 L90 200 L170 200 L170 300 L230 300 L230 160 L310 160 L310 250 L390 250 L390 120 L470 120 L470 230 L560 230 L560 180 L650 180 L650 300 L730 300 L730 210 L820 210 L820 430 Z" fill="rgba(0,0,0,.55)"/>
        <g fill="rgba(255,235,190,.75)"><rect x="120" y="230" width="8" height="10"/><rect x="140" y="250" width="8" height="10"/><rect x="260" y="190" width="8" height="10"/><rect x="290" y="210" width="8" height="10"/><rect x="420" y="150" width="8" height="10"/><rect x="450" y="180" width="8" height="10"/><rect x="600" y="220" width="8" height="10"/><rect x="650" y="250" width="8" height="10"/><rect x="760" y="240" width="8" height="10"/></g>`,
      hall: `<path d="M0 430 L160 180 L660 180 L820 430 Z" fill="rgba(0,0,0,.35)"/>
        <g fill="rgba(255,245,220,.82)"><rect x="190" y="250" width="42" height="180"/><rect x="260" y="250" width="42" height="180"/><rect x="330" y="250" width="42" height="180"/><rect x="470" y="250" width="42" height="180"/><rect x="540" y="250" width="42" height="180"/><rect x="610" y="250" width="42" height="180"/></g>
        <rect x="370" y="120" width="80" height="70" fill="rgba(0,0,0,.45)"/>`,
      pitch: `<rect x="0" y="300" width="820" height="130" fill="rgba(255,255,255,.12)"/>
        <circle cx="410" cy="330" r="52" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3"/>
        <path d="M0 340 L820 340" stroke="rgba(255,255,255,.35)" stroke-width="2"/>
        <g fill="rgba(0,0,0,.55)"><circle cx="230" cy="330" r="14"/><circle cx="300" cy="312" r="14"/><circle cx="360" cy="350" r="14"/><circle cx="470" cy="300" r="14"/><circle cx="540" cy="340" r="14"/><circle cx="610" cy="318" r="14"/></g>`,
      market: `<path d="M0 300 L110 230 L220 300 L330 220 L440 300 L550 240 L660 300 L770 235 L820 300 L820 430 L0 430 Z" fill="rgba(0,0,0,.35)"/>
        <g fill="rgba(255,230,200,.85)"><rect x="120" y="330" width="120" height="58"/><rect x="300" y="318" width="140" height="70"/><rect x="510" y="336" width="150" height="52"/></g>
        <g fill="rgba(0,0,0,.35)"><circle cx="250" cy="380" r="12"/><circle cx="470" cy="385" r="12"/><circle cx="690" cy="380" r="12"/></g>`
    }[kind] || "";

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="560" viewBox="0 0 820 560">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${base[0]}"/><stop offset=".6" stop-color="${base[1]}"/><stop offset="1" stop-color="${base[2]}"/>
        </linearGradient>
        <linearGradient id="v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="rgba(0,0,0,0)"/><stop offset="1" stop-color="rgba(0,0,0,.35)"/>
        </linearGradient>
      </defs>
      <rect width="820" height="560" fill="url(#g)"/>
      ${scenes}
      <rect width="820" height="560" fill="url(#v)"/>
      <text x="34" y="524" font-family="Arial, sans-serif" font-size="20" letter-spacing="4" fill="rgba(255,255,255,.78)">PHOTO — REBUILD PREVIEW</text>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  const DEMO_STORIES = [
    {
      headline: "City unveils riverfront masterplan after two-year review",
      category: "METRO", author: "Nadia Rahman", slug: "RIVERFRONT-PLAN",
      body: `<p>The waterfront will be reworked in three stages, beginning with the pedestrian promenade and flood defences, under a plan approved by the city council on Tuesday.</p>
      <p>Officials said the first stage would open in 2029 and would reconnect two neighbourhoods that have been separated by freight traffic for more than a decade.</p>
      <p>The blueprint also sets aside land for a public market, a ferry terminal and 1,400 homes, a third of which are designated affordable.</p>
      <p>Residents will be consulted on the detailed design early next year. Work on the river wall is expected to start after the monsoon season.</p>`
    },
    {
      headline: "Factories turn to smaller batches as orders shift online",
      category: "BUSINESS", author: "Daniel Wong", slug: "FACTORY-BATCHES",
      body: `<p>Manufacturers in the region are retooling production lines for shorter runs as retailers cut inventory and order closer to the selling season.</p>
      <p>Three plants contacted for this report said average batch sizes have fallen by a fifth in two years, while the number of design changes has doubled.</p>
      <p>Consultants argue the shift favours smaller operators that can change tooling quickly, but it also puts pressure on margins.</p>`
    },
    {
      headline: "Late equaliser keeps title race alive",
      category: "SPORT", author: "Faizal Ismail", slug: "TITLE-RACE",
      body: `<p>A header in the fourth minute of stoppage time rescued a point and left the title race open with four matches to play.</p>
      <p>The visitors had controlled the first half and led through a low drive from the edge of the area, before a second-half switch to a back three changed the shape of the game.</p>
      <p>Both managers agreed the result was fair. "We were patient, and the goal came from the one thing we practised all week," the home coach said.</p>`
    },
    {
      headline: "Hospitals add evening clinics to cut waiting lists",
      category: "HEALTH", author: "Priya Menon", slug: "EVENING-CLINICS",
      body: `<p>Six hospitals will run outpatient clinics until 9pm from next month in an attempt to reduce backlogs built up over the past three years.</p>
      <p>Health officials said the pilot would cover cardiology, orthopaedics and diagnostic imaging, with staff paid overtime rather than new hires.</p>
      <p>Unions welcomed the plan but warned that it would not work without additional laboratory capacity.</p>`
    },
    {
      headline: "Regional rail link clears final planning hurdle",
      category: "METRO", author: "Nadia Rahman", slug: "RAIL-LINK",
      body: `<p>The proposed express link between the airport and the central business district has received the last of its planning approvals, clearing the way for construction to begin in March.</p>
      <p>The line will run largely underground, with three new stations and a journey time of 24 minutes end to end.</p>
      <p>Opponents of the route say the cost per passenger remains too high, and have asked for an independent audit before tunnelling starts.</p>`
    },
    {
      headline: "Markets steady as central bank holds rates",
      category: "BUSINESS", author: "Daniel Wong", slug: "RATES-HOLD",
      body: `<p>Stocks closed little changed after the central bank kept its benchmark rate unchanged and signalled that it saw no immediate need to move.</p>
      <p>The currency firmed slightly against the dollar, while bond yields eased at the short end of the curve.</p>
      <p>Economists expect the first cut in the second quarter if inflation continues to slow.</p>`
    }
  ];

  const DEMO_EXTRA = [
    `<p>The transport committee also approved a study of bus priority lanes on the eastern approach, with findings due before the summer recess. Business groups have asked for a phased construction schedule so deliveries can continue.</p>
     <p>“This is the last large piece of undeveloped river frontage in the city,” the planning chair said. “We are not going to get another chance to get it right.”</p>
     <p>A public exhibition of the designs will open at the old customs house next month, and the authority has promised a live model of the flood defences.</p>`,
    `<p>Bank analysts say the change is partly cyclical and partly structural: online sales now account for a larger share of orders, and returns are handled closer to the customer.</p>
     <p>One family-owned toolmaker has cut its minimum order from 5,000 units to 800 and reports a 12 per cent rise in repeat business. “We stopped chasing volume and started chasing speed,” its managing director said.</p>
     <p>Industry bodies are asking for training subsidies to help smaller suppliers adopt the software that makes short runs economic.</p>`,
    `<p>The equaliser came from a corner won after a deflected shot, and the visiting keeper could only push the ball on to the head of the unmarked centre-back.</p>
     <p>Both sides now face two away matches in eight days. The visitors travel with a full squad; the home side will assess two hamstring injuries before the weekend.</p>
     <p>The result leaves three teams within four points at the top, with goal difference likely to decide the title if the leaders drop points in their game in hand.</p>`,
    `<p>The pilot will be reviewed after six months, with waiting times, staff absence and patient satisfaction published each quarter.</p>
     <p>“Evening clinics only help if the diagnostics are open too,” a union representative said. “Otherwise we are just moving the queue from the corridor to the car park.”</p>
     <p>Two of the hospitals will also open a weekend imaging service, funded from the same budget, and a nurse-led follow-up clinic for patients discharged after surgery.</p>`,
    `<p>The project has been delayed twice by disputes over land acquisition and by a redesign of the station box beneath the old market.</p>
     <p>Officials estimate 38,000 passengers a day by 2032, with fares set at the same level as the existing airport bus. The audit requested by opponents would report before the first tunnel boring machine is ordered.</p>
     <p>Residents along the eastern alignment have asked for noise barriers and a commitment that construction traffic will not use residential streets.</p>`,
    `<p>The central bank said domestic demand remained resilient and that it would watch service inflation and wage settlements before changing course.</p>
     <p>Property shares led the gains, while exporters were mixed as the currency recovered some of last week's losses.</p>
     <p>Analysts will now focus on next month's budget for any change to fuel subsidies, which have been the largest single pressure on the fiscal deficit.</p>`
  ];

  function demoAssets() {
    return [
      { id: uid("a"), name: "riverfront.jpg", src: svgPhoto("city") },
      { id: uid("a"), name: "council-hall.jpg", src: svgPhoto("hall") },
      { id: uid("a"), name: "night-match.jpg", src: svgPhoto("pitch") },
      { id: uid("a"), name: "market.jpg", src: svgPhoto("market") }
    ];
  }

  function storyBodyHtml(story) {
    return sanitizeHtml(story.body || plainToHtml(story.text || ""));
  }

  function makeStory(o) {
    const s = {
      id: uid("s"),
      headline: o.headline || "Untitled story",
      category: (o.category || "NEWS").toUpperCase(),
      author: o.author || "Staff",
      slug: o.slug || "",
      date: o.date || today(),
      source: o.source || "Desk",
      body: sanitizeHtml(o.body || ""),
      html: ""
    };
    s.html = storyBodyHtml(s);
    s.words = words(s.headline + " " + s.html);
    return s;
  }

  /* ------------------------------------------------------------------ */
  /* Model                                                               */
  /* ------------------------------------------------------------------ */

  let doc = null;
  const ui = {
    pageIndex: 0,
    selection: [],
    zoom: 0.42,
    snap: true,
    preview: false,
    showGuides: true,
    tab: "pages",
    editorOpen: false,
    connected: false,
    storyQuery: "",
    filter: { text: true, image: true, shape: true },
    navigatorVisible: true,
    tabsVisible: true,
    detailVisible: false,
    toolbarVisible: false,
    messageBarVisible: false,
    publication: "The Sun Daily",
    expandedSections: new Set(),
    sectionsInitialized: false,
    spellTyping: true,
    lockGuides: false,
    baselineGrid: false,
    smartGuides: true,
    runaround: true,
    modules: true,
    visualInd: true,
    workspace: true,
    invisibleChars: false,
    gexceeded: false,
    textInternet: false,
    advertising: true,
    partialImages: false,
    displayMode: "normal",
    clipboard: [],
    outlines: false,
    expandedClosed: new Set()
  };

  const MENUS = {
    system: [
      { label: "Connect...", cmd: "connect" },
      { label: "Disconnect", cmd: "disconnect", disabled: () => !ui.connected },
      { sep: true },
      { label: "Open new view", cmd: "newview" },
      { label: "Close view", cmd: "closeview" },
      { label: "Filter View...", cmd: "filter" },
      { label: "Refresh", cmd: "refresh", sc: "F5" },
      { sep: true },
      { label: "Preferences...", cmd: "prefs" },
      { label: "Keyboard commands...", cmd: "keys" },
      { sep: true },
      { label: "The Sun Daily  (avinaash)", cmd: "pubinfo", check: () => true }
    ],
    actions: [
      { label: "New advance article...", cmd: "newarticle" },
      { label: "Search for advance articles...", cmd: "searcharticle", sc: "Ctrl+Alt+A" },
      { label: "Search for contents...", cmd: "searchcontents", sc: "Ctrl+Alt+S" },
      { sep: true },
      { label: "View elements in edition", cmd: "viewElements", sub: [
        { label: "In system...", cmd: "elementsSystem" },
        { label: "Own...", cmd: "elementsOwn" }
      ] },
      { label: "Comms", cmd: "server", sub: [
        { label: "Server status...", cmd: "server" },
        { label: "Messages...", cmd: "server" }
      ] },
      { sep: true },
      { label: "View active processes of publication on the Web...", cmd: "server" },
      { label: "See active import processes...", cmd: "server" },
      { sep: true },
      { label: "System Logfile...", cmd: "syslog" },
      { label: "Deleted publication logfile...", cmd: "syslog" },
      { label: "Global logfile...", cmd: "syslog" },
      { sep: true },
      { label: "MCM Analyzer Reports", cmd: "mcmReports" },
      { sep: true },
      { label: "Export as EPS...", cmd: "exportEps" },
      { label: "Export as PDF...", cmd: "exportpdf" },
      { sep: true },
      { label: "Printer settings...", cmd: "printerSettings" },
      { label: "Print preview", cmd: "printpreview" },
      { label: "Print...", cmd: "printdoc", sc: "Ctrl+P" }
    ],
    edit: [
      { label: "Undo", cmd: "undo", sc: "Ctrl+Z" },
      { label: "Redo", cmd: "redo", sc: "Ctrl+Y" },
      { sep: true },
      { label: "Cut", cmd: "cut", sc: "Ctrl+X" },
      { label: "Copy", cmd: "copy", sc: "Ctrl+C" },
      { label: "Paste", cmd: "paste", sc: "Ctrl+V" },
      { label: "Special paste", cmd: "specialPaste", sub: [
        { label: "Text only", cmd: "pasteText" },
        { label: "With format", cmd: "pasteFormat" },
        { label: "As image", cmd: "pasteImage" }
      ] },
      { label: "Select All", cmd: "selectall", sc: "Ctrl+L" },
      { label: "Cancel selection", cmd: "cancelSelection" },
      { sep: true },
      { label: "Get text...", cmd: "gettext", sc: "Ctrl+A" },
      { label: "Get image...", cmd: "getimage", sc: "Ctrl+F" },
      { label: "Save the created edition", cmd: "saveedition", sc: "Ctrl+S" },
      { sep: true },
      { label: "Import article...", cmd: "importArticle" },
      { label: "Export article as XML...", cmd: "exportXml" },
      { label: "Export article as text...", cmd: "exportText" },
      { label: "Withdraw article...", cmd: "withdrawArticle" }
    ],
    image: [
      { label: "Increase Scale", cmd: "imgScaleUp", sc: "Ctrl+Alt+Shift+K" },
      { label: "Reduce Scale", cmd: "imgScaleDown", sc: "Ctrl+Alt+Shift+L" },
      { label: "Actual size", cmd: "imgActual", sc: "Ctrl+Alt+Shift+M" },
      { label: "Center", cmd: "imgCenter", sc: "Ctrl+Shift+M" },
      { label: "Fit", cmd: "imagefit", sc: "Ctrl+Shift+F" },
      { label: "Fit maintaining proportions", cmd: "imgFitProp", sc: "Ctrl+Alt+Shift+F" },
      { label: "Fill box maintaining proportions", cmd: "imgFillProp", sc: "Ctrl+Alt+F" },
      { sep: true },
      { label: "Image layers...", cmd: "imageLayers" },
      { label: "Image properties...", cmd: "imageprops" },
      { label: "Color management...", cmd: "color" },
      { sep: true },
      { label: "Recover original image", cmd: "recoverImage" },
      { sep: true },
      { label: "Export image...", cmd: "exportImage" }
    ],
    text: [
      { label: "Character...", cmd: "character", sc: "Ctrl+Shift+D" },
      { label: "Paragraph...", cmd: "paragraph", sc: "Ctrl+Shift+R" },
      { sep: true },
      { label: "Hyphenation...", cmd: "hyphenation" },
      { label: "Search/Replace...", cmd: "searchreplace", sc: "Ctrl+B" },
      { label: "Uppercase/Lowercase", cmd: "textCase", sub: [
        { label: "UPPERCASE", cmd: "case:upper" },
        { label: "lowercase", cmd: "case:lower" },
        { label: "Capitalize", cmd: "case:title" },
        { label: "Sentence case", cmd: "case:sentence" }
      ] },
      { label: "Change size", cmd: "textSize", sub: [
        { label: "Increase 1 pt", cmd: "size:+1" },
        { label: "Increase 10%", cmd: "size:+10" },
        { label: "Reduce 1 pt", cmd: "size:-1" },
        { label: "Reduce 10%", cmd: "size:-10" }
      ] },
      { label: "Clean", cmd: "textClean", sub: [
        { label: "Remove formats", cmd: "clean:format" },
        { label: "Remove empty paragraphs", cmd: "clean:empty" },
        { label: "Remove double spaces", cmd: "clean:spaces" }
      ] },
      { label: "Insert special characters", cmd: "specialChars", sub: [
        { label: "Em dash \u2014", cmd: "char:\u2014" },
        { label: "En dash \u2013", cmd: "char:\u2013" },
        { label: "Bullet \u2022", cmd: "char:\u2022" },
        { label: "Ellipsis \u2026", cmd: "char:\u2026" },
        { label: "Paragraph \u00b6", cmd: "char:\u00b6" }
      ] },
      { sep: true },
      { label: "Spelling and grammar...", cmd: "spelling", sc: "Ctrl+F6" },
      { label: "Personal dictionaries...", cmd: "personalDict" },
      { label: "Rules administrator...", cmd: "rulesAdmin" },
      { label: "Check spelling and grammar while typing.", cmd: "spellTyping", sc: "Ctrl+Alt+R", check: () => ui.spellTyping },
      { sep: true },
      { label: "Fill with false text", cmd: "fillFalse", sc: "Alt+T" },
      { sep: true },
      { label: "Hyperlinks", cmd: "hyperlinks", sub: [
        { label: "Insert hyperlink...", cmd: "hyperlink:insert" },
        { label: "Remove hyperlink", cmd: "hyperlink:remove" }
      ] },
      { label: "Notes", cmd: "notes", sub: [
        { label: "Insert note...", cmd: "note:insert" },
        { label: "Show notes", cmd: "note:show" }
      ] },
      { label: "Variables", cmd: "variables", sub: [
        { label: "Publication name", cmd: "var:pub" },
        { label: "Page number", cmd: "var:page" },
        { label: "Date", cmd: "var:date" }
      ] },
      { label: "Macros", cmd: "macros", sub: [
        { label: "Run macro...", cmd: "macro:run" },
        { label: "Record macro...", cmd: "macro:record" }
      ] },
      { label: "Insert barcode", cmd: "barcode", sub: [
        { label: "QR box...", cmd: "insertqr" },
        { label: "EAN-13...", cmd: "barcode:ean" }
      ] },
      { label: "Versioning", cmd: "versioning", sub: [
        { label: "Create version...", cmd: "version:new" },
        { label: "Compare versions...", cmd: "version:compare" }
      ] },
      { sep: true },
      { label: "Draw the outlines", cmd: "outlines" }
    ],
    item: [
      { label: "Modify", cmd: "modify" },
      { label: "Drop shadow...", cmd: "dropshadow" },
      { label: "Mode", cmd: "itemMode", sub: [
        { label: "Normal", cmd: "mode:normal" },
        { label: "Transparent", cmd: "mode:transparent" },
        { label: "Multiply", cmd: "mode:multiply" },
        { label: "Overprint", cmd: "mode:overprint" }
      ] },
      { label: "Content", cmd: "itemContent", sub: [
        { label: "Text", cmd: "content:text" },
        { label: "Image", cmd: "content:image" },
        { label: "Advertisement", cmd: "content:ad" },
        { label: "Nothing", cmd: "content:none" }
      ] },
      { sep: true },
      { label: "Merge", cmd: "merge" },
      { label: "Divide", cmd: "divide" },
      { sep: true },
      { label: "Edit Form", cmd: "editForm", sc: "F10" },
      { sep: true },
      { label: "Duplicate", cmd: "duplicate", sc: "Ctrl+D" },
      { label: "Duplicate with parameters", cmd: "dupParams", sc: "Ctrl+Alt+D" },
      { sep: true },
      { label: "Send behind", cmd: "sendBehind", sc: "Alt+Page Down" },
      { label: "Send to back", cmd: "order:back", sc: "Alt+End" },
      { label: "Bring forward", cmd: "bringForward", sc: "Alt+Page Up" },
      { label: "Bring to front", cmd: "order:front", sc: "Alt+Home" },
      { sep: true },
      { label: "Spacing and alignment", cmd: "spacingAlign", sc: "Ctrl+Alt+Y" },
      { sep: true },
      { label: "Group", cmd: "group", sc: "Ctrl+G" },
      { label: "Ungroup", cmd: "ungroup", sc: "Ctrl+U" },
      { sep: true },
      { label: "Lock", cmd: "lock", sc: "F6" },
      { sep: true },
      { label: "Vertical Adjustment", cmd: "vadjust", sub: [
        { label: "Top", cmd: "va:top" },
        { label: "Center", cmd: "va:center" },
        { label: "Bottom", cmd: "va:bottom" },
        { label: "Justified", cmd: "va:justify" }
      ] },
      { sep: true },
      { label: "Add box for the QR code...", cmd: "insertqr" },
      { sep: true },
      { label: "Visibility conditions...", cmd: "visibility" },
      { label: "Save in catalog...", cmd: "saveCatalog" }
    ],
    settings: [
      { label: "System options", cmd: "systemOptions" },
      { label: "Content Types", cmd: "contentTypes" },
      { label: "Publication Types", cmd: "publicationTypes" },
      { sep: true },
      { label: "Dimensions", cmd: "dimensions" },
      { label: "Hyphenation and justification", cmd: "hyphenation" },
      { label: "System Fonts", cmd: "fonts" },
      { label: "Dictionary management", cmd: "dictionary" },
      { label: "System statuses", cmd: "status" },
      { sep: true },
      { label: "Access levels", cmd: "serverInfo" },
      { label: "Alarms", cmd: "serverInfo" },
      { sep: true },
      { label: "Color management", cmd: "color" },
      { label: "Default output adjustments", cmd: "output" },
      { label: "Comms", cmd: "server" },
      { sep: true },
      { label: "Metadata", cmd: "metadata" },
      { label: "Content management", cmd: "server" },
      { label: "Digital channels", cmd: "server" },
      { sep: true },
      { label: "Arcano", cmd: "arcano" },
      { label: "Quay", cmd: "quay" },
      { sep: true },
      { label: "Management of filters", cmd: "filter" },
      { label: "Preferences Administration", cmd: "prefs" },
      { label: "Keyboard commands", cmd: "keys" },
      { sep: true },
      { label: "Query logfile", cmd: "queryLog" }
    ],
    display: [
      { label: "Update", cmd: "refresh", sc: "F5" },
      { label: "Expansion", cmd: "expansion", sub: [
        { label: "Expand all", cmd: "expandAll" },
        { label: "Collapse all", cmd: "collapseAll" }
      ] },
      { label: "Display mode", cmd: "displayMode", sc: "Ctrl+Alt+T", sub: [
        { label: "Fast", cmd: "dismode:fast" },
        { label: "Normal", cmd: "dismode:normal" },
        { label: "High quality", cmd: "dismode:hq" },
        { label: "Text only", cmd: "dismode:text" }
      ] },
      { sep: true },
      { label: "Test adjustment...", cmd: "testAdjust" },
      { label: "Test colors", cmd: "testColors" },
      { sep: true },
      { label: "Display by status", cmd: "byStatus", sc: "Ctrl+E" },
      { label: "Display author", cmd: "byAuthor", sc: "Ctrl+Shift+A" },
      { sep: true },
      { label: "Show rules", cmd: "showRules" },
      { label: "Display guides", cmd: "guides", sc: "Alt+F7", check: () => ui.showGuides },
      { label: "Attraction to guides", cmd: "snap", check: () => ui.snap },
      { label: "Lock guides", cmd: "lockGuides", check: () => ui.lockGuides },
      { label: "Display baseline grid", cmd: "baselineGrid", sc: "Ctrl+F7", check: () => ui.baselineGrid },
      { label: "Smart guides", cmd: "smartGuides", check: () => ui.smartGuides },
      { sep: true },
      { label: "Display runaround", cmd: "runaround", sc: "F7", check: () => ui.runaround },
      { label: "Display modules", cmd: "modules", sc: "Shift+F7", check: () => ui.modules },
      { label: "Display visual indicators", cmd: "visualInd", sc: "Alt+Shift+I", check: () => ui.visualInd },
      { label: "Display workspace", cmd: "workspace", sc: "Ctrl+J", check: () => ui.workspace },
      { sep: true },
      { label: "Display invisible characters", cmd: "invisibleChars", sc: "Ctrl+I", check: () => ui.invisibleChars },
      { label: "Display gexceeded text", cmd: "gexceeded", sc: "Ctrl+F8", check: () => ui.gexceeded },
      { label: "Display text for Internet", cmd: "textInternet", sc: "Ctrl+T", check: () => ui.textInternet },
      { sep: true },
      { label: "Display advertising", cmd: "advertising", check: () => ui.advertising },
      { label: "Display images that do not occupy the entire box", cmd: "partialImages", check: () => ui.partialImages },
      { sep: true },
      { label: "Page or plate information box", cmd: "pagePlateInfo", sub: [
        { label: "Show page information", cmd: "plate:page" },
        { label: "Show plate information", cmd: "plate:plate" }
      ] }
    ],
    window: [
      { label: "Tabs", cmd: "tabs", check: () => ui.tabsVisible },
      { label: "Cascade", cmd: "cascade" },
      { label: "Tile horizontally", cmd: "tileH" },
      { label: "Tile vertically", cmd: "tileV" },
      { sep: true },
      { label: "Hide the navigator", cmd: "toggleNav", sc: "Alt+Enter", check: () => !ui.navigatorVisible },
      { label: "Show detail view", cmd: "toggleDetail", sc: "Ctrl+Shift+D" },
      { label: "Hide message bar", cmd: "toggleMessageBar", check: () => !ui.messageBarVisible },
      { sep: true },
      { label: "Search Queries", cmd: "searchQueries", sc: "Ctrl+F9" },
      { label: "Comms Queries", cmd: "server" },
      { sep: true },
      { label: "Catalog", cmd: "panel:assets", sc: "F4" },
      { label: "Tools", cmd: "toggleDetail", sc: "F6" },
      { label: "Measurements and typography", cmd: "toggleDetail", sc: "F5" },
      { sep: true },
      { label: "Paragraph styles", cmd: "styles:paragraph", sc: "F11" },
      { label: "Character styles", cmd: "styles:character", sc: "Shift+F11" },
      { label: "Macros", cmd: "styles:macros", sc: "Ctrl+Shift+F11" },
      { label: "Tabulation", cmd: "styles:tabulation", sc: "Ctrl+F11" },
      { label: "Glyphs", cmd: "styles:glyphs" },
      { label: "Colors", cmd: "styles:colors", sc: "F12" },
      { label: "Frames", cmd: "styles:frames", sc: "Ctrl+F12" },
      { label: "Templates", cmd: "panel:templates", sc: "Ctrl+Shift+F12" },
      { label: "Layers", cmd: "panel:layers" },
      { label: "Gutter styles", cmd: "styles:gutter", sc: "Shift+F12" },
      { label: "Distance models between boxes", cmd: "styles:distance", sc: "Shift+F10" },
      { label: "Descriptors", cmd: "styles:descriptors" },
      { label: "Boxes adjusted to typography", cmd: "styles:boxes" },
      { label: "Associated Collection", cmd: "styles:associated" }
    ],
    about: [
      { label: "About...", cmd: "about" },
      { sep: true },
      { label: "Reference library...", cmd: "reference" }
    ]
  };

  let history = [];
  let future = [];
  let lastSaved = null;
  let autosaveTimer = null;
  let editingStoryId = null;

  const page = () => doc.pages[ui.pageIndex] || doc.pages[0];
  const selectedObjects = () => page().objects.filter((o) => ui.selection.includes(o.id));
  const objectById = (id) => page().objects.find((o) => o.id === id);
  const storyById = (id) => doc.stories.find((s) => s.id === id);
  const assetById = (id) => doc.assets.find((a) => a.id === id);

  function defaultPage(width, height, name, template) {
    const p = {
      id: uid("p"),
      name: name || "Page " + (doc ? doc.pages.length + 1 : 1),
      section: "News",
      status: "Design",
      width: width || PAGE_PRESETS.tabloid.width,
      height: height || PAGE_PRESETS.tabloid.height,
      margin: { t: 12, r: 12, b: 14, l: 12 },
      columns: 5,
      gutter: 5,
      bleed: 3,
      background: "#ffffff",
      objects: []
    };
    if (template) applyTemplate(p, template, true);
    return p;
  }

  function newDocument() {
    const d = {
      name: editionNameFor(new Date()),
      editionDate: isoDate(),
      issue: "Working issue · " + today(),
      hyphenation: true,
      output: { preset: "PDF", bleed: 3, cropMarks: true, separations: false, resolution: 300 },
      meta: { author: "", keywords: "" },
      pages: [],
      stories: [],
      assets: demoAssets(),
      editions: [
        { name: "TSD_02112026 MasterCopy", pages: 6 },
        { name: "TSD_01112026 MasterCopy", pages: 24 },
        { name: "TS_11062024 MasterCopy", pages: 32 },
        { name: "Test_epaper_protec", pages: 16 },
        { name: "Test A4", pages: 4 },
        { name: "template 24 pages Full Wrap", pages: 24 },
        { name: "template 24 pages", pages: 24 },
        { name: "Sample MockUp (Marketing)", pages: 8 },
        { name: "protecepaper", pages: 20 },
        { name: "Protec", pages: 12 },
        { name: "PAGES HELD BACK", pages: 6 },
        { name: "NewTemplate 2023 - 32 pages", pages: 32 },
        { name: "NewTemplate 04092023 (So", pages: 32 }
      ],
      createdAt: new Date().toISOString()
    };
    doc = d;
    d.stories = DEMO_STORIES.map((s, i) => makeStory(Object.assign({}, s, { body: s.body + (DEMO_EXTRA[i] || "") })));
    d.pages.push(defaultPage(PAGE_PRESETS.tabloid.width, PAGE_PRESETS.tabloid.height, "Page 1 - zA", "front"));
    d.pages.push(defaultPage(PAGE_PRESETS.tabloid.width, PAGE_PRESETS.tabloid.height, "Page 2-Dzul", "inside"));
    d.pages.push(defaultPage(PAGE_PRESETS.tabloid.width, PAGE_PRESETS.tabloid.height, "Page 3 - JE", "sport"));
    d.pages[0].section = "Frontpage";
    d.pages[1].section = "News without Borders";
    d.pages[2].section = "Sports";
    return d;
  }

  /* ------------------------------------------------------------------ */
  /* Object factories                                                    */
  /* ------------------------------------------------------------------ */

  const TEXT_DEFAULTS = {
    font: "georgia", size: 9.2, leading: 1.34, tracking: 0, align: "justify",
    color: "#111111", bold: false, italic: false, uppercase: false,
    cols: 1, colGap: 5, pad: 0, autoFit: false
  };

  function textObject(o = {}) {
    return Object.assign({
      id: uid("t"), type: "text", name: "Text frame",
      x: 20, y: 20, w: 90, h: 40, rotation: 0, opacity: 1,
      locked: false, visible: true, html: "", storyId: null
    }, TEXT_DEFAULTS, o);
  }

  function imageObject(o = {}) {
    return Object.assign({
      id: uid("i"), type: "image", name: "Image frame",
      x: 20, y: 20, w: 80, h: 60, rotation: 0, opacity: 1,
      locked: false, visible: true,
      assetId: null, src: "", fit: "cover", zoom: 1, offX: 0, offY: 0,
      brightness: 1, contrast: 1, saturate: 1, flipH: false, flipV: false,
      radius: 0, border: 0, borderColor: "#ffffff", filter: "none"
    }, o);
  }

  function shapeObject(o = {}) {
    return Object.assign({
      id: uid("r"), type: "shape", name: "Rule",
      x: 20, y: 20, w: 100, h: 1, rotation: 0, opacity: 1,
      locked: false, visible: true,
      fill: "#111111", stroke: "", strokeWidth: 0, radius: 0
    }, o);
  }

  const objectFactory = { text: textObject, image: imageObject, shape: shapeObject };

  function dedupeName(p, base) {
    let n = 1;
    const names = new Set(p.objects.map((o) => o.name));
    let name = base;
    while (names.has(name)) name = base + " " + (++n);
    return name;
  }

  function addObject(obj, label) {
    const p = page();
    obj.name = dedupeName(p, obj.name);
    p.objects.push(obj);
    ui.selection = [obj.id];
    setDetailVisible(true);
    commit(label || "Add " + obj.type);
    renderStage();
    applySelectionStyles();
    renderLayers();
    renderInspector();
    return obj;
  }

  /* ------------------------------------------------------------------ */
  /* Templates                                                           */
  /* ------------------------------------------------------------------ */

  function contentBox(p) {
    return {
      x: p.margin.l,
      y: p.margin.t,
      w: p.width - p.margin.l - p.margin.r,
      h: p.height - p.margin.t - p.margin.b
    };
  }

  function storyFrame(storyId, o, maxParas) {
    const s = (storyId && storyById(storyId)) || doc.stories[0] || null;
    const html = storyTemplateHtml(s, maxParas);
    return textObject(Object.assign({
      storyId: s ? s.id : null,
      html,
      name: s ? s.headline.slice(0, 46) : "Story"
    }, o));
  }

  function excerptHtml(story, n) {
    if (!story) return "<p>Body copy</p>";
    const tpl = document.createElement("template");
    tpl.innerHTML = storyBodyHtml(story);
    const ps = Array.from(tpl.content.querySelectorAll("p")).slice(0, n);
    return ps.map((p) => p.outerHTML).join("");
  }

  function headlineObject(story, o) {
    const s = story || null;
    return textObject(Object.assign({
      storyId: s ? s.id : null,
      html: s ? `<p style="margin:0">${esc(s.headline)}</p>` : "<p>Headline</p>",
      name: s ? s.headline.slice(0, 46) : "Headline",
      font: "georgia", size: 20, leading: 1.05, align: "left"
    }, o));
  }

  function bodyObject(story, o) {
    const s = story || null;
    return textObject(Object.assign({
      storyId: s ? s.id : null,
      html: s ? storyBodyHtml(s) : "<p>Body copy</p>",
      name: s ? "Body: " + s.headline.slice(0, 32) : "Body",
      size: 9.3
    }, o));
  }

  function storyTemplateHtml(s, maxParas) {
    if (!s) return "<p>Empty story</p>";
    return sanitizeHtml(
      `<p style="font-size:1.95em;line-height:1.04;font-weight:700;margin:0 0 .3em;letter-spacing:-.01em">${esc(s.headline)}</p>` +
      `<p style="font-size:.72em;letter-spacing:.09em;text-transform:uppercase;color:#9a1b25;margin:0 0 .9em;font-weight:700">${esc(s.category)} · ${esc(s.author)}</p>` +
      (maxParas ? excerptHtml(s, maxParas) : storyBodyHtml(s))
    );
  }

  function applyTemplate(p, kind, quiet) {
    const c = contentBox(p);
    const stories = doc.stories || [];
    p.objects = [];

    if (kind === "blank") { /* nothing */ }

    if (kind === "front") {
      const st = (i) => stories[i] || null;
      p.objects.push(textObject({
        x: c.x, y: c.y, w: c.w * 0.70, h: 18,
        name: "Masthead", font: "impact", size: 38, leading: 1, tracking: -0.01, align: "left",
        html: `<p style="margin:0">${esc(doc.name.toUpperCase())}</p>`, uppercase: false
      }));
      p.objects.push(textObject({
        x: c.x + c.w * 0.70, y: c.y + 1, w: c.w * 0.30, h: 16,
        name: "Dateline", font: "arial", size: 8, leading: 1.5, tracking: 0.08, align: "right",
        html: `<p style="margin:0 0 .2em">${esc(doc.issue.split("·")[1] ? doc.issue.split("·")[1].trim() : today())}</p><p style="margin:0">NO. 12,480 · RM 2.50</p>`
      }));
      p.objects.push(shapeObject({ x: c.x, y: c.y + 20.5, w: c.w, h: 1.1, name: "Masthead rule" }));

      p.objects.push(headlineObject(st(0), {
        x: c.x, y: c.y + 26, w: c.w * 0.64, h: 30,
        name: "Lead headline", size: 27, leading: 1.03
      }));
      p.objects.push(imageObject({
        x: c.x, y: c.y + 60, w: c.w * 0.64, h: 92,
        assetId: doc.assets[0].id, src: doc.assets[0].src, name: "Lead photo"
      }));
      p.objects.push(bodyObject(st(0), {
        x: c.x, y: c.y + 155, w: c.w * 0.64, h: 92, cols: 2, colGap: 6,
        name: "Lead body", size: 9.3
      }));

      p.objects.push(headlineObject(st(1), {
        x: c.x + c.w * 0.675, y: c.y + 26, w: c.w * 0.325, h: 26,
        name: "Side headline", size: 15.5, leading: 1.08
      }));
      p.objects.push(bodyObject(st(1), {
        x: c.x + c.w * 0.675, y: c.y + 55, w: c.w * 0.325, h: 55,
        name: "Side body", size: 9, html: excerptHtml(st(1), 2)
      }));
      p.objects.push(imageObject({
        x: c.x + c.w * 0.675, y: c.y + 114, w: c.w * 0.325, h: 50,
        assetId: doc.assets[1].id, src: doc.assets[1].src, name: "Side photo"
      }));
      p.objects.push(headlineObject(st(2), {
        x: c.x + c.w * 0.675, y: c.y + 168, w: c.w * 0.325, h: 24,
        name: "Side headline 2", size: 13.5, leading: 1.08
      }));
      p.objects.push(bodyObject(st(2), {
        x: c.x + c.w * 0.675, y: c.y + 195, w: c.w * 0.325, h: 56,
        name: "Side body 2", size: 9, html: excerptHtml(st(2), 2)
      }));

      const top = c.y + 255;
      const colW = (c.w - 10) / 3;
      [3, 4, 5].forEach((idx, i) => {
        p.objects.push(storyFrame(st(idx).id, {
          x: c.x + i * (colW + 5), y: top, w: colW, h: c.y + c.h - 8 - top,
          name: "Brief " + (i + 1), size: 9.2
        }));
      });

      p.objects.push(textObject({
        x: c.x, y: c.y + c.h - 4, w: c.w, h: 4, name: "Folio",
        font: "arial", size: 6.5, leading: 1, tracking: 0.14, align: "center",
        html: `<p style="margin:0">${esc(doc.name.toUpperCase())} · 1</p>`
      }));
    }

    if (kind === "inside") {
      p.objects.push(shapeObject({ x: c.x, y: c.y, w: c.w, h: 7, fill: "#111111", name: "Section bar" }));
      p.objects.push(textObject({
        x: c.x + 2, y: c.y + 1.2, w: c.w * 0.55, h: 5, name: "Section label",
        font: "arialnarrow", size: 11, leading: 1, tracking: 0.16, align: "left", color: "#ffffff",
        html: `<p style="margin:0">${esc((stories[3] || {}).category || "NEWS")}</p>`
      }));
      p.objects.push(textObject({
        x: c.x + c.w * 0.55, y: c.y + 1.2, w: c.w * 0.45 - 2, h: 5, name: "Section folio",
        font: "arial", size: 8, leading: 1, tracking: 0.1, align: "right", color: "#ffffff",
        html: `<p style="margin:0">${esc(p.name.toUpperCase())}</p>`
      }));

      const st = (i) => stories[i] || null;
      const colW = (c.w - 12) / 3;
      const bottom = c.y + c.h - 8;
      const top1 = c.y + 12;
      const h1 = 170;
      const top2 = top1 + h1 + 8;
      const h2 = 92;
      const top3 = top2 + h2 + 8;
      const h3 = bottom - top3;

      [3, 4, 5].forEach((idx, i) => {
        p.objects.push(storyFrame(st(idx).id, {
          x: c.x + i * (colW + 6), y: top1, w: colW, h: h1,
          name: "Story " + String.fromCharCode(65 + i), size: 9.3
        }));
      });

      p.objects.push(imageObject({
        x: c.x, y: top2, w: colW * 2 + 6, h: h2,
        assetId: doc.assets[3].id, src: doc.assets[3].src, name: "Page photo"
      }));
      p.objects.push(bodyObject(st(0), {
        x: c.x + (colW + 6) * 2, y: top2, w: colW, h: h2,
        name: "Story D", size: 9.2, html: excerptHtml(st(0), 2)
      }));

      p.objects.push(bodyObject(st(1), {
        x: c.x, y: top3, w: colW * 2 + 6, h: h3, cols: 2, colGap: 6,
        name: "Story E", size: 9.2
      }));
      p.objects.push(bodyObject(st(2), {
        x: c.x + (colW + 6) * 2, y: top3, w: colW, h: h3,
        name: "Story F", size: 9.2, html: excerptHtml(st(2), 2)
      }));
    }

    if (kind === "sport") {
      const st = (i) => stories[i] || null;
      p.objects.push(imageObject({
        x: c.x, y: c.y, w: c.w, h: 118,
        assetId: doc.assets[2].id, src: doc.assets[2].src, name: "Match photo"
      }));
      p.objects.push(headlineObject(st(2), {
        x: c.x, y: c.y + 122, w: c.w, h: 30,
        name: "Sport headline", size: 26, leading: 1.03
      }));
      const bottom = c.y + c.h - 8;
      const colW = (c.w - 7) / 2;
      const row1 = c.y + 156;
      const h1 = 150;
      const row2 = row1 + h1 + 8;
      const h2 = bottom - row2;

      p.objects.push(bodyObject(st(2), {
        x: c.x, y: row1, w: colW, h: h1, cols: 2, colGap: 6,
        name: "Match report", size: 9.4
      }));
      p.objects.push(headlineObject(st(0), {
        x: c.x + colW + 7, y: row1, w: colW, h: 26,
        name: "Second headline", size: 18, leading: 1.06
      }));
      p.objects.push(bodyObject(st(0), {
        x: c.x + colW + 7, y: row1 + 30, w: colW, h: h1 - 30,
        name: "Second body", size: 9.2, html: excerptHtml(st(0), 4)
      }));

      const bw = (c.w - 10) / 3;
      [3, 4, 5].forEach((idx, i) => {
        p.objects.push(storyFrame(st(idx).id, {
          x: c.x + i * (bw + 5), y: row2, w: bw, h: h2,
          name: "Brief " + (i + 1), size: 9
        }, 2));
      });
    }

    if (!quiet) {
      commit("Apply template: " + kind);
      ui.selection = [];
      renderStage();
      renderInspector();
      renderLayers();
      renderPageList();
    }
  }

  /* ------------------------------------------------------------------ */
  /* History / persistence                                               */
  /* ------------------------------------------------------------------ */

  function snapshot() { return JSON.stringify(doc); }

  function commit(label) {
    const s = snapshot();
    if (history.length && history[history.length - 1] === s) return;
    history.push(s);
    if (history.length > 80) history.shift();
    future = [];
    updateHistoryButtons();
    scheduleAutosave(label);
  }

  function undo() {
    if (history.length < 2) return;
    future.push(history.pop());
    doc = JSON.parse(history[history.length - 1]);
    afterStateRestore();
  }

  function redo() {
    if (!future.length) return;
    const s = future.pop();
    history.push(s);
    doc = JSON.parse(s);
    afterStateRestore();
  }

  function afterStateRestore() {
    closeEditor(true);
    ui.selection = [];
    if (ui.pageIndex >= doc.pages.length) ui.pageIndex = doc.pages.length - 1;
    updateHistoryButtons();
    renderAll();
    scheduleAutosave();
  }

  function updateHistoryButtons() {
    const u = $("#undoBtn"), r = $("#redoBtn");
    if (u) u.disabled = history.length < 2;
    if (r) r.disabled = future.length === 0;
  }

  function scheduleAutosave(label) {
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(saveLocal, 500);
    const status = $("#statusSaved");
    if (status) status.textContent = "Unsaved changes";
    void label;
  }

  function saveLocal() {
    try {
      localStorage.setItem(LS_KEY, snapshot());
      lastSaved = new Date();
      const el = $("#statusSaved");
      if (el) el.textContent = "Saved " + lastSaved.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch (err) {
      const el = $("#statusSaved");
      if (el) el.textContent = "Autosave failed (storage full)";
    }
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.pages) || !parsed.pages.length) return null;
      return normalizeDoc(parsed);
    } catch { return null; }
  }

  function normalizeDoc(d) {
    d.name = d.name || "Untitled";
    d.issue = d.issue || "Working issue";
    d.editionDate = d.editionDate || isoDate();
    d.editions = d.editions || [];
    d.hyphenation = d.hyphenation !== false;
    d.output = Object.assign({ preset: "PDF", bleed: 3, cropMarks: true, separations: false, resolution: 300 }, d.output || {});
    d.meta = Object.assign({ author: "", keywords: "" }, d.meta || {});
    d.templates = d.templates || [];
    d.stories = (d.stories || []).map((s) => ({ id: s.id || uid("s"), category: "NEWS", author: "Staff", body: "", html: "", ...s }));
    d.stories.forEach((s) => { s.words = s.words || words(s.headline + " " + (s.body || s.html)); });
    d.assets = d.assets || [];
    d.pages = (d.pages || []).map((p, i) => ({
      id: p.id || uid("p"), name: p.name || "Page " + (i + 1),
      section: p.section || "News", status: p.status || "Design",
      locked: !!p.locked,
      width: num(p.width, 279.4), height: num(p.height, 431.8),
      margin: Object.assign({ t: 12, r: 12, b: 14, l: 12 }, p.margin || {}),
      columns: num(p.columns, 5), gutter: num(p.gutter, 5), bleed: num(p.bleed, 3),
      background: p.background || "#ffffff",
      objects: (p.objects || []).map((o) => {
        const base = o.type === "image" ? imageObject(o) : o.type === "shape" ? shapeObject(o) : textObject(o);
        return Object.assign(base, o);
      })
    }));
    if (!d.pages.length) d.pages.push(defaultPage());
    return d;
  }

  /* ------------------------------------------------------------------ */
  /* Stage rendering                                                     */
  /* ------------------------------------------------------------------ */

  const elById = new Map();

  function px(mm) { return mm * MM * ui.zoom; }
  function ptpx(pt) { return pt * PT * ui.zoom; }
  function mmFromPx(v) { return v / (MM * ui.zoom); }

  function fontCss(id) { return (FONTS.find((f) => f.id === id) || FONTS[0]).css; }

  function renderStage() {
    const wrap = $("#canvasWrap");
    if (!wrap) return;
    wrap.innerHTML = "";
    elById.clear();

    doc.pages.forEach((pg, i) => {
      const active = i === ui.pageIndex;
      const sheet = document.createElement("div");
      sheet.className = "sheet" + (active ? " active" : " idle");
      sheet.dataset.page = String(i);

      const el = document.createElement("div");
      el.className = "page";
      if (active) el.id = "page";
      el.style.width = px(pg.width) + "px";
      el.style.height = px(pg.height) + "px";
      el.style.background = pg.background;
      el.classList.toggle("previewing", ui.preview);
      el.classList.toggle("no-hyphens", doc.hyphenation === false);

      drawGuides(el, pg);

      pg.objects.forEach((obj, index) => {
        if (!obj.visible) return;
        if (ui.filter[obj.type] === false) return;
        const oel = buildObjectEl(obj, index, active);
        el.appendChild(oel);
        if (active) elById.set(obj.id, oel);
      });

      sheet.appendChild(el);
      sheet.appendChild(sheetLabel(pg, i));
      if (!active) {
        sheet.addEventListener("pointerdown", (ev) => {
          if (ev.target.closest(".obj")) return;
          switchPage(i);
        });
      }
      wrap.appendChild(sheet);
    });

    applySelectionStyles();
    detectOverflow();
    updateRulers();
    updateStatus();
    syncPageBar();
  }

  function drawGuides(el, pg) {
    const m = pg.margin;
    if (!ui.preview && ui.showGuides) {
      const box = document.createElement("div");
      box.className = "guide guide-margin";
      box.style.cssText = `left:${px(m.l)}px;top:${px(m.t)}px;width:${px(pg.width - m.l - m.r)}px;height:${px(pg.height - m.t - m.b)}px`;
      el.appendChild(box);

      if (pg.bleed > 0) {
        const b = document.createElement("div");
        b.className = "guide guide-bleed";
        b.style.cssText = `left:${px(-pg.bleed)}px;top:${px(-pg.bleed)}px;width:${px(pg.width + pg.bleed * 2)}px;height:${px(pg.height + pg.bleed * 2)}px`;
        el.appendChild(b);
      }

      if (pg.columns > 1) {
        const cw = (pg.width - m.l - m.r - pg.gutter * (pg.columns - 1)) / pg.columns;
        for (let i = 0; i < pg.columns; i++) {
          const g = document.createElement("div");
          g.className = "guide guide-col" + (i === pg.columns - 1 ? " last" : "");
          g.style.cssText = `left:${px(m.l + i * (cw + pg.gutter) + cw)}px;top:${px(m.t)}px;height:${px(pg.height - m.t - m.b)}px`;
          if (i === pg.columns - 1) {
            g.style.left = px(m.l + i * (cw + pg.gutter)) + "px";
            g.style.width = px(cw) + "px";
            g.style.borderLeft = "1px dashed rgba(0,140,255,.32)";
          }
          el.appendChild(g);
        }
      }
    }

    if (!ui.preview && ui.baselineGrid) {
      const g = document.createElement("div");
      g.className = "guide-baseline";
      g.style.cssText = `left:${px(m.l)}px;top:${px(m.t)}px;width:${px(pg.width - m.l - m.r)}px;height:${px(pg.height - m.t - m.b)}px;background-size:100% ${Math.max(5, px(4.2))}px`;
      el.appendChild(g);
    }

    const marks = document.createElement("div");
    marks.className = "crop-marks";
    marks.setAttribute("aria-hidden", "true");
    el.appendChild(marks);
  }

  function sheetLabel(pg, i) {
    const labels = ["First Edition", "Running Change", "Final"];
    const shown = pg.status && pg.status !== "Design" ? pg.status : labels[i % labels.length];
    const label = document.createElement("div");
    label.className = "sheet-label";
    label.innerHTML = `<span class="sheet-num">${i + 1}</span>
      <span class="sheet-name">${esc(shown)}</span>
      <span class="sheet-cmyk"><i class="c"></i><i class="m"></i><i class="y"></i><i class="k"></i></span>`;
    return label;
  }

  function buildObjectEl(obj, index, interactive = true) {
    const el = document.createElement("div");
    el.className = "obj obj-" + obj.type + (obj.locked ? " locked" : "");
    el.dataset.id = obj.id;
    el.style.zIndex = String(index + 1);
    positionObject(el, obj);
    el.style.opacity = String(obj.opacity);

    const inner = document.createElement("div");
    inner.className = "obj-inner";
    el.appendChild(inner);

    if (obj.type === "text") {
      const t = document.createElement("div");
      t.className = "obj-text";
      t.dataset.textFor = obj.id;
      t.style.height = "100%";
      styleTextEl(t, obj);
      t.innerHTML = sanitizeHtml(obj.html || "");
      inner.appendChild(t);
    } else if (obj.type === "image") {
      const img = document.createElement("img");
      img.alt = obj.name || "image";
      img.src = obj.src || "";
      img.draggable = false;
      styleImageEl(img, obj);
      inner.appendChild(img);
    } else {
      inner.style.background = obj.fill || "transparent";
      inner.style.border = obj.strokeWidth ? `${px(obj.strokeWidth)}px solid ${obj.stroke}` : "none";
      inner.style.borderRadius = px(obj.radius || 0) + "px";
      inner.classList.add("obj-shape");
    }

    if (interactive) {
      el.addEventListener("pointerdown", (e) => onObjectPointerDown(e, obj));
      el.addEventListener("dblclick", (e) => {
        if (ui.preview || obj.locked) return;
        e.stopPropagation();
        if (obj.type === "text") openEditor(obj);
      });
    }

    return el;
  }

  function positionObject(el, obj) {
    el.style.left = px(obj.x) + "px";
    el.style.top = px(obj.y) + "px";
    el.style.width = Math.max(px(2), px(obj.w)) + "px";
    el.style.height = Math.max(px(1), px(obj.h)) + "px";
    el.style.transform = obj.rotation ? `rotate(${obj.rotation}deg)` : "none";
  }

  function styleTextEl(el, obj) {
    el.style.fontFamily = fontCss(obj.font);
    el.style.fontSize = ptpx(obj.size) + "px";
    el.style.lineHeight = String(obj.leading);
    el.style.letterSpacing = (obj.tracking || 0) + "em";
    el.style.textAlign = obj.align;
    el.style.color = obj.color;
    el.style.fontWeight = obj.bold ? "700" : "400";
    el.style.fontStyle = obj.italic ? "italic" : "normal";
    el.style.textTransform = obj.uppercase ? "uppercase" : "none";
    el.style.padding = px(obj.pad || 0) + "px";
    el.style.columnCount = String(Math.max(1, obj.cols || 1));
    el.style.columnGap = px(obj.colGap || 5) + "px";
    el.style.columnFill = "auto";
    el.style.height = "100%";
  }

  function styleImageEl(img, obj) {
    img.style.objectFit = obj.fit;
    img.style.objectPosition = `${50 + (obj.offX || 0)}% ${50 + (obj.offY || 0)}%`;
    let transform = `scale(${clamp(obj.zoom || 1, 0.2, 4)})`;
    if (obj.flipH) transform += " scaleX(-1)";
    if (obj.flipV) transform += " scaleY(-1)";
    img.style.transform = transform;
    img.style.borderRadius = px(obj.radius || 0) + "px";
    img.style.border = obj.border ? `${px(obj.border)}px solid ${obj.borderColor || "#fff"}` : "0";
    const filters = [];
    if (obj.filter === "grayscale") filters.push("grayscale(1)");
    if (obj.filter === "sepia") filters.push("sepia(.75)");
    if (obj.brightness !== 1 && obj.brightness != null) filters.push(`brightness(${obj.brightness})`);
    if (obj.contrast !== 1 && obj.contrast != null) filters.push(`contrast(${obj.contrast})`);
    if (obj.saturate !== 1 && obj.saturate != null) filters.push(`saturate(${obj.saturate})`);
    img.style.filter = filters.length ? filters.join(" ") : "none";
    img.style.width = "100%";
    img.style.height = "100%";
  }

  function detectOverflow() {
    $$(".obj-text", $("#page")).forEach((el) => {
      const obj = objectById(el.dataset.textFor);
      if (!obj) return;
      const over = el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2;
      el.classList.toggle("overflowing", over);
      obj.__overflow = over;
    });
  }

  function applySelectionStyles() {
    $$(".obj", $("#page")).forEach((el) => el.classList.remove("selected"));
    $$(".handle, .obj-label", $("#page")).forEach((el) => el.remove());

    const objs = selectedObjects();
    objs.forEach((obj) => {
      const el = elById.get(obj.id);
      if (!el) return;
      el.classList.add("selected");
      if (ui.preview) return;
      const label = document.createElement("span");
      label.className = "obj-label";
      label.textContent = obj.type === "text" ? "T · " + (obj.name || "") : obj.type === "image" ? "IMG · " + (obj.name || "") : "SHAPE";
      el.appendChild(label);
      if (objs.length === 1 && !obj.locked) {
        ["nw", "n", "ne", "e", "se", "s", "sw", "w"].forEach((dir) => {
          const h = document.createElement("span");
          h.className = "handle h-" + dir;
          h.dataset.dir = dir;
          h.addEventListener("pointerdown", (e) => onHandlePointerDown(e, obj, dir));
          el.appendChild(h);
        });
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Selection and inspector                                             */
  /* ------------------------------------------------------------------ */

  function select(ids, additive) {
    closeEditor(false);
    if (additive) {
      const set = new Set(ui.selection);
      ids.forEach((id) => (set.has(id) ? set.delete(id) : set.add(id)));
      ui.selection = [...set];
    } else {
      ui.selection = ids.slice();
    }
    if (ui.selection.length) setDetailVisible(true);
    applySelectionStyles();
    renderLayers();
    renderInspector();
    updateStatus();
  }

  function setDetailVisible(visible) {
    ui.detailVisible = !!visible;
    const inspector = $("#inspector");
    if (inspector) inspector.hidden = !ui.detailVisible;
  }

  function setToolbarVisible(visible) {
    ui.toolbarVisible = !!visible;
    const bar = $(".commandbar");
    if (bar) bar.hidden = !ui.toolbarVisible;
  }

  function togglePreview() {
    ui.preview = !ui.preview;
    ui.selection = [];
    renderStage();
    renderInspector();
    renderStatus();
  }

  function toggleSnap() {
    ui.snap = !ui.snap;
    renderStatus();
  }

  function toggleGuides() {
    ui.showGuides = !ui.showGuides;
    renderStage();
  }

  function selectAllObjects() {
    const p = page();
    select(p.objects.filter((o) => o.visible).map((o) => o.id));
  }

  function insertTextFrame() {
    const p = page();
    addObject(textObject({
      x: p.width * 0.25, y: p.height * 0.25, w: 90, h: 60,
      html: "<p>New text frame</p>", name: "Text frame"
    }), "Insert text frame");
  }

  function insertImageFrame() {
    const p = page();
    const asset = doc.assets[0];
    addObject(imageObject({
      x: p.width * 0.25, y: p.height * 0.25, w: 90, h: 70,
      assetId: asset ? asset.id : null, src: asset ? asset.src : "",
      name: "Image frame"
    }), "Insert image frame");
  }

  function insertShape() {
    const p = page();
    addObject(shapeObject({
      x: p.width * 0.2, y: p.height * 0.2, w: 120, h: 1, name: "Rule"
    }), "Insert rule");
  }

  function showPageSetup() {
    ui.selection = [];
    setDetailVisible(true);
    applySelectionStyles();
    renderLayers();
    renderInspector();
  }

  function showProps(type) {
    const obj = page().objects.find((o) => o.type === type);
    if (obj) select([obj.id]);
    else toast("No " + type + " frame on this page.");
  }

  function clearSelection() { select([]); }

  function isSelected(id) { return ui.selection.includes(id); }

  /* ------------------------------------------------------------------ */
  /* Inspector                                                           */
  /* ------------------------------------------------------------------ */

  const fld = (label, attrs, value, extra = "") =>
    `<div class="fld ${extra}"><label>${label}</label><input class="inp" ${attrs} value="${esc(value)}"></div>`;

  const numFld = (label, prop, value, opts = {}) =>
    `<div class="fld ${opts.wide ? "wide" : ""}"><label>${label}</label>
      <input class="inp" type="number" data-prop="${prop}" value="${fmt(value, opts.digits == null ? 1 : opts.digits)}"
        step="${opts.step == null ? 0.5 : opts.step}" ${opts.min != null ? `min="${opts.min}"` : ""} ${opts.max != null ? `max="${opts.max}"` : ""}></div>`;

  const selFld = (label, prop, value, options) =>
    `<div class="fld"><label>${label}</label><select class="sel" data-prop="${prop}">${options
      .map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(value) ? "selected" : ""}>${esc(t)}</option>`)
      .join("")}</select></div>`;

  const colorFld = (label, prop, value) =>
    `<div class="fld"><label>${label}</label><input class="inp" type="color" data-prop="${prop}" value="${esc(value || "#000000")}"></div>`;

  function renderInspector() {
    const body = $("#inspectorBody");
    const title = $("#inspTitle");
    const badge = $("#inspBadge");
    if (!body) return;

    const objs = selectedObjects();
    if (!objs.length) {
      const p = page();
      title.textContent = "Page";
      badge.textContent = p.name;
      body.innerHTML = `
        <div class="sect">
          <div class="sect-title">Page setup</div>
          <div class="row">${fld("Name", 'data-page="name"', p.name, "wide")}${fld("Background", 'type="color" data-page="background"', p.background)}</div>
          <div class="row">
            ${fld("Section", 'data-page="section"', p.section || "News", "wide")}
            <div class="fld"><label>Status</label><select class="sel" data-page="status">
              ${["Design", "Edit", "Approved", "Published"].map((s) => `<option ${p.status === s ? "selected" : ""}>${s}</option>`).join("")}
            </select></div>
          </div>
          <div class="row">
            <div class="fld"><label>Width (mm)</label><input class="inp" type="number" data-page="width" step="0.5" value="${fmt(p.width)}"></div>
            <div class="fld"><label>Height (mm)</label><input class="inp" type="number" data-page="height" step="0.5" value="${fmt(p.height)}"></div>
          </div>
          <div class="row">
            <div class="fld"><label>Columns</label><input class="inp" type="number" data-page="columns" min="1" max="12" step="1" value="${p.columns}"></div>
            <div class="fld"><label>Gutter (mm)</label><input class="inp" type="number" data-page="gutter" min="0" step="0.5" value="${fmt(p.gutter)}"></div>
            <div class="fld"><label>Bleed (mm)</label><input class="inp" type="number" data-page="bleed" min="0" step="0.5" value="${fmt(p.bleed)}"></div>
          </div>
          <div class="row">
            <div class="fld"><label>Top</label><input class="inp" type="number" data-page="margin.t" step="0.5" value="${fmt(p.margin.t)}"></div>
            <div class="fld"><label>Right</label><input class="inp" type="number" data-page="margin.r" step="0.5" value="${fmt(p.margin.r)}"></div>
            <div class="fld"><label>Bottom</label><input class="inp" type="number" data-page="margin.b" step="0.5" value="${fmt(p.margin.b)}"></div>
            <div class="fld"><label>Left</label><input class="inp" type="number" data-page="margin.l" step="0.5" value="${fmt(p.margin.l)}"></div>
          </div>
        </div>

        <div class="sect">
          <div class="sect-title">Template</div>
          <div class="btn-row">
            <button class="act-btn" data-act="template:front">Front page</button>
            <button class="act-btn" data-act="template:inside">Inside</button>
            <button class="act-btn" data-act="template:sport">Sport</button>
            <button class="act-btn danger" data-act="template:blank">Clear page</button>
          </div>
          <p class="note"><strong>Tip:</strong> templates rebuild the page with linked wire stories. Applying one replaces the page's current objects (undo is available).</p>
        </div>

        <div class="sect">
          <div class="sect-title">Document</div>
          <div class="row">${fld("Issue name", 'data-doc="name"', doc.name, "wide")}</div>
          <div class="row">${fld("Issue detail", 'data-doc="issue"', doc.issue, "wide")}</div>
        </div>`;
      return;
    }

    const obj = objs[0];
    title.textContent = objs.length > 1 ? objs.length + " objects" : obj.type[0].toUpperCase() + obj.type.slice(1);
    badge.textContent = objs.length > 1 ? "multiple" : obj.name;

    let html = "";

    if (objs.length === 1) {
      html += `<div class="sect">
        <div class="sect-title">Object</div>
        <div class="row">${fld("Name", 'data-prop="name"', obj.name, "wide")}</div>
        <div class="row">
          ${numFld("X (mm)", "x", obj.x)}
          ${numFld("Y (mm)", "y", obj.y)}
          ${numFld("W (mm)", "w", obj.w)}
          ${numFld("H (mm)", "h", obj.h)}
        </div>
        <div class="row">
          ${numFld("Rotation", "rotation", obj.rotation, { step: 1 })}
          ${numFld("Opacity", "opacity", obj.opacity, { step: 0.05, min: 0, max: 1, digits: 2 })}
        </div>
        <div class="row" style="gap:12px">
          <label class="inline-check"><input type="checkbox" data-prop="locked" ${obj.locked ? "checked" : ""}> Locked</label>
          <label class="inline-check"><input type="checkbox" data-prop="visible" ${obj.visible ? "checked" : ""}> Visible</label>
        </div>
      </div>`;
    }

    if (objs.every((o) => o.type === "text")) {
      const t = obj;
      html += `<div class="sect">
        <div class="sect-title">Typography ${objs.length === 1 && t.__overflow ? '<span class="warn-text">overflow</span>' : ""}</div>
        <div class="row">${selFld("Typeface", "font", t.font, FONTS.map((f) => [f.id, f.label]))}</div>
        <div class="row">
          ${numFld("Size (pt)", "size", t.size, { step: 0.2, min: 4 })}
          ${numFld("Leading", "leading", t.leading, { step: 0.02, min: 0.8, digits: 2 })}
          ${numFld("Tracking", "tracking", t.tracking, { step: 0.005, digits: 3 })}
        </div>
        <div class="row">
          ${selFld("Align", "align", t.align, [["left", "Left"], ["center", "Centre"], ["right", "Right"], ["justify", "Justify"]])}
          ${numFld("Columns", "cols", t.cols, { step: 1, min: 1, max: 8, digits: 0 })}
          ${numFld("Gutter (mm)", "colGap", t.colGap)}
        </div>
        <div class="row">
          ${colorFld("Colour", "color", t.color)}
          ${numFld("Padding (mm)", "pad", t.pad)}
        </div>
        <div class="row" style="gap:12px">
          <label class="inline-check"><input type="checkbox" data-prop="bold" ${t.bold ? "checked" : ""}> Bold</label>
          <label class="inline-check"><input type="checkbox" data-prop="italic" ${t.italic ? "checked" : ""}> Italic</label>
          <label class="inline-check"><input type="checkbox" data-prop="uppercase" ${t.uppercase ? "checked" : ""}> Upper</label>
        </div>
        <div class="btn-row" style="margin-top:8px">
          <button class="act-btn" data-act="edit-text">Edit text</button>
          <button class="act-btn" data-act="fit-text">Fit to frame</button>
          <button class="act-btn" data-act="unlink-story">Unlink story</button>
        </div>
        <p class="note">${t.storyId ? "Linked to wire story: <strong>" + esc((storyById(t.storyId) || {}).headline || "missing") + "</strong>" : "Free text frame."}</p>
      </div>`;
    }

    if (objs.every((o) => o.type === "image")) {
      const im = obj;
      html += `<div class="sect">
        <div class="sect-title">Image</div>
        <div class="row">${selFld("Fit", "fit", im.fit, [["cover", "Fill frame (cover)"], ["contain", "Fit inside (contain)"], ["fill", "Stretch (fill)"]])}</div>
        <div class="row">
          ${numFld("Zoom", "zoom", im.zoom, { step: 0.05, min: 0.2, max: 4, digits: 2 })}
          ${numFld("Offset X", "offX", im.offX, { step: 1, min: -50, max: 50, digits: 0 })}
          ${numFld("Offset Y", "offY", im.offY, { step: 1, min: -50, max: 50, digits: 0 })}
        </div>
        <div class="row">
          ${selFld("Filter", "filter", im.filter, [["none", "None"], ["grayscale", "Grayscale"], ["sepia", "Sepia"]])}
          ${numFld("Radius (mm)", "radius", im.radius)}
          ${numFld("Border (mm)", "border", im.border)}
        </div>
        <div class="row">${colorFld("Border colour", "borderColor", im.borderColor)}</div>
        <div class="row">
          ${numFld("Brightness", "brightness", im.brightness, { step: 0.05, min: 0.2, max: 2, digits: 2 })}
          ${numFld("Contrast", "contrast", im.contrast, { step: 0.05, min: 0.2, max: 2, digits: 2 })}
          ${numFld("Saturation", "saturate", im.saturate, { step: 0.05, min: 0, max: 2, digits: 2 })}
        </div>
        <div class="row" style="gap:12px">
          <label class="inline-check"><input type="checkbox" data-prop="flipH" ${im.flipH ? "checked" : ""}> Flip H</label>
          <label class="inline-check"><input type="checkbox" data-prop="flipV" ${im.flipV ? "checked" : ""}> Flip V</label>
        </div>
        <div class="btn-row" style="margin-top:8px">
          <button class="act-btn" data-act="replace-image">Replace image…</button>
        </div>
      </div>`;
    }

    if (objs.every((o) => o.type === "shape")) {
      html += `<div class="sect">
        <div class="sect-title">Shape</div>
        <div class="row">${colorFld("Fill", "fill", obj.fill)}${colorFld("Stroke", "stroke", obj.stroke || "#000000")}</div>
        <div class="row">
          ${numFld("Stroke (mm)", "strokeWidth", obj.strokeWidth, { step: 0.1, min: 0 })}
          ${numFld("Radius (mm)", "radius", obj.radius)}
        </div>
      </div>`;
    }

    if (objs.length > 1) {
      html += `<div class="sect">
        <div class="sect-title">Align</div>
        <div class="btn-row">
          <button class="act-btn" data-act="align:left">Left</button>
          <button class="act-btn" data-act="align:hcenter">Centre</button>
          <button class="act-btn" data-act="align:right">Right</button>
          <button class="act-btn" data-act="align:top">Top</button>
          <button class="act-btn" data-act="align:vcenter">Middle</button>
          <button class="act-btn" data-act="align:bottom">Bottom</button>
        </div>
      </div>`;
    }

    html += `<div class="sect">
      <div class="sect-title">Arrange</div>
      <div class="btn-row">
        <button class="act-btn" data-act="order:front">Bring front</button>
        <button class="act-btn" data-act="order:back">Send back</button>
        ${objs.length === 1 ? '<button class="act-btn" data-act="duplicate">Duplicate</button>' : ""}
        <button class="act-btn danger" data-act="delete">Delete</button>
      </div>
      <p class="note" id="inspNote">${objs.length === 1 && obj.type === "text" && obj.__overflow ? '<span class="warn-text">Text overflows its frame. Reduce size or click “Fit to frame”.</span>' : "Arrow keys nudge by 1 mm · Shift + arrow by 10 mm."}</p>
    </div>`;

    body.innerHTML = html;
  }

  function readFieldValue(el) {
    if (el.type === "checkbox") return el.checked;
    if (el.type === "number") return el.value === "" ? 0 : num(el.value);
    if (el.dataset.prop === "opacity" || el.dataset.prop === "zoom") return num(el.value, 1);
    return el.value;
  }

  function applyInspector(el) {
    const prop = el.dataset.prop;
    const pageProp = el.dataset.page;
    const docProp = el.dataset.doc;
    const value = readFieldValue(el);

    if (docProp) {
      doc[docProp] = value;
      if (docProp === "name") { $("#docTitle").value = value; }
      if (docProp === "issue") { const ds = $("#docSub"); if (ds) ds.textContent = value; }
      return;
    }

    if (pageProp) {
      const p = page();
      if (pageProp.startsWith("margin.")) p.margin[pageProp.split(".")[1]] = clamp(num(value), 0, 200);
      else if (["width", "height"].includes(pageProp)) p[pageProp] = clamp(num(value), 20, 2000);
      else if (pageProp === "columns") p.columns = clamp(Math.round(num(value, 1)), 1, 12);
      else if (["gutter", "bleed"].includes(pageProp)) p[pageProp] = clamp(num(value), 0, 100);
      else p[pageProp] = value;
      renderStage();
      renderPageList();
      if (pageProp === "name") { $("#inspBadge").textContent = p.name; renderLayers(); }
      return;
    }

    if (!prop) return;
    const objs = selectedObjects();
    objs.forEach((obj) => {
      if (prop === "name") obj.name = String(value).slice(0, 80) || "Object";
      else if (["x", "y", "w", "h"].includes(prop)) obj[prop] = Math.max(prop === "w" || prop === "h" ? 2 : -500, num(value));
      else if (prop === "opacity") obj.opacity = clamp(num(value, 1), 0.05, 1);
      else if (prop === "rotation") obj.rotation = num(value);
      else if (prop === "locked" || prop === "visible") obj[prop] = !!value;
      else if (prop === "size") obj.size = clamp(num(value, 9), 4, 200);
      else if (prop === "leading") obj.leading = clamp(num(value, 1.2), 0.8, 3);
      else if (prop === "cols") obj.cols = clamp(Math.round(num(value, 1)), 1, 8);
      else if (prop === "zoom") obj.zoom = clamp(num(value, 1), 0.2, 4);
      else obj[prop] = value;
      refreshObject(obj);
    });
    if (prop === "name" || prop === "visible" || prop === "locked") renderLayers();
    if (prop === "visible") renderStage();
    if (prop === "locked") applySelectionStyles();
    updateStatus();
  }

  function refreshObject(obj) {
    const el = elById.get(obj.id);
    if (!el) return;
    positionObject(el, obj);
    el.style.opacity = String(obj.opacity);
    el.classList.toggle("locked", !!obj.locked);
    if (obj.type === "text") {
      const t = $(".obj-text", el);
      if (t) { styleTextEl(t, obj); detectOverflow(); }
    } else if (obj.type === "image") {
      const img = $("img", el);
      if (img) styleImageEl(img, obj);
    } else {
      const inner = $(".obj-inner", el);
      if (inner) {
        inner.style.background = obj.fill || "transparent";
        inner.style.border = obj.strokeWidth ? `${px(obj.strokeWidth)}px solid ${obj.stroke}` : "none";
        inner.style.borderRadius = px(obj.radius || 0) + "px";
      }
    }
  }

  function fitText(obj) {
    const el = elById.get(obj.id);
    const t = el && $(".obj-text", el);
    if (!t) return;
    let size = obj.size;
    for (let i = 0; i < 80; i++) {
      t.style.fontSize = ptpx(size) + "px";
      if (t.scrollHeight <= t.clientHeight + 2 && t.scrollWidth <= t.clientWidth + 2) break;
      size -= 0.25;
      if (size <= 4) break;
    }
    obj.size = Math.max(4, Math.round(size * 100) / 100);
    t.style.fontSize = ptpx(obj.size) + "px";
    detectOverflow();
    renderInspector();
  }

  /* ------------------------------------------------------------------ */
  /* Text editing                                                        */
  /* ------------------------------------------------------------------ */

  let editorTarget = null;

  function openEditor(obj) {
    if (obj.locked) return;
    closeEditor(false);
    const pageEl = $("#page");
    const el = elById.get(obj.id);
    if (!el) return;

    editorTarget = obj;
    ui.editorOpen = true;

    const wrap = document.createElement("div");
    wrap.className = "editor-overlay";
    wrap.contentEditable = "true";
    wrap.spellcheck = false;
    wrap.style.left = el.style.left;
    wrap.style.top = el.style.top;
    wrap.style.width = el.style.width;
    wrap.style.height = el.style.height;
    wrap.style.transform = el.style.transform;
    wrap.style.opacity = el.style.opacity;
    wrap.style.fontFamily = fontCss(obj.font);
    wrap.style.fontSize = ptpx(obj.size) + "px";
    wrap.style.lineHeight = String(obj.leading);
    wrap.style.letterSpacing = (obj.tracking || 0) + "em";
    wrap.style.textAlign = obj.align;
    wrap.style.color = obj.color;
    wrap.style.fontWeight = obj.bold ? "700" : "400";
    wrap.style.fontStyle = obj.italic ? "italic" : "normal";
    wrap.style.textTransform = obj.uppercase ? "uppercase" : "none";
    wrap.style.padding = px(obj.pad || 0) + "px";
    wrap.style.columnCount = String(Math.max(1, obj.cols || 1));
    wrap.style.columnGap = px(obj.colGap || 5) + "px";
    wrap.style.columnFill = "auto";
    wrap.innerHTML = sanitizeHtml(obj.html || "");

    pageEl.appendChild(wrap);
    el.style.visibility = "hidden";

    wrap.addEventListener("blur", () => commitEditor(false));
    wrap.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); commitEditor(true); }
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); commitEditor(false); }
      e.stopPropagation();
    });

    setTimeout(() => {
      wrap.focus();
      const range = document.createRange();
      range.selectNodeContents(wrap);
      range.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }, 10);

    if (obj.__overflow) toast("Text overflows this frame — try “Fit to frame”.");
  }

  function commitEditor(cancel) {
    if (!editorTarget) return;
    const obj = editorTarget;
    editorTarget = null;
    ui.editorOpen = false;
    const wrap = $(".editor-overlay");
    const el = elById.get(obj.id);
    if (wrap) {
      if (!cancel) {
        const html = sanitizeHtml(wrap.innerHTML);
        if (html !== obj.html) {
          obj.html = html;
          commit("Edit text");
        }
      }
      wrap.remove();
    }
    if (el) {
      el.style.visibility = "";
      const t = $(".obj-text", el);
      if (t) { t.innerHTML = sanitizeHtml(obj.html || ""); detectOverflow(); }
    }
    renderInspector();
    updateStatus();
  }

  function closeEditor(cancel) { if (editorTarget) commitEditor(cancel); }

  /* ------------------------------------------------------------------ */
  /* Pointer interactions                                                */
  /* ------------------------------------------------------------------ */

  let drag = null;

  function pagePoint(e) {
    const pageEl = $("#page");
    const r = pageEl.getBoundingClientRect();
    return { x: mmFromPx(e.clientX - r.left), y: mmFromPx(e.clientY - r.top) };
  }

  function snapTargets(excludeIds) {
    const p = page();
    const m = p.margin;
    const cw = (p.width - m.l - m.r - p.gutter * (p.columns - 1)) / p.columns;
    const xs = [0, p.width, m.l, p.width - m.r, p.width / 2];
    const ys = [0, p.height, m.t, p.height - m.b, p.height / 2];
    for (let i = 0; i < p.columns; i++) {
      const x = m.l + i * (cw + p.gutter);
      xs.push(x, x + cw);
    }
    p.objects.forEach((o) => {
      if (excludeIds.includes(o.id) || !o.visible) return;
      xs.push(o.x, o.x + o.w, o.x + o.w / 2);
      ys.push(o.y, o.y + o.h, o.y + o.h / 2);
    });
    return { xs, ys };
  }

  function bestSnap(value, candidates, threshold) {
    let best = null;
    for (const c of candidates) {
      const d = Math.abs(value - c);
      if (d <= threshold && (!best || d < best.d)) best = { value: c, d };
    }
    return best;
  }

  function onObjectPointerDown(e, obj) {
    if (ui.preview || e.button !== 0) return;
    if (e.shiftKey) { select([obj.id], true); return; }
    if (!isSelected(obj.id)) select([obj.id]);

    if (obj.locked) return;
    e.preventDefault();
    closeEditor(false);

    const start = pagePoint(e);
    const sel = selectedObjects();
    drag = {
      kind: "move", start, moved: false,
      origin: sel.map((o) => ({ id: o.id, x: o.x, y: o.y })),
      targets: snapTargets(ui.selection)
    };
    document.addEventListener("pointermove", onDragMove);
    document.addEventListener("pointerup", onDragUp, { once: true });
  }

  function onHandlePointerDown(e, obj, dir) {
    if (ui.preview || obj.locked) return;
    e.preventDefault();
    e.stopPropagation();
    closeEditor(false);
    const start = pagePoint(e);
    drag = { kind: "resize", dir, start, obj, orig: { x: obj.x, y: obj.y, w: obj.w, h: obj.h }, moved: false };
    document.addEventListener("pointermove", onDragMove);
    document.addEventListener("pointerup", onDragUp, { once: true });
  }

  function onDragMove(e) {
    if (!drag) return;
    const pt = pagePoint(e);
    const dx = pt.x - drag.start.x;
    const dy = pt.y - drag.start.y;
    if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) drag.moved = true;

    if (drag.kind === "move") {
      let snapDx = 0, snapDy = 0, guideX = null, guideY = null;
      if (ui.snap) {
        const primary = drag.origin[drag.origin.length - 1];
        const obj = objectById(primary.id);
        if (obj) {
          const props = [
            [primary.x + dx, "left"], [primary.x + dx + obj.w / 2, "center"], [primary.x + dx + obj.w, "right"]
          ];
          let best = null;
          props.forEach(([v, kind]) => {
            const s = bestSnap(v, drag.targets.xs, SNAP_MM);
            if (s && (!best || s.d < best.s.d)) best = { s, kind };
          });
          if (best) {
            const objEdge = best.kind === "left" ? 0 : best.kind === "center" ? obj.w / 2 : obj.w;
            snapDx = best.s.value - (primary.x + dx + objEdge);
            guideX = best.s.value;
          }
          const vprops = [
            [primary.y + dy, "top"], [primary.y + dy + obj.h / 2, "middle"], [primary.y + dy + obj.h, "bottom"]
          ];
          let vbest = null;
          vprops.forEach(([v, kind]) => {
            const s = bestSnap(v, drag.targets.ys, SNAP_MM);
            if (s && (!vbest || s.d < vbest.s.d)) vbest = { s, kind };
          });
          if (vbest) {
            const objEdge = vbest.kind === "top" ? 0 : vbest.kind === "middle" ? obj.h / 2 : obj.h;
            snapDy = vbest.s.value - (primary.y + dy + objEdge);
            guideY = vbest.s.value;
          }
        }
      }
      drag.origin.forEach((o) => {
        const obj = objectById(o.id);
        if (!obj) return;
        obj.x = Math.round((o.x + dx + snapDx) * 10) / 10;
        obj.y = Math.round((o.y + dy + snapDy) * 10) / 10;
        refreshObject(obj);
      });
      showGuides(guideX, guideY);
    } else if (drag.kind === "resize") {
      const o = drag.obj;
      const orig = drag.orig;
      const dir = drag.dir;
      let x = orig.x, y = orig.y, w = orig.w, h = orig.h;
      if (dir.includes("e")) w = Math.max(2, orig.w + dx);
      if (dir.includes("s")) h = Math.max(1, orig.h + dy);
      if (dir.includes("w")) { const nw = Math.max(2, orig.w - dx); x = orig.x + (orig.w - nw); w = nw; }
      if (dir.includes("n")) { const nh = Math.max(1, orig.h - dy); y = orig.y + (orig.h - nh); h = nh; }
      o.x = Math.round(x * 10) / 10;
      o.y = Math.round(y * 10) / 10;
      o.w = Math.round(w * 10) / 10;
      o.h = Math.round(h * 10) / 10;
      refreshObject(o);
      updateInspectorGeometry(o);
    }
    updateStatus();
  }

  function onDragUp() {
    document.removeEventListener("pointermove", onDragMove);
    clearGuides();
    if (drag && drag.moved) {
      commit(drag.kind === "move" ? "Move object" : "Resize object");
      renderInspector();
      renderPageList();
    }
    drag = null;
  }

  function showGuides(x, y) {
    clearGuides();
    const pageEl = $("#page");
    const p = page();
    if (x != null) {
      const g = document.createElement("div");
      g.className = "guide guide-live";
      g.dataset.guide = "x";
      g.style.cssText = `left:${px(x)}px;top:0;width:1px;height:${px(p.height)}px`;
      pageEl.appendChild(g);
    }
    if (y != null) {
      const g = document.createElement("div");
      g.className = "guide guide-live";
      g.dataset.guide = "y";
      g.style.cssText = `left:0;top:${px(y)}px;height:1px;width:${px(p.width)}px`;
      pageEl.appendChild(g);
    }
  }

  function clearGuides() { $$(".guide-live", $("#page")).forEach((g) => g.remove()); }

  function updateInspectorGeometry(obj) {
    const x = $(`#inspectorBody input[data-prop="x"]`);
    const y = $(`#inspectorBody input[data-prop="y"]`);
    const w = $(`#inspectorBody input[data-prop="w"]`);
    const h = $(`#inspectorBody input[data-prop="h"]`);
    if (x) x.value = fmt(obj.x);
    if (y) y.value = fmt(obj.y);
    if (w) w.value = fmt(obj.w);
    if (h) h.value = fmt(obj.h);
  }

  /* ------------------------------------------------------------------ */
  /* Palette drag & drop                                                 */
  /* ------------------------------------------------------------------ */

  function setupDragSource(el, payload) {
    el.draggable = true;
    el.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("application/x-milenium", JSON.stringify(payload));
      e.dataTransfer.effectAllowed = "copy";
    });
  }

  function onPageDrop(e) {
    e.preventDefault();
    if (ui.preview) return;
    const raw = e.dataTransfer.getData("application/x-milenium");
    if (!raw) return;
    let payload;
    try { payload = JSON.parse(raw); } catch { return; }
    const pt = pagePoint(e);

    if (payload.kind === "story") {
      const story = storyById(payload.id);
      if (!story) return;
      addObject(textObject({
        x: clamp(pt.x - 45, 0, page().width - 40),
        y: clamp(pt.y - 20, 0, page().height - 30),
        w: 90, h: 110,
        html: storyTemplateHtml(story), storyId: story.id,
        name: story.headline.slice(0, 46), cols: 2, colGap: 5
      }), "Place story");
    } else if (payload.kind === "asset") {
      const asset = assetById(payload.id);
      if (!asset) return;
      addObject(imageObject({
        x: clamp(pt.x - 40, 0, page().width - 40),
        y: clamp(pt.y - 30, 0, page().height - 30),
        w: 80, h: 60, assetId: asset.id, src: asset.src,
        name: asset.name.replace(/\.[a-z0-9]+$/i, "")
      }), "Place image");
    }
    renderStories();
  }

  /* ------------------------------------------------------------------ */
  /* Panels                                                              */
  /* ------------------------------------------------------------------ */

  function renderPageList() {
    const list = $("#pageList");
    if (!list) return;
    list.classList.add("nav-tree");
    const groups = new Map();
    (doc.sectionPlan || []).forEach((sec) => groups.set(sec, []));
    doc.pages.forEach((p, i) => {
      const sec = p.section || "News";
      if (!groups.has(sec)) groups.set(sec, []);
      groups.get(sec).push({ p, i });
    });
    if (!ui.sectionsInitialized) {
      doc.pages.forEach((p) => ui.expandedSections.add(p.section || "News"));
      ui.sectionsInitialized = true;
    }
    if (!ui.expandedEditions) ui.expandedEditions = new Set([doc.name]);
    list.innerHTML = `<div class="tree-root"><span class="tree-chev">&#9662;</span><span class="tree-folder">&#128193;</span><span class="tree-label">${esc(ui.publication)}</span><span class="tree-user">(avinaash)</span></div>`;

    const editionRow = document.createElement("div");
    const edOpen = ui.expandedEditions.has(doc.name);
    editionRow.className = "tree-row tree-edition";
    editionRow.innerHTML = `<span class="tree-chev">${edOpen ? "&#9662;" : "&#9656;"}</span>
      <span class="tree-lock" title="Edition">&#128274;</span>
      <span class="tree-folder">&#128193;</span>
      <span class="tree-label">${esc(doc.name)}</span>
      <span class="tree-meta">${doc.pages.length} pages</span>`;
    editionRow.addEventListener("click", () => {
      if (edOpen) ui.expandedEditions.delete(doc.name);
      else ui.expandedEditions.add(doc.name);
      renderPageList();
    });
    list.appendChild(editionRow);

    if (edOpen) {
      for (const [section, entries] of groups) {
        const expanded = ui.expandedSections.has(section);
        const secRow = document.createElement("div");
        secRow.className = "tree-row tree-section";
        secRow.innerHTML = `<span class="tree-chev">${expanded ? "&#9662;" : "&#9656;"}</span>
          <span class="tree-lock" title="Section template">&#128274;</span>
          <span class="tree-folder">&#128193;</span>
          <span class="tree-label">${esc(section)}</span>
          <span class="tree-meta">${entries.length} page${entries.length === 1 ? "" : "s"}</span>`;
        secRow.addEventListener("click", () => {
          if (ui.expandedSections.has(section)) ui.expandedSections.delete(section);
          else ui.expandedSections.add(section);
          renderPageList();
        });
        list.appendChild(secRow);
        if (!expanded) continue;
        entries.forEach(({ p, i }) => {
          const row = document.createElement("div");
          row.className = "tree-row tree-child" + (i === ui.pageIndex ? " active" : "");
          row.innerHTML = `<span class="tree-chev">&#9656;</span>
            <span class="tree-lock" title="${p.locked ? "Locked page" : "Template page"}">&#128274;</span>
            <span class="tree-page">&#9636;</span>
            <span class="tree-label">${esc(p.name)}</span>
            <span class="tree-meta">${p.objects.length} objects</span>
            <span class="page-tools">
              <button class="icon-btn" data-pg="lock" title="Lock page">${p.locked ? "&#128274;" : "&#128275;"}</button>
              <button class="icon-btn" data-pg="dup" title="Duplicate page">&#10697;</button>
              <button class="icon-btn" data-pg="del" title="Delete page">&#10005;</button>
            </span>`;
          row.addEventListener("click", (e) => {
            const btn = e.target.closest("[data-pg]");
            if (btn) {
              e.stopPropagation();
              if (btn.dataset.pg === "dup") duplicatePage(i);
              else if (btn.dataset.pg === "del") deletePage(i);
              else if (btn.dataset.pg === "lock") { p.locked = !p.locked; commit("Lock page"); renderPageList(); }
              return;
            }
            switchPage(i);
          });
          row.addEventListener("dblclick", (e) => {
            if (e.target.closest("[data-pg]")) return;
            renamePage(i, row);
          });
          list.appendChild(row);
        });
      }
    }

    if (!ui.expandedClosed) ui.expandedClosed = new Set();
    const seenEd = new Set([doc.name]);
    (doc.editions || []).forEach((ed) => {
      if (!ed || !ed.name || seenEd.has(ed.name)) return;
      seenEd.add(ed.name);
      const open = ui.expandedClosed.has(ed.name);
      const row = document.createElement("div");
      row.className = "tree-row tree-edition tree-closed";
      row.innerHTML = `<span class="tree-chev">${open ? "&#9662;" : "&#9656;"}</span>
        <span class="tree-lock" title="Closed edition">&#128274;</span>
        <span class="tree-folder">&#128193;</span>
        <span class="tree-label">${esc(ed.name)}</span>
        <span class="tree-meta">${ed.pages || 0} pages</span>
        <span class="page-tools"><button class="icon-btn" data-ed="copy" title="Create a local copy of this edition">&#10697;</button></span>`;
      row.addEventListener("click", (e) => {
        if (e.target.closest("[data-ed]")) {
          e.stopPropagation();
          openEditionCopy(ed);
          return;
        }
        if (open) ui.expandedClosed.delete(ed.name);
        else ui.expandedClosed.add(ed.name);
        renderPageList();
      });
      row.addEventListener("dblclick", (e) => {
        if (e.target.closest("[data-ed]")) return;
        openEditionCopy(ed);
      });
      list.appendChild(row);
      if (!open) return;

      const total = ed.pages || 0;
      const shown = Math.min(total, 40);
      for (let i = 1; i <= shown; i++) {
        const pr = document.createElement("div");
        pr.className = "tree-row tree-child tree-server";
        pr.innerHTML = `<span class="tree-chev">&#9656;</span>
          <span class="tree-lock">&#128274;</span>
          <span class="tree-page">&#9636;</span>
          <span class="tree-label">Page ${i}</span>
          <span class="tree-meta">server</span>`;
        pr.addEventListener("click", () => openEditionCopy(ed));
        list.appendChild(pr);
      }
      if (total > shown) {
        const more = document.createElement("div");
        more.className = "tree-row tree-child tree-server";
        more.innerHTML = `<span class="tree-label" style="padding-left:26px">+ ${total - shown} more pages on the server</span>`;
        list.appendChild(more);
      }
    });
  }

  function openEditionCopy(ed) {
    openModal(`<h2>${esc(ed.name)}</h2>
      <p>This edition is <b>closed</b>: it is stored on the Milenium server and opened from there with
      <b>System &rarr; Connect</b>. The offline rebuild keeps one working issue, so nothing was loaded for it.</p>
      <p>You can create a local working copy of its structure: ${ed.pages || 0} blank pages in this
      document, grouped under a section named after the edition.</p>
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool primary" id="edCopy">Create local copy</button>
      </div>`);
    const ok = $("#edCopy");
    if (ok) ok.addEventListener("click", () => {
      const n = clamp(Math.round(ed.pages || 4), 1, 64);
      const base = page();
      const w = base ? base.width : PAGE_PRESETS.tabloid.width;
      const h = base ? base.height : PAGE_PRESETS.tabloid.height;
      for (let i = 1; i <= n; i++) {
        const p = defaultPage(w, h, "Page " + i, "blank");
        p.section = ed.name;
        p.status = "Design";
        doc.pages.push(p);
      }
      ui.pageIndex = doc.pages.length - n;
      ui.expandedSections.add(ed.name);
      commit("Open local edition copy");
      renderAll();
      closeModal();
      toast(ed.name + ": local copy with " + n + " pages");
    });
  }
  function thumbBars(p) {
    return p.objects.slice(0, 14).map((o) => {
      const l = (o.x / p.width) * 100, t = (o.y / p.height) * 100;
      const w = (o.w / p.width) * 100, h = (o.h / p.height) * 100;
      const bg = o.type === "image" ? "#b9b2a2" : o.type === "shape" ? "#3a3a3a" : "#d6d0c2";
      return `<i style="left:${l}%;top:${t}%;width:${w}%;height:${h}%;background:${bg}"></i>`;
    }).join("");
  }

  const BUILTIN_TEMPLATES = [
    { id: "front", name: "Front page", desc: "Masthead, lead story, sidebar, three briefs" },
    { id: "inside", name: "Inside page", desc: "Section bar, three columns, photo, follow-ups" },
    { id: "sport", name: "Sport page", desc: "Lead photo, match report, results briefs" },
    { id: "blank", name: "Blank page", desc: "Guides only — start from scratch" }
  ];

  function templateBars(kind) {
    const layouts = {
      front: [[8, 8, 84, 6], [8, 18, 52, 28], [64, 18, 28, 28], [8, 50, 52, 18], [64, 50, 28, 18], [8, 72, 84, 20]],
      inside: [[8, 6, 84, 5], [8, 15, 25, 40], [37, 15, 25, 40], [66, 15, 26, 40], [8, 59, 84, 32]],
      sport: [[8, 6, 84, 32], [8, 42, 84, 8], [8, 54, 40, 34], [52, 54, 40, 34]],
      blank: []
    };
    return (layouts[kind] || layouts.front).map(([x, y, w, h]) => `<i style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></i>`).join("");
  }

  function renderTemplates() {
    const list = $("#templateList");
    if (!list) return;
    list.innerHTML = "";
    const saved = (doc.templates || []).map((t, i) => ({ id: "saved:" + i, name: t.name, desc: "Saved page template · " + t.objects.length + " objects" }));
    [...BUILTIN_TEMPLATES, ...saved].forEach((t) => {
      const card = document.createElement("div");
      card.className = "template-card";
      card.innerHTML = `<div class="template-preview">${templateBars(t.id.split(":")[0] || "front")}</div>
        <div><div class="template-name">${esc(t.name)}</div><div class="template-meta">${esc(t.desc)}</div></div>
        <div class="template-actions"><button class="mini-btn" data-tpl="${t.id}">Apply</button></div>`;
      card.querySelector("[data-tpl]").addEventListener("click", () => {
        if (t.id.startsWith("saved:")) applySavedTemplate(parseInt(t.id.split(":")[1], 10));
        else applyTemplateAction(t.id);
      });
      list.appendChild(card);
    });
  }

  function applySavedTemplate(index) {
    const tpl = (doc.templates || [])[index];
    if (!tpl) return;
    const p = page();
    p.objects = JSON.parse(JSON.stringify(tpl.objects || [])).map((o) => Object.assign({}, o, { id: uid(o.type ? o.type[0] : "o") }));
    commit("Apply saved template");
    ui.selection = [];
    renderAll();
    toast("Template “" + tpl.name + "” applied");
  }

  function savePageAsTemplate() {
    const p = page();
    doc.templates = doc.templates || [];
    doc.templates.push({
      name: p.name + " template",
      width: p.width, height: p.height,
      objects: JSON.parse(JSON.stringify(p.objects))
    });
    commit("Save template");
    renderTemplates();
    activateTab("templates");
    toast("Page saved as template");
  }

  function renderStories() {
    const list = $("#storyList");
    if (!list) return;
    list.innerHTML = "";
    const shown = doc.stories.filter((s) => matchesStory(s, ui.storyQuery));
    if (ui.storyQuery && !shown.length) {
      list.innerHTML = `<div class="note" style="padding:8px">No stories match “${esc(ui.storyQuery)}”.</div>`;
      return;
    }
    shown.forEach((s) => {
      const placed = page().objects.filter((o) => o.storyId === s.id).length;
      const total = doc.pages.reduce((n, p) => n + p.objects.filter((o) => o.storyId === s.id).length, 0);
      const card = document.createElement("div");
      card.className = "story-card";
      card.innerHTML = `
        <div class="story-headline">${esc(s.headline)}</div>
        <div class="story-meta">
          <span class="story-chip">${esc(s.category)}</span>
          <span>${esc(s.author)}</span>
          <span>${s.words} words</span>
          ${total ? `<span class="story-chip placed">placed ×${total}</span>` : ""}
        </div>
        <div class="story-snippet">${esc(String(s.body || "").replace(/<[^>]+>/g, " ").slice(0, 160))}</div>
        <div class="story-actions">
          <button class="mini-btn" data-story="place">Place here</button>
          <button class="mini-btn" data-story="preview">Preview</button>
        </div>`;
      setupDragSource(card, { kind: "story", id: s.id });
      card.addEventListener("click", (e) => {
        const b = e.target.closest("[data-story]");
        if (!b) return;
        if (b.dataset.story === "place") placeStory(s);
        else previewStory(s);
      });
      void placed;
      list.appendChild(card);
    });
  }

  function placeStory(story) {
    const p = page();
    const c = contentBox(p);
    const count = p.objects.filter((o) => o.storyId === story.id).length;
    addObject(textObject({
      x: c.x + (count % 3) * 10, y: c.y + 20 + (count % 3) * 10,
      w: Math.min(100, c.w), h: 100,
      html: storyTemplateHtml(story), storyId: story.id,
      name: story.headline.slice(0, 46), cols: 2, colGap: 5
    }), "Place story");
    renderStories();
    toast("Story placed on " + p.name);
  }

  function renderAssets() {
    const grid = $("#assetGrid");
    if (!grid) return;
    grid.innerHTML = "";
    if (!doc.assets.length) {
      grid.innerHTML = '<div class="note">No images yet. Upload photos to place them on pages.</div>';
      return;
    }
    doc.assets.forEach((a) => {
      const card = document.createElement("div");
      card.className = "asset-card";
      card.innerHTML = `<img src="${a.src}" alt="${esc(a.name)}"><div class="asset-name">${esc(a.name)}</div>`;
      setupDragSource(card, { kind: "asset", id: a.id });
      card.addEventListener("dblclick", () => {
        addObject(imageObject({
          x: 30, y: 30, w: 90, h: 65, assetId: a.id, src: a.src,
          name: a.name.replace(/\.[a-z0-9]+$/i, "")
        }), "Place image");
      });
      grid.appendChild(card);
    });
  }

  function renderLayers() {
    const list = $("#layerList");
    if (!list) return;
    const p = page();
    list.innerHTML = "";
    if (!p.objects.length) {
      list.innerHTML = '<div class="note">No objects on this page. Apply a template or drag a story in.</div>';
      return;
    }
    [...p.objects].reverse().forEach((o) => {
      const row = document.createElement("div");
      row.className = "layer-row" + (isSelected(o.id) ? " active" : "");
      row.innerHTML = `<span class="layer-type">${o.type === "text" ? "T" : o.type === "image" ? "▣" : "▬"}</span>
        <span class="layer-name">${esc(o.name)}</span>
        <button class="icon-btn ${o.visible ? "" : "hidden-flag"}" data-ly="vis" title="Show/hide">${o.visible ? "◉" : "○"}</button>
        <button class="icon-btn ${o.locked ? "on" : ""}" data-ly="lock" title="Lock">${o.locked ? "🔒" : "🔓"}</button>`;
      row.addEventListener("click", (e) => {
        const b = e.target.closest("[data-ly]");
        if (b) {
          e.stopPropagation();
          if (b.dataset.ly === "vis") { o.visible = !o.visible; commit("Toggle visibility"); }
          else { o.locked = !o.locked; commit("Toggle lock"); }
          renderStage(); renderLayers(); renderInspector();
          return;
        }
        select([o.id]);
      });
      list.appendChild(row);
    });
  }

  function renderStatus() {
    updateStatus();
    const z = $("#zoomLabel");
    if (z) z.textContent = Math.round(ui.zoom * 100) + "%";
    const sz = $("#statusZoom");
    if (sz) sz.textContent = Math.round(ui.zoom * 100) + "%";
    const snapBtn = $("#snapBtn");
    if (snapBtn) { snapBtn.title = ui.snap ? "Snapping on" : "Snapping off"; snapBtn.classList.toggle("on", ui.snap); }
    const pv = $("#previewBtn");
    if (pv) pv.classList.toggle("on", ui.preview);
    const saved = $("#statusSaved");
    if (saved && lastSaved) saved.textContent = "Saved " + lastSaved.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function updateStatus() {
    const p = page();
    const left = $("#statusLeft");
    if (left) left.textContent = `Page ${ui.pageIndex + 1} of ${doc.pages.length} · ${p.name}`;
    const mid = $("#statusMid");
    if (mid) {
      const objs = selectedObjects();
      const w = objs.reduce((n, o) => n + (o.type === "text" ? words(o.html) : 0), 0);
      mid.textContent = objs.length
        ? `${objs.length} selected · ${fmt(objs[0].x)}, ${fmt(objs[0].y)} mm · ${fmt(objs[0].w)} × ${fmt(objs[0].h)} mm${w ? ` · ${w} words` : ""}`
        : `${p.width} × ${p.height} mm · ${p.columns} columns · ${p.objects.length} objects`;
    }
    const docTitle = $("#docTitle");
    if (docTitle && document.activeElement !== docTitle) docTitle.value = doc.name;
    const winName = $("#winDocName");
    if (winName) winName.textContent = doc.name;
    const docSub = $("#docSub");
    if (docSub) docSub.textContent = doc.issue + " · " + doc.pages.length + " pages";
  }

  function updateRulers() {
    const h = $("#rulerH"), v = $("#rulerV");
    if (!h || !v) return;
    const stepPx = px(10);
    const width = h.clientWidth, height = v.clientHeight;
    let sh = "", sv = "";
    for (let i = 0, x = 0; x < width; i++, x += stepPx) {
      const major = i % 5 === 0;
      sh += `<span class="tick ${major ? "major" : ""}" style="left:${x}px"></span>`;
      if (major) sh += `<span class="lbl" style="left:${x}px">${i * 10}</span>`;
    }
    for (let i = 0, y = 0; y < height; i++, y += stepPx) {
      const major = i % 5 === 0;
      sv += `<span class="tick ${major ? "major" : ""}" style="top:${y}px"></span>`;
      if (major) sv += `<span class="lbl" style="top:${y}px">${i * 10}</span>`;
    }
    h.innerHTML = sh;
    v.innerHTML = sv;
  }

  function renderDocTabs() {
    const bar = $("#docTabs");
    if (!bar) return;
    bar.innerHTML = "";
    doc.pages.forEach((p, i) => {
      const tab = document.createElement("div");
      tab.className = "doc-tab" + (i === ui.pageIndex ? " active" : "");
      tab.innerHTML = `<span>${esc(doc.name)}: ${esc(p.section || "News")} : ${esc(p.name)}</span><span class="x">&#10005;</span>`;
      tab.addEventListener("click", (e) => {
        if (e.target.classList.contains("x")) {
          e.stopPropagation();
          toast("Pages are managed in the Navigator.");
          return;
        }
        switchPage(i);
      });
      bar.appendChild(tab);
    });
  }

  function renderAll() {
    renderPageList();
    renderDocTabs();
    renderTemplates();
    renderStories();
    renderAssets();
    renderLayers();
    renderStage();
    renderInspector();
    renderStatus();
    updateHistoryButtons();
  }

  /* ------------------------------------------------------------------ */
  /* Page operations                                                     */
  /* ------------------------------------------------------------------ */

  function switchPage(i) {
    if (i === ui.pageIndex) return;
    closeEditor(false);
    ui.pageIndex = clamp(i, 0, doc.pages.length - 1);
    const target = doc.pages[ui.pageIndex];
    if (target) ui.expandedSections.add(target.section || "News");
    ui.selection = [];
    renderAll();
    const item = $$(".tree-row")[ui.pageIndex];
    if (item) item.scrollIntoView({ block: "nearest" });
  }

  // Reshape the working edition to the section plan captured from Designer.
  // Pages that already exist in a section keep their content.
  function applyEditionPlan(label) {
    const base = page();
    const w = base ? base.width : PAGE_PRESETS.tabloid.width;
    const h = base ? base.height : PAGE_PRESETS.tabloid.height;
    const oldBySection = new Map();
    doc.pages.forEach((p) => {
      const sec = p.section || "News";
      if (!oldBySection.has(sec)) oldBySection.set(sec, []);
      oldBySection.get(sec).push(p);
    });

    const pages = [];
    STANDARD_SECTIONS.forEach(([sec, count]) => {
      const reuse = oldBySection.get(sec) || [];
      for (let i = 0; i < count; i++) {
        const n = pages.length + 1;
        const src = reuse[i];
        const p = defaultPage(w, h, pageLabel(n), "blank");
        p.section = sec;
        p.status = "Design";
        if (src && src.objects && src.objects.length) {
          p.objects = src.objects.map((o) => {
            const copy = JSON.parse(JSON.stringify(o));
            copy.id = uid(o.type[0]);
            return copy;
          });
        }
        pages.push(p);
      }
    });

    doc.pages = pages;
    doc.sectionPlan = STANDARD_SECTIONS.map(([s]) => s);
    doc.planVersion = 4;
    ui.pageIndex = 0;
    ui.selection = [];
    ui.expandedSections = new Set(doc.sectionPlan);
    if (label) commit(label);
    return pages.length;
  }

  function addStandardSections() {
    return applyEditionPlan("Apply edition plan");
  }

  function newEdition() {
    const now = new Date();
    const name = editionNameFor(now);
    const pretty = now.toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
    const pages = doc.pages.length;
    openModal(`<h2>New edition</h2>
      <p>Creates the working edition for <b>${esc(pretty)}</b>, named the way Milenium Designer names it
      (publication code + edition date):</p>
      <div class="layer-row" style="padding:6px"><span class="layer-type">&#128196;</span>
        <span class="layer-name">${esc(name)}</span>
        <span class="layer-meta">${pages} page${pages === 1 ? "" : "s"} archived</span></div>
      <p class="note">The edition currently open (${esc(doc.name)}) is kept in the navigator as a closed edition.
      The new edition starts with the section plan Frontpage, News without Borders, Sports and World, ready to
      fill from the Stories panel.</p>
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool primary" id="edNew">Create edition</button>
      </div>`);
    const ok = $("#edNew");
    if (ok) ok.addEventListener("click", () => {
      doc.editions = doc.editions || [];
      if (doc.name !== name && doc.pages.length && !doc.editions.some((e) => e.name === doc.name)) {
        doc.editions.unshift({ name: doc.name, pages: doc.pages.length, date: doc.editionDate || "" });
      }
      doc.name = name;
      doc.editionDate = isoDate(now);
      doc.issue = "Working issue \u2013 " + pretty;
      const w = PAGE_PRESETS.tabloid.width;
      const h = PAGE_PRESETS.tabloid.height;
      doc.pages = [];
      doc.sectionPlan = STANDARD_SECTIONS.map(([s]) => s);
      doc.planVersion = 4;
      STANDARD_SECTIONS.forEach(([sec, count]) => {
        for (let i = 0; i < count; i++) {
          const n = doc.pages.length + 1;
          const p = defaultPage(w, h, pageLabel(n), "blank");
          p.section = sec;
          p.status = "Design";
          doc.pages.push(p);
        }
      });
      ui.pageIndex = 0;
      ui.selection = [];
      ui.expandedSections = new Set(doc.sectionPlan);
      ui.expandedEditions = new Set([name]);
      commit("New edition");
      renderAll();
      closeModal();
      const sub = $("#docSub");
      if (sub) sub.textContent = doc.issue + " \u2013 " + doc.pages.length + " pages";
      toast(name + " created");
    });
  }

  function addPage() {
    const preset = PAGE_PRESETS[ui.newPagePreset || "tabloid"] || PAGE_PRESETS.tabloid;
    const p = defaultPage(preset.width, preset.height, "Page " + (doc.pages.length + 1), "inside");
    doc.pages.push(p);
    ui.pageIndex = doc.pages.length - 1;
    ui.expandedSections.add(p.section || "News");
    ui.selection = [];
    commit("Add page");
    renderAll();
    toast(preset.label + " page added");
  }

  function duplicatePage(i) {
    const src = doc.pages[i];
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = uid("p");
    copy.name = src.name + " copy";
    copy.objects.forEach((o) => { o.id = uid(o.type[0]); });
    doc.pages.splice(i + 1, 0, copy);
    ui.pageIndex = i + 1;
    ui.expandedSections.add(copy.section || "News");
    ui.selection = [];
    commit("Duplicate page");
    renderAll();
    toast("Page duplicated");
  }

  function deletePage(i) {
    if (doc.pages.length <= 1) { toast("A document needs at least one page."); return; }
    const removed = doc.pages.splice(i, 1)[0];
    ui.pageIndex = clamp(ui.pageIndex, 0, doc.pages.length - 1);
    ui.selection = [];
    commit("Delete page");
    renderAll();
    toast(`“${removed.name}” deleted — undo with Ctrl+Z`);
  }

  function renamePage(i, item) {
    const p = doc.pages[i];
    const nameEl = $(".tree-label", item);
    if (!nameEl) return;
    const input = document.createElement("input");
    input.className = "inp";
    input.value = p.name;
    input.style.height = "22px";
    nameEl.replaceWith(input);
    input.focus();
    input.select();
    let finished = false;
    const finish = (save) => {
      if (finished) return;
      finished = true;
      if (save && input.value.trim()) {
        p.name = input.value.trim().slice(0, 60);
        commit("Rename page");
      }
      renderPageList();
      renderInspector();
    };
    input.addEventListener("blur", () => finish(true));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); input.blur(); }
      if (e.key === "Escape") { e.preventDefault(); finish(false); }
      e.stopPropagation();
    });
  }

  function applyTemplateAction(kind) {
    applyTemplate(page(), kind, false);
    toast("Template applied: " + kind);
  }

  /* ------------------------------------------------------------------ */
  /* Story import                                                        */
  /* ------------------------------------------------------------------ */

  function importXmlFiles(files) {
    const readers = Array.from(files).map((file) => new Promise((resolve) => {
      const fr = new FileReader();
      fr.onload = () => resolve({ name: file.name, text: String(fr.result || "") });
      fr.onerror = () => resolve(null);
      fr.readAsText(file, "utf-8");
    }));
    Promise.all(readers).then((items) => {
      let added = 0;
      items.forEach((item) => {
        if (!item) return;
        const parser = new DOMParser();
        const xml = parser.parseFromString(item.text, "text/xml");
        if (xml.querySelector("parsererror")) {
          toast("Could not parse " + item.name);
          return;
        }
        const nodes = Array.from(xml.querySelectorAll("BERNAMA_NEWS"));
        const list = nodes.length ? nodes : [xml.documentElement];
        list.forEach((node) => {
          const get = (tag) => {
            const el = node.querySelector(tag);
            return el ? el.textContent.trim() : "";
          };
          const storyText = get("STORY");
          if (!get("HEADLINE") && !storyText) return;
          doc.stories.push(makeStory({
            headline: get("HEADLINE") || get("ID") || item.name.replace(/\.xml$/i, ""),
            category: get("CATEGORY") || "WIRE",
            author: get("AUTHOR") || "Bernama",
            slug: get("SLUG"),
            date: get("RELEASE_DATE"),
            source: "Bernama",
            body: sanitizeHtml(storyText)
          }));
          added++;
        });
      });
      if (added) {
        commit("Import wire stories");
        renderStories();
        toast(`${added} stor${added === 1 ? "y" : "ies"} imported`);
      } else {
        toast("No BERNAMA_NEWS records found in the selected file(s).");
      }
    });
  }

  function previewStory(story) {
    openModal(`
      <h2>${esc(story.headline)}</h2>
      <p style="margin-bottom:2px"><strong>${esc(story.category)}</strong> · ${esc(story.author)} · ${esc(story.date)} · ${story.words} words</p>
      <div class="story-preview" style="margin-top:14px;max-height:46vh;overflow:auto;border-top:1px solid #333a48;padding-top:12px;font-family:Georgia,serif;font-size:14px;line-height:1.55;color:#dfe3ec">
        ${storyBodyHtml(story)}
      </div>
      <div class="modal-actions">
        <button class="tbtn" data-close>Close</button>
        <button class="tbtn primary" data-place-story>Place on page</button>
      </div>`);
    $("#modal").querySelector("[data-place-story]").addEventListener("click", () => {
      closeModal();
      placeStory(story);
    });
  }

  function newStoryModal() {
    openModal(`
      <h2>New story</h2>
      <p>Write a story for the desk. Headline, author and body are enough; it will appear in the story list and can be dragged onto any page.</p>
      <div class="modal-field"><label>Headline</label><input id="nsHeadline" placeholder="Short, factual headline"></div>
      <div class="modal-field" style="display:flex;gap:8px">
        <div style="flex:1"><label>Category</label><input id="nsCategory" value="NEWS"></div>
        <div style="flex:1"><label>Author</label><input id="nsAuthor" value="Staff"></div>
      </div>
      <div class="modal-field"><label>Body</label><textarea id="nsBody" placeholder="First paragraph…&#10;&#10;Second paragraph…"></textarea></div>
      <div class="modal-actions">
        <button class="tbtn" data-close>Cancel</button>
        <button class="tbtn primary" id="nsCreate">Create story</button>
      </div>`);
    $("#nsCreate").addEventListener("click", () => {
      const headline = $("#nsHeadline").value.trim();
      if (!headline) { toast("A headline is required."); return; }
      const story = makeStory({
        headline,
        category: $("#nsCategory").value.trim() || "NEWS",
        author: $("#nsAuthor").value.trim() || "Staff",
        body: plainToHtml($("#nsBody").value),
        source: "Desk"
      });
      doc.stories.unshift(story);
      commit("Add story");
      renderStories();
      closeModal();
      toast("Story added to the wire list");
    });
  }

  function uploadImages(files) {
    let pending = Array.from(files).length;
    if (!pending) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith("image/")) { pending--; return; }
      const fr = new FileReader();
      fr.onload = () => {
        doc.assets.push({ id: uid("a"), name: file.name, src: String(fr.result) });
        if (--pending === 0) {
          commit("Upload images");
          renderAssets();
          toast("Images added");
        }
      };
      fr.onerror = () => { pending--; };
      fr.readAsDataURL(file);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Arrange actions                                                     */
  /* ------------------------------------------------------------------ */

  function arrange(action) {
    const p = page();
    const objs = selectedObjects();
    if (!objs.length) return;

    if (action === "delete") {
      p.objects = p.objects.filter((o) => !ui.selection.includes(o.id));
      ui.selection = [];
      commit("Delete object");
      renderAll();
      return;
    }
    if (action === "duplicate") {
      const copies = objs.map((o) => {
        const c = JSON.parse(JSON.stringify(o));
        c.id = uid(o.type[0]);
        c.x += 4; c.y += 4;
        c.name = dedupeName(p, o.name + " copy");
        return c;
      });
      p.objects.push(...copies);
      ui.selection = copies.map((c) => c.id);
      commit("Duplicate object");
      renderAll();
      return;
    }
    if (action === "front" || action === "back") {
      const moving = p.objects.filter((o) => ui.selection.includes(o.id));
      const rest = p.objects.filter((o) => !ui.selection.includes(o.id));
      p.objects = action === "front" ? [...rest, ...moving] : [...moving, ...rest];
      commit("Reorder object");
      renderStage(); renderLayers();
      return;
    }

    if (action === "forward" || action === "backward") {
      const step = action === "forward" ? 1 : -1;
      const order = p.objects.slice();
      const idx = order.map((o, i) => (ui.selection.includes(o.id) ? i : -1)).filter((i) => i >= 0);
      idx.sort((a, b) => (step > 0 ? b - a : a - b));
      for (const i of idx) {
        const j = i + step;
        if (j < 0 || j >= order.length) continue;
        [order[i], order[j]] = [order[j], order[i]];
      }
      p.objects = order;
      commit("Reorder object");
      renderStage(); renderLayers();
      return;
    }

    if (action.startsWith("align:")) {
      const kind = action.split(":")[1];
      const c = contentBox(p);
      const bounds = objs.reduce((acc, o) => ({
        minX: Math.min(acc.minX, o.x), minY: Math.min(acc.minY, o.y),
        maxX: Math.max(acc.maxX, o.x + o.w), maxY: Math.max(acc.maxY, o.y + o.h)
      }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
      objs.forEach((o) => {
        if (kind === "left") o.x = c.x;
        if (kind === "right") o.x = c.x + c.w - o.w;
        if (kind === "hcenter") o.x = c.x + (c.w - o.w) / 2;
        if (kind === "top") o.y = c.y;
        if (kind === "bottom") o.y = c.y + c.h - o.h;
        if (kind === "vcenter") o.y = c.y + (c.h - o.h) / 2;
        refreshObject(o);
      });
      void bounds;
      commit("Align objects");
      renderInspector();
      renderStage();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Zoom                                                                */
  /* ------------------------------------------------------------------ */

  function setZoom(z) {
    ui.zoom = clamp(Math.round(z * 100) / 100, 0.2, 3);
    renderStage();
    renderStatus();
  }

  function syncPageBar() {
    const pct = Math.round(ui.zoom * 100);
    const slider = $("#pbZoom");
    if (slider) slider.value = String(pct);
    const label = $("#pbPct");
    if (label) label.textContent = pct + " %";
    const ed = $("#pbEdition");
    if (ed) {
      ed.innerHTML = doc.pages
        .map((p, i) => `<option value="${i}"${i === ui.pageIndex ? " selected" : ""}>${i + 1} ${esc(p.status || "First Edition")}</option>`)
        .join("");
    }
  }

  function fitPage() {
    const scroll = $("#canvasScroll");
    const p = page();
    if (!scroll) return;
    const availW = scroll.clientWidth - 80;
    const availH = scroll.clientHeight - 90;
    const z = Math.min(availW / (p.width * MM), availH / (p.height * MM));
    setZoom(z);
  }

  /* ------------------------------------------------------------------ */
  /* Print / export                                                      */
  /* ------------------------------------------------------------------ */

  function buildPrintDocument() {
    const root = $("#printRoot");
    root.innerHTML = "";
    const size = document.createElement("style");
    size.textContent = `@page { size: ${doc.pages[0].width}mm ${doc.pages[0].height}mm; margin: 0; }`;
    root.appendChild(size);

    doc.pages.forEach((p) => {
      const pg = document.createElement("div");
      pg.className = "print-page";
      pg.style.width = p.width + "mm";
      pg.style.height = p.height + "mm";
      pg.style.background = p.background || "#fff";

      p.objects.forEach((o) => {
        if (!o.visible) return;
        const el = document.createElement("div");
        el.className = "print-obj";
        el.style.left = o.x + "mm";
        el.style.top = o.y + "mm";
        el.style.width = Math.max(0.5, o.w) + "mm";
        el.style.height = Math.max(0.5, o.h) + "mm";
        el.style.opacity = String(o.opacity);
        el.style.transform = o.rotation ? `rotate(${o.rotation}deg)` : "none";

        const inner = document.createElement("div");
        inner.className = "obj-inner";
        inner.style.cssText = "width:100%;height:100%;overflow:hidden;";

        if (o.type === "text") {
          const t = document.createElement("div");
          t.style.fontFamily = fontCss(o.font);
          t.style.fontSize = o.size + "pt";
          t.style.lineHeight = String(o.leading);
          t.style.letterSpacing = (o.tracking || 0) + "em";
          t.style.textAlign = o.align;
          t.style.color = o.color;
          t.style.fontWeight = o.bold ? "700" : "400";
          t.style.fontStyle = o.italic ? "italic" : "normal";
          t.style.textTransform = o.uppercase ? "uppercase" : "none";
          t.style.padding = (o.pad || 0) + "mm";
          t.style.columnCount = String(Math.max(1, o.cols || 1));
          t.style.columnGap = (o.colGap || 5) + "mm";
          t.style.columnFill = "auto";
          t.style.height = "100%";
          t.style.overflow = "hidden";
          t.style.whiteSpace = "normal";
          t.style.wordWrap = "break-word";
          t.innerHTML = sanitizeHtml(o.html || "");
          inner.appendChild(t);
        } else if (o.type === "image") {
          const img = document.createElement("img");
          img.src = o.src || "";
          img.style.width = "100%";
          img.style.height = "100%";
          img.style.objectFit = o.fit;
          img.style.objectPosition = `${50 + (o.offX || 0)}% ${50 + (o.offY || 0)}%`;
          let tf = `scale(${clamp(o.zoom || 1, 0.2, 4)})`;
          if (o.flipH) tf += " scaleX(-1)";
          if (o.flipV) tf += " scaleY(-1)";
          img.style.transform = tf;
          const fs = [];
          if (o.filter === "grayscale") fs.push("grayscale(1)");
          if (o.filter === "sepia") fs.push("sepia(.75)");
          if (o.brightness != null && o.brightness !== 1) fs.push(`brightness(${o.brightness})`);
          if (o.contrast != null && o.contrast !== 1) fs.push(`contrast(${o.contrast})`);
          if (o.saturate != null && o.saturate !== 1) fs.push(`saturate(${o.saturate})`);
          img.style.filter = fs.length ? fs.join(" ") : "none";
          inner.appendChild(img);
        } else {
          inner.style.background = o.fill || "transparent";
          inner.style.border = o.strokeWidth ? `${o.strokeWidth}mm solid ${o.stroke}` : "none";
          inner.style.borderRadius = (o.radius || 0) + "mm";
        }

        el.appendChild(inner);
        pg.appendChild(el);
      });

      if (doc.output && doc.output.cropMarks) {
        const tick = (left, top, w, h) => {
          const m = document.createElement("div");
          m.className = "crop-tick";
          m.style.cssText = `position:absolute;left:${left}mm;top:${top}mm;width:${w}mm;height:${h}mm;background:#000`;
          pg.appendChild(m);
        };
        const inset = 1.2, len = 5, th = 0.2;
        tick(inset, inset, len, th); tick(inset, inset, th, len);
        tick(p.width - inset - len, inset, len, th); tick(p.width - inset - th, inset, th, len);
        tick(inset, p.height - inset - th, len, th); tick(inset, p.height - inset - len, th, len);
        tick(p.width - inset - len, p.height - inset - th, len, th);
        tick(p.width - inset - th, p.height - inset - len, th, len);
      }

      root.appendChild(pg);
    });

    return { pages: doc.pages.length, objects: doc.pages.reduce((n, p) => n + p.objects.filter((o) => o.visible).length, 0) };
  }

  function exportPdf() {
    closeEditor(false);
    buildPrintDocument();
    toast("Choose “Save as PDF” in the print dialog. Use the same paper size for exact output.", 5000);
    setTimeout(() => window.print(), 300);
  }

  window.addEventListener("afterprint", () => {
    $("#printRoot").innerHTML = "";
  });

  /* ------------------------------------------------------------------ */
  /* Save / open                                                         */
  /* ------------------------------------------------------------------ */

  function saveProject() {
    closeEditor(false);
    saveLocal();
    const safe = (doc.name || "milenium").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    download(safe + ".milenium.json", JSON.stringify(doc, null, 2));
    toast("Project downloaded");
  }

  function openProjectFile(file) {
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const parsed = JSON.parse(String(fr.result || "{}"));
        if (!parsed.pages || !Array.isArray(parsed.pages)) throw new Error("missing pages");
        doc = normalizeDoc(parsed);
        ui.pageIndex = 0;
        ui.selection = [];
        history = [snapshot()];
        future = [];
        renderAll();
        saveLocal();
        toast("Project opened");
      } catch (err) {
        toast("That file is not a valid Milenium Rebuild project.");
      }
    };
    fr.readAsText(file, "utf-8");
  }

  /* ------------------------------------------------------------------ */
  /* Modal                                                               */
  /* ------------------------------------------------------------------ */

  function openModal(html) {
    $("#modal").classList.remove("ref");
    $("#modal").innerHTML = html;
    $("#modalBackdrop").hidden = false;
    $$("[data-close]", $("#modal")).forEach((b) => b.addEventListener("click", closeModal));
    $("#modalBackdrop").addEventListener("pointerdown", (e) => {
      if (e.target.id === "modalBackdrop") closeModal();
    }, { once: true });
  }

  function closeModal() {
    $("#modalBackdrop").hidden = true;
    $("#modal").innerHTML = "";
  }

  function helpModal() {
    openModal(`
      <h2>Milenium Rebuild</h2>
      <p>A working reconstruction of the core <strong>Milenium Designer 7</strong> pagination workflow: page geometry, column guides, linked wire stories, text and image frames, layers and PDF output.</p>

      <h3>What works</h3>
      <ul>
        <li>Page sizes, margins, columns, gutters, bleed and page templates.</li>
        <li>Drag wire stories or images onto a page; resize, move and snap with guides.</li>
        <li>Typography: typeface, size, leading, tracking, alignment, columns, colour.</li>
        <li>Bernama XML import (<code>BERNAMA_NEWS</code>) and story preview.</li>
        <li>Layers, lock/hide, z-order, duplicate, align, undo/redo and autosave.</li>
        <li>Print-ready PDF export through the browser print dialog.</li>
      </ul>

      <h3>Not included</h3>
      <ul>
        <li>The Milenium server, LSO connection, editions or user permissions.</li>
        <li>ICC colour management, plate separation, CTP and preflight.</li>
        <li>Native EPS/PSD rendering, PDF Library and CEF-based preview.</li>
      </ul>

      <h3>Keyboard</h3>
      <p style="line-height:2">
        <span class="kbd">Ctrl</span>+<span class="kbd">Z</span> undo ·
        <span class="kbd">Ctrl</span>+<span class="kbd">Y</span> redo ·
        <span class="kbd">Ctrl</span>+<span class="kbd">S</span> save ·
        <span class="kbd">Ctrl</span>+<span class="kbd">P</span> PDF ·
        <span class="kbd">Ctrl</span>+<span class="kbd">D</span> duplicate ·
        <span class="kbd">Del</span> delete ·
        <span class="kbd">Esc</span> deselect<br>
        Arrows nudge 1&nbsp;mm · <span class="kbd">Shift</span>+arrows nudge 10&nbsp;mm · double-click text to edit
      </p>

      <h3>Analysis basis</h3>
      <p>Behaviour was reconstructed from the installed <em>Milenium Designer.exe</em> (PE32+ x64, native MFC/C++), its PE imports and resources, and the local Bernama XML wire format. It is an independent reimplementation, not the original software.</p>

      <div class="modal-actions">
        <button class="tbtn" id="resetDemo">Reset demo document</button>
        <button class="tbtn primary" data-close>Start layout</button>
      </div>`);
    const reset = $("#resetDemo");
    if (reset) reset.addEventListener("click", () => {
      doc = newDocument();
      ui.pageIndex = 0; ui.selection = [];
      history = [snapshot()]; future = [];
      renderAll(); saveLocal(); closeModal();
      toast("Demo document restored");
    });
  }

  /* ------------------------------------------------------------------ */
  /* Menu bar and classic dialogs                                        */
  /* ------------------------------------------------------------------ */

  let openMenuName = null;

  function closeMenu() {
    const popup = $("#menuPopup");
    if (openSub) { openSub.remove(); openSub = null; }
    if (!popup) return;
    popup.hidden = true;
    popup.innerHTML = "";
    openMenuName = null;
    $$(".menu-btn").forEach((b) => b.classList.remove("open"));
  }

  let openSub = null;

  function closeSub() {
    if (openSub) { openSub.remove(); openSub = null; }
  }

  function openSubmenu(anchorEl, items) {
    closeSub();
    if (!items || !items.length) return;
    const pop = document.createElement("div");
    pop.className = "menu-popup menu-sub";
    pop.setAttribute("role", "menu");
    pop.innerHTML = items.map((sub) => {
      if (sub.sep) return '<div class="menu-sep"></div>';
      const checked = sub.check ? !!sub.check() : false;
      return `<div class="menu-item${sub.disabled ? " disabled" : ""}" data-cmd="${esc(sub.cmd || "")}">
        <span class="mi-check">${checked ? "&#10003;" : ""}</span>
        <span class="mi-label">${esc(sub.label)}</span>
        <span class="mi-sc">${esc(sub.sc || "")}</span>
      </div>`;
    }).join("");
    document.body.appendChild(pop);
    const r = anchorEl.getBoundingClientRect();
    const left = r.right - 3;
    pop.style.left = Math.max(2, Math.min(left, window.innerWidth - pop.offsetWidth - 6)) + "px";
    pop.style.top = Math.max(2, Math.min(r.top - 3, window.innerHeight - pop.offsetHeight - 6)) + "px";
    $$(".menu-item", pop).forEach((el) => {
      if (el.classList.contains("disabled")) return;
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const cmd = el.dataset.cmd;
        closeSub();
        closeMenu();
        runCommand(cmd);
      });
    });
    openSub = pop;
  }

  function showMenu(name, anchor) {
    const popup = $("#menuPopup");
    if (!popup || !anchor) return;
    const items = MENUS[name] || [];
    if (!items.length) return;
    closeMenu();
    openMenuName = name;
    anchor.classList.add("open");
    popup.innerHTML = items.map((item, i) => {
      if (item.sep) return '<div class="menu-sep"></div>';
      const checked = item.check ? !!item.check() : false;
      const disabled = typeof item.disabled === "function" ? item.disabled() : !!item.disabled;
      return `<div class="menu-item${disabled ? " disabled" : ""}" data-idx="${i}">
        <span class="mi-check">${checked ? "&#10003;" : ""}</span>
        <span class="mi-label">${esc(item.label)}</span>
        <span class="mi-sc">${item.sub ? "&#9656;" : esc(item.sc || "")}</span>
      </div>`;
    }).join("");
    popup.hidden = false;
    const r = anchor.getBoundingClientRect();
    const left = Math.max(2, Math.min(r.left, window.innerWidth - popup.offsetWidth - 6));
    popup.style.left = left + "px";
    popup.style.top = r.bottom + 1 + "px";
    $$(".menu-item", popup).forEach((el) => {
      if (el.classList.contains("disabled")) return;
      const item = items[+el.dataset.idx];
      if (!item) return;
      el.addEventListener("mouseenter", () => {
        if (item.sub) openSubmenu(el, item.sub);
        else closeSub();
      });
      el.addEventListener("click", () => {
        if (item.sub) { openSubmenu(el, item.sub); return; }
        const cmd = item.cmd;
        closeSub();
        closeMenu();
        runCommand(cmd);
      });
    });
  }

  function activateTab(name) {
    ui.tab = name;
    $$(".nav-view").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
    $$(".panel").forEach((p) => p.classList.toggle("active", p.id === "panel-" + name));
  }

  function runCommand(cmd) {
    if (!cmd) return;
    if (cmd.startsWith("panel:")) { activateTab(cmd.split(":")[1]); return; }
    switch (cmd) {
      case "newpage": addPage(); break;
      case "newedition": newEdition(); break;
      case "openproject": { const b = $("#openBtn"); if (b) b.click(); break; }
      case "saveproject": case "saveas": saveProject(); break;
      case "exportpdf": case "printpreview": exportPdf(); break;
      case "toolbar":
        setToolbarVisible(!ui.toolbarVisible);
        break;
      case "undo": undo(); break;
      case "redo": redo(); break;
      case "duplicate": arrange("duplicate"); break;
      case "delete": arrange("delete"); break;
      case "selectall": selectAllObjects(); break;
      case "preview": togglePreview(); break;
      case "snap": toggleSnap(); break;
      case "guides": toggleGuides(); break;
      case "zoomin": setZoom(ui.zoom + 0.1); break;
      case "zoomout": setZoom(ui.zoom - 0.1); break;
      case "zoomfit": fitPage(); break;
      case "inserttext": insertTextFrame(); break;
      case "insertimage": insertImageFrame(); break;
      case "insertshape": insertShape(); break;
      case "insertqr":
        infoDialog("QR box", "QR-code boxes exist in the original data model (QRACT, QRTXT, QRTIP, QRTAM, QRBOR, QRFOR, QRESP), but QR encoding is not implemented in this rebuild.");
        break;
      case "insertstory": activateTab("stories"); break;
      case "imagefit":
        selectedObjects().filter((o) => o.type === "image").forEach((o) => {
          o.fit = "cover"; o.zoom = 1; o.offX = 0; o.offY = 0;
          refreshObject(o);
        });
        commit("Fit image");
        break;
      case "fliph":
        selectedObjects().filter((o) => o.type === "image").forEach((o) => { o.flipH = !o.flipH; refreshObject(o); });
        commit("Flip image");
        break;
      case "flipv":
        selectedObjects().filter((o) => o.type === "image").forEach((o) => { o.flipV = !o.flipV; refreshObject(o); });
        commit("Flip image");
        break;
      case "order:front": arrange("front"); break;
      case "order:back": arrange("back"); break;
      case "pagesetup": showPageSetup(); break;
      case "textprops": showProps("text"); break;
      case "imageprops": showProps("image"); break;
      case "connect": connectDialog(); break;
      case "disconnect":
        ui.connected = false;
        if ($("#connState")) $("#connState").textContent = "Offline layout mode";
        toast("Disconnected from milenium_lso.");
        break;
      case "newview": toast("Views are docked in this rebuild; use the Window menu to switch panels."); break;
      case "closeview": closeModal(); ui.selection = []; applySelectionStyles(); renderLayers(); renderInspector(); break;
      case "filter": filterDialog(); break;
      case "refresh": renderAll(); toast("View refreshed"); break;
      case "prefs": preferencesDialog(); break;
      case "keys": helpModal(); break;
      case "newarticle": newStoryModal(); break;
      case "searcharticle": searchStoriesDialog(); break;
      case "searchcontents": searchContentsDialog(); break;
      case "server": toast("Comms, logfiles and edition services require the Milenium server."); break;
      case "dimensions": dimensionsDialog(); break;
      case "hyphenation":
        doc.hyphenation = doc.hyphenation === false;
        commit("Toggle hyphenation");
        renderStage();
        toast("Hyphenation " + (doc.hyphenation ? "on" : "off"));
        break;
      case "fonts": fontsDialog(); break;
      case "status": statusDialog(); break;
      case "color": colorDialog(); break;
      case "output": outputDialog(); break;
      case "metadata": metadataDialog(); break;
      case "tabs":
        ui.tabsVisible = !ui.tabsVisible;
        $(".nav-views").hidden = !ui.tabsVisible;
        toast("Dock view tabs " + (ui.tabsVisible ? "shown" : "hidden"));
        break;
      case "cascade": case "tileH": case "tileV":
        toast("Only one document view is open — arrange commands need two or more pages in windows.");
        break;
      case "toggleNav":
        ui.navigatorVisible = !ui.navigatorVisible;
        $("#navigator").hidden = !ui.navigatorVisible;
        toast("Navigator " + (ui.navigatorVisible ? "shown" : "hidden"));
        break;
      case "toggleDetail":
        setDetailVisible(!ui.detailVisible);
        toast("Measurements and typography " + (ui.detailVisible ? "shown" : "hidden"));
        break;
      case "toggleMessageBar":
        ui.messageBarVisible = !ui.messageBarVisible;
        $("#messageBar").hidden = !ui.messageBarVisible;
        break;
      case "searchQueries":
        searchContentsDialog();
        break;
      case "viewElements":
        infoDialog("View elements in edition", "Element lists (text styles, images, rules, advertisements) come from the Milenium server edition and are not available in offline layout mode.");
        break;
      case "systemOptions":
        infoDialog("System options", "Server-side system options are not available offline. Local options are under Preferences.");
        break;
      case "contentTypes":
        infoDialog("Content Types", "Content types are defined by the Milenium publication database. This rebuild uses the local story types: METRO, BUSINESS, SPORT, HEALTH and wire categories.");
        break;
      case "publicationTypes":
        infoDialog("Publication Types", "Publication types (daily, supplement, magazine) are stored on the Milenium server. This rebuild works on a single working issue.");
        break;
      case "dictionary":
        infoDialog("Dictionary management", "The original uses the PARTIPRO dictionary in C:\\Program Files (x86)\\Common Files\\Protec\\Dic. The rebuild relies on browser hyphenation; no dictionary files are bundled.");
        break;
      case "serverInfo":
        infoDialog("Server feature", "This command requires the Milenium server (LSO/Comms) and a publication session. It is not available in offline layout mode.");
        break;
      case "queryLog":
        infoDialog("Query logfile", "Query logging is maintained by the Milenium server. No local query log is available in this rebuild.");
        break;
      /* --- exact Designer command set ------------------------------- */
      case "pubinfo":
        infoDialog("Publication", ui.publication + "  (avinaash)\n\nWorking edition: " + doc.name + "\nPages: " + doc.pages.length + "\n\nThis is the publication node of the navigator, as shown in Milenium Designer.");
        break;
      case "elementsSystem":
        infoDialog("View elements in edition - In system", "Designs, Article components, Dummies and Dictionaries are held by the Milenium server edition. The local rebuild lists the same four element groups in the navigator tabs.");
        break;
      case "elementsOwn":
        infoDialog("View elements in edition - Own", "Own elements are the ones created in this edition: text frames, image frames, rules, QR boxes and advertisement boxes placed on the open pages.");
        break;
      case "syslog": case "mcmReports": case "arcano": case "quay":
        infoDialog(cmd === "syslog" ? "Logfile" : cmd === "mcmReports" ? "MCM Analyzer Reports" : cmd === "arcano" ? "Arcano" : "Quay",
          "This dialog is fed by the Milenium server and the publication logfile. Offline layout mode keeps no server log, so the command is catalogued but not connected.");
        break;
      case "exportEps": exportEps(); break;
      case "printerSettings": printerSettingsDialog(); break;
      case "printdoc": exportPdf(); break;

      case "cut": clipSelection(true); break;
      case "copy": clipSelection(false); break;
      case "paste": case "pasteFormat": pasteClipboard(); break;
      case "pasteText": pasteClipboard("text"); break;
      case "pasteImage": pasteClipboard("image"); break;
      case "cancelSelection": ui.selection = []; applySelectionStyles(); renderLayers(); renderInspector(); break;
      case "gettext": activateTab("stories"); toast("Pick a story and drag it onto the page to place its text."); break;
      case "getimage": activateTab("assets"); toast("Pick an image and drag it onto the page."); break;
      case "saveedition": saveProject(); break;
      case "importArticle": { const b = $("#xmlFile"); if (b) b.click(); break; }
      case "exportXml": exportArticleXml(); break;
      case "exportText": exportArticleText(); break;
      case "withdrawArticle":
        infoDialog("Withdraw article", "Withdrawing an article returns it to the editorial queue. This needs the Milenium server workflow, so it is not available offline.");
        break;

      case "imgScaleUp": case "imgScaleDown": case "imgActual": case "imgCenter":
      case "imgFitProp": case "imgFillProp": case "recoverImage":
        imageCommand(cmd);
        break;
      case "imageLayers": imageLayersDialog(); break;
      case "exportImage": exportSelectedImage(); break;

      case "character": case "paragraph": showProps("text"); break;
      case "searchreplace": searchReplaceDialog(); break;
      case "case:upper": case "case:lower": case "case:title": case "case:sentence":
        applyTextCase(cmd.split(":")[1]);
        break;
      case "size:+1": case "size:-1": case "size:+10": case "size:-10":
        changeTextSize(cmd.split(":")[1]);
        break;
      case "clean:format": case "clean:empty": case "clean:spaces":
        cleanText(cmd.split(":")[1]);
        break;
      case "spelling": infoDialog("Spelling and grammar", "The original uses the PartiPro dictionaries from Common Files\\Protec\\Dic. The rebuild has no bundled dictionary, so no spell check pass is run.");
        break;
      case "personalDict": infoDialog("Personal dictionaries", "Personal dictionaries are stored by the Milenium server per user. Not available offline.");
        break;
      case "rulesAdmin": infoDialog("Rules administrator", "Hyphenation and justification rules come from the publication settings on the server.");
        break;
      case "spellTyping": ui.spellTyping = !ui.spellTyping; toast("Check while typing " + (ui.spellTyping ? "on" : "off")); break;
      case "fillFalse": fillFalseText(); break;
      case "hyperlink:insert": insertHyperlink(); break;
      case "hyperlink:remove": mutateSelectedText((o) => { o.link = ""; }); break;
      case "note:insert": case "note:show":
        infoDialog("Notes", "Notes are attached to content in the publication database. The rebuild can hold the note text on the object but does not sync notes to the server.");
        break;
      case "macro:run": case "macro:record": case "version:new": case "version:compare":
        infoDialog("Macros and versioning", "Macros and article versions are server-side features of Milenium Editor/Designer. Not implemented in the offline rebuild.");
        break;
      case "barcode:ean": infoDialog("EAN-13 barcode", "Barcode boxes are catalogued (QRACT, QRTXT, QRBOR, QRFOR), but barcode generation needs an encoder that is not bundled.");
        break;
      case "outlines": toggleOutlines(); break;

      case "modify": showProps(selectedObjects()[0] ? selectedObjects()[0].type : "text"); break;
      case "dropshadow": toggleDropShadow(); break;
      case "mode:normal": case "mode:transparent": case "mode:multiply": case "mode:overprint":
        mutateSelected((o) => { o.mode = cmd.split(":")[1]; });
        break;
      case "content:text": case "content:image": case "content:ad": case "content:none":
        toast("Content type of the selected box: " + cmd.split(":")[1]);
        break;
      case "merge": mergeBoxes(); break;
      case "divide": divideBox(); break;
      case "editForm": activateTab("stories"); break;
      case "dupParams": duplicateWithParams(); break;
      case "sendBehind": arrange("backward"); break;
      case "bringForward": arrange("forward"); break;
      case "spacingAlign": spacingDialog(); break;
      case "group": groupSelection(); break;
      case "ungroup": groupSelection(true); break;
      case "lock": lockSelection(); break;
      case "va:top": case "va:center": case "va:bottom": case "va:justify":
        mutateSelectedText((o) => { o.valign = cmd.split(":")[1]; });
        break;
      case "visibility": visibilityDialog(); break;
      case "saveCatalog": saveToCatalog(); break;

      case "testAdjust": case "testColors":
        infoDialog(cmd === "testAdjust" ? "Test adjustment" : "Test colors",
          "The original lets you proof an image with a selected adjustment or colour profile. Profiles are catalogued from the installation (51 ICC/joboptions files), but the browser cannot apply CMYK proofing transforms.");
        break;
      case "byStatus": toggleFlag("byStatus", "Display by status"); break;
      case "byAuthor": toggleFlag("byAuthor", "Display author"); break;
      case "showRules": toggleFlag("showRules", "Show rules"); break;
      case "lockGuides": toggleFlag("lockGuides", "Guides locked"); break;
      case "baselineGrid": toggleFlag("baselineGrid", "Baseline grid"); break;
      case "smartGuides": toggleFlag("smartGuides", "Smart guides"); break;
      case "runaround": toggleFlag("runaround", "Runaround display"); break;
      case "modules": toggleFlag("modules", "Module display"); break;
      case "visualInd": toggleFlag("visualInd", "Visual indicators"); break;
      case "workspace": toggleFlag("workspace", "Workspace"); break;
      case "invisibleChars": toggleFlag("invisibleChars", "Invisible characters"); break;
      case "gexceeded": toggleFlag("gexceeded", "Gexceeded text"); break;
      case "textInternet": toggleFlag("textInternet", "Text for Internet"); break;
      case "advertising": toggleFlag("advertising", "Advertising display"); break;
      case "partialImages": toggleFlag("partialImages", "Partial image display"); break;
      case "expandAll": ui.expandedSections = new Set(doc.pages.map((p) => p.section || "News")); renderPageList(); break;
      case "collapseAll": ui.expandedSections = new Set(); renderPageList(); break;
      case "dismode:fast": case "dismode:normal": case "dismode:hq": case "dismode:text":
        ui.displayMode = cmd.split(":")[1];
        toast("Display mode: " + ui.displayMode);
        renderStage();
        break;
      case "plate:page": case "plate:plate":
        infoDialog("Page or plate information box", "Page information (number, section, edition, status) and plate information (plate code, ink set, screening) come from the publication registry. The Sun Daily registry holds plate angles and screening frequencies; the information box is not drawn on the canvas in this rebuild.");
        break;
      case "styles:paragraph": case "styles:character": case "styles:macros":
      case "styles:tabulation": case "styles:glyphs": case "styles:colors":
      case "styles:frames": case "styles:gutter": case "styles:distance":
      case "styles:descriptors": case "styles:boxes": case "styles:associated":
        stylePaletteDialog(cmd.split(":")[1]);
        break;
      case "reference": referenceDialog(); break;
      case "about": aboutDialog(); break;
      default: break;
    }
  }

  function fieldRow(label, id, value, type) {
    return `<div class="modal-field"><label for="${id}">${esc(label)}</label>
      <input id="${id}" type="${type || "text"}" value="${esc(value)}"></div>`;
  }

  /* ---- Designer command helpers ------------------------------------- */

  function toggleFlag(key, label) {
    ui[key] = !ui[key];
    renderStage();
    if (key === "byStatus" || key === "byAuthor") renderPageList();
    toast(label + " " + (ui[key] ? "on" : "off"));
  }

  function mutateSelected(fn, label) {
    const objs = selectedObjects();
    if (!objs.length) { toast("Select a box first."); return; }
    objs.forEach(fn);
    commit(label || "Change box");
    renderStage();
    renderInspector();
  }

  function mutateSelectedText(fn, label) {
    const objs = selectedObjects().filter((o) => o.type === "text");
    if (!objs.length) { toast("Select a text box first."); return; }
    objs.forEach(fn);
    commit(label || "Change text");
    renderStage();
  }

  function clipSelection(cut) {
    const objs = selectedObjects();
    if (!objs.length) { toast("Nothing selected."); return; }
    ui.clipboard = objs.map((o) => JSON.parse(JSON.stringify(o)));
    if (cut) {
      page().objects = page().objects.filter((o) => !ui.selection.includes(o.id));
      ui.selection = [];
      commit("Cut");
      renderAll();
      toast(objs.length + " box(es) cut");
    } else {
      toast(objs.length + " box(es) copied");
    }
  }

  function pasteClipboard(kind) {
    if (!ui.clipboard || !ui.clipboard.length) { toast("Clipboard is empty."); return; }
    const p = page();
    const wanted = (ui.clipboard || []).filter((o) => {
      if (!kind) return true;
      if (kind === "text") return o.type === "text";
      if (kind === "image") return o.type === "image";
      return true;
    });
    const copies = wanted.map((o) => {
      const c = JSON.parse(JSON.stringify(o));
      c.id = uid(o.type[0]);
      c.x += 6; c.y += 6;
      c.name = dedupeName(p, o.name + " copy");
      return c;
    });
    if (!copies.length) { toast("Nothing of that kind on the clipboard."); return; }
    p.objects.push(...copies);
    ui.selection = copies.map((c) => c.id);
    commit("Paste");
    renderAll();
  }

  function imageCommand(cmd) {
    const imgs = selectedObjects().filter((o) => o.type === "image");
    if (!imgs.length) { toast("Select an image box first."); return; }
    imgs.forEach((o) => {
      if (cmd === "imgScaleUp") o.zoom = clamp((o.zoom || 1) * 1.08, 0.2, 4);
      if (cmd === "imgScaleDown") o.zoom = clamp((o.zoom || 1) / 1.08, 0.2, 4);
      if (cmd === "imgActual") o.zoom = 1;
      if (cmd === "imgCenter") { o.offX = 0; o.offY = 0; }
      if (cmd === "imgFitProp") o.fit = "contain";
      if (cmd === "imgFillProp") o.fit = "cover";
      if (cmd === "recoverImage") {
        o.zoom = 1; o.offX = 0; o.offY = 0; o.flipH = false; o.flipV = false; o.fit = "cover";
      }
      refreshObject(o);
    });
    commit("Image command");
    renderInspector();
  }

  function imageLayersDialog() {
    const img = selectedObjects().find((o) => o.type === "image");
    if (!img) { toast("Select an image box first."); return; }
    openModal(`<h2>Image layers</h2>
      <p class="note">The original supports layered images. This box holds one bitmap.</p>
      <div class="layer-row" style="padding:6px"><span class="layer-type">&#128247;</span><span class="layer-name">${esc(img.name)}</span><span class="layer-meta">${esc(img.fit)} &middot; ${Math.round((img.zoom || 1) * 100)}%</span></div>
      <div class="modal-actions"><button class="tool" data-close>Close</button></div>`);
  }

  function exportSelectedImage() {
    const img = selectedObjects().find((o) => o.type === "image");
    if (!img) { toast("Select an image box first."); return; }
    if (!img.src) { toast("This image box has no bitmap."); return; }
    if (img.src.startsWith("data:")) {
      const a = document.createElement("a");
      a.href = img.src;
      a.download = (img.name || "image") + ".png";
      a.click();
      toast("Image exported");
    } else {
      toast("Image is a linked asset; it is already on disk.");
    }
  }

  function exportEps() {
    const p = page();
    const ptW = (p.width * 72) / 25.4;
    const ptH = (p.height * 72) / 25.4;
    const f = (n) => String(Math.round(n * 100) / 100);
    const out = [
      "%!PS-Adobe-3.0 EPSF-3.0",
      `%%BoundingBox: 0 0 ${f(ptW)} ${f(ptH)}`,
      "%%Creator: Milenium Rebuild (EPS export)",
      `%%Title: ${doc.name} - ${p.name}`,
      "%%EndComments",
      "%%Page: 1 1"
    ];
    p.objects.forEach((o) => {
      const x = (o.x * 72) / 25.4;
      const y = ptH - ((o.y + o.h) * 72) / 25.4;
      const w = (o.w * 72) / 25.4;
      const h = (o.h * 72) / 25.4;
      if (o.type === "image") {
        out.push("0.75 setgray", `${f(x)} ${f(y)} ${f(w)} ${f(h)} rectfill`);
      } else if (o.type === "shape") {
        out.push("0.2 setgray", `${f(x)} ${f(y)} ${f(w)} ${f(h)} rectstroke`);
      } else {
        const text = String(o.html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
        out.push("0 setgray", `/Helvetica findfont ${f(o.size * 72 / 72)} scalefont setfont`);
        out.push(`${f(x)} ${f(y + h - o.size)} moveto`, `(${text.replace(/[()\\]/g, "\\$&")}) show`);
      }
    });
    out.push("showpage", "%%EOF");
    download(`${doc.name} - ${p.name}.eps`, out.join("\n"), "application/postscript");
    toast("EPS exported (vector approximation)");
  }

  function printerSettingsDialog() {
    openModal(`<h2>Printer settings</h2>
      <div class="modal-grid">
        ${fieldRow("Printer", "prnName", (doc.print && doc.print.printer) || "Milenium PDF output")}
        ${fieldRow("Paper", "prnPaper", (doc.print && doc.print.paper) || "Tabloid 297 x 400 mm")}
        ${fieldRow("Resolution (dpi)", "prnDpi", (doc.print && doc.print.dpi) || "1200")}
        ${fieldRow("Copies", "prnCopies", (doc.print && doc.print.copies) || "1")}
      </div>
      <p class="note">The original sends plates to the CTP queue through the Adobe PDF Library. The rebuild stores these settings locally and exports PDF from the browser.</p>
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool primary" id="prnOk">OK</button>
      </div>`);
    const ok = $("#prnOk");
    if (ok) ok.addEventListener("click", () => {
      doc.print = {
        printer: $("#prnName").value,
        paper: $("#prnPaper").value,
        dpi: $("#prnDpi").value,
        copies: $("#prnCopies").value
      };
      commit("Printer settings");
      closeModal();
      toast("Printer settings saved");
    });
  }

  function exportArticleXml() {
    const p = page();
    const body = p.objects.filter((o) => o.type === "text")
      .map((o) => `  <box name="${esc(o.name)}" x="${o.x}" y="${o.y}" w="${o.w}" h="${o.h}">\n    <text><![CDATA[${String(o.html || "").replace(/<[^>]+>/g, " ")}]]></text>\n  </box>`).join("\n");
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<edition publication="${esc(ui.publication)}" issue="${esc(doc.issue)}" page="${esc(p.name)}">\n${body}\n</edition>\n`;
    download(`${doc.name} - ${p.name}.xml`, xml, "application/xml");
  }

  function exportArticleText() {
    const p = page();
    const text = p.objects.filter((o) => o.type === "text")
      .map((o) => o.name + "\n" + String(o.html || "").replace(/<\/(p|h1|h2|h3|div)>/gi, "\n").replace(/<[^>]+>/g, "").trim())
      .join("\n\n");
    download(`${doc.name} - ${p.name}.txt`, text, "text/plain");
  }

  function searchReplaceDialog() {
    openModal(`<h2>Search/Replace</h2>
      <div class="modal-grid">
        ${fieldRow("Search for", "srFind", "")}
        ${fieldRow("Replace with", "srRepl", "")}
      </div>
      <p class="note">Applies to every text box on the current page.</p>
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool primary" id="srOk">Replace all</button>
      </div>`);
    const ok = $("#srOk");
    if (ok) ok.addEventListener("click", () => {
      const find = $("#srFind").value;
      const repl = $("#srRepl").value;
      if (!find) { closeModal(); return; }
      let n = 0;
      page().objects.filter((o) => o.type === "text").forEach((o) => {
        const before = String(o.html || "");
        const after = before.split(find).join(repl);
        if (after !== before) { o.html = after; n += 1; }
      });
      commit("Search/replace");
      renderStage();
      closeModal();
      toast(n + " text box(es) changed");
    });
  }

  function transformTextNodes(html, fn) {
    const tpl = document.createElement("template");
    tpl.innerHTML = html || "";
    const walk = (node) => {
      for (const n of Array.from(node.childNodes)) {
        if (n.nodeType === 3) n.nodeValue = fn(n.nodeValue);
        else if (n.nodeType === 1) walk(n);
      }
    };
    walk(tpl.content);
    return tpl.innerHTML;
  }

  function applyTextCase(kind) {
    mutateSelectedText((o) => {
      if (kind === "upper") { o.uppercase = true; return; }
      o.uppercase = false;
      if (kind === "lower") o.html = transformTextNodes(o.html, (t) => t.toLowerCase());
      if (kind === "title") o.html = transformTextNodes(o.html, (t) => t.replace(/\w[\w'-]*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1)));
      if (kind === "sentence") o.html = transformTextNodes(o.html, (t) => t.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (m) => m.toUpperCase()));
    }, "Change case");
  }

  function changeTextSize(kind) {
    mutateSelectedText((o) => {
      if (kind === "+1") o.size = clamp(o.size + 1, 4, 200);
      if (kind === "-1") o.size = clamp(o.size - 1, 4, 200);
      if (kind === "+10") o.size = clamp(o.size * 1.1, 4, 200);
      if (kind === "-10") o.size = clamp(o.size / 1.1, 4, 200);
    }, "Change size");
  }

  function cleanText(kind) {
    mutateSelectedText((o) => {
      if (kind === "format") o.html = String(o.html || "").replace(/<[^>]+>/g, "");
      if (kind === "empty") o.html = String(o.html || "").replace(/<p>\s*<\/p>/gi, "");
      if (kind === "spaces") o.html = String(o.html || "").replace(/[ \t]{2,}/g, " ");
    }, "Clean text");
  }

  function fillFalseText() {
    const t = selectedObjects().find((o) => o.type === "text");
    if (!t) { toast("Select a text box first."); return; }
    const n = Math.max(3, Math.min(14, Math.round(t.h / 8)));
    const sentence = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";
    t.html = Array.from({ length: n }, () => `<p>${sentence}</p>`).join("");
    commit("Fill with false text");
    renderStage();
  }

  function insertHyperlink() {
    const t = selectedObjects().find((o) => o.type === "text");
    if (!t) { toast("Select a text box first."); return; }
    openModal(`<h2>Insert hyperlink</h2>
      <div class="modal-grid">${fieldRow("URL", "hlUrl", t.link || "https://")}</div>
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool primary" id="hlOk">Apply</button>
      </div>`);
    const ok = $("#hlOk");
    if (ok) ok.addEventListener("click", () => {
      t.link = $("#hlUrl").value;
      commit("Set hyperlink");
      closeModal();
    });
  }

  function toggleOutlines() {
    ui.outlines = !ui.outlines;
    document.body.classList.toggle("show-outlines", ui.outlines);
    toast("Outlines " + (ui.outlines ? "on" : "off"));
  }

  function toggleDropShadow() {
    mutateSelected((o) => { o.shadow = !o.shadow; refreshObject(o); }, "Drop shadow");
    renderStage();
  }

  function mergeBoxes() {
    const objs = selectedObjects();
    if (objs.length < 2) { toast("Select at least two boxes to merge."); return; }
    const first = objs[0];
    const minX = Math.min(...objs.map((o) => o.x));
    const minY = Math.min(...objs.map((o) => o.y));
    const maxX = Math.max(...objs.map((o) => o.x + o.w));
    const maxY = Math.max(...objs.map((o) => o.y + o.h));
    const html = objs.filter((o) => o.type === "text").map((o) => o.html).join("");
    const p = page();
    p.objects = p.objects.filter((o) => !objs.slice(1).some((x) => x.id === o.id));
    first.x = minX; first.y = minY; first.w = maxX - minX; first.h = maxY - minY;
    if (html) { first.type = "text"; first.html = html; }
    ui.selection = [first.id];
    commit("Merge boxes");
    renderAll();
  }

  function divideBox() {
    const obj = selectedObjects()[0];
    if (!obj) { toast("Select a box to divide."); return; }
    const n = Math.max(2, Math.min(6, Math.round(obj.w / 40)));
    const p = page();
    const w = obj.w / n;
    const parts = Array.from({ length: n }, (_, i) => {
      const c = JSON.parse(JSON.stringify(obj));
      c.id = uid(obj.type[0]);
      c.x = obj.x + i * w;
      c.w = w;
      c.name = dedupeName(p, obj.name + " " + (i + 1));
      return c;
    });
    p.objects = p.objects.filter((o) => o.id !== obj.id).concat(parts);
    ui.selection = parts.map((c) => c.id);
    commit("Divide box");
    renderAll();
  }

  function duplicateWithParams() {
    const obj = selectedObjects()[0];
    if (!obj) { toast("Select a box first."); return; }
    openModal(`<h2>Duplicate with parameters</h2>
      <div class="modal-grid">
        ${fieldRow("Copies", "dupN", "3", "number")}
        ${fieldRow("Horizontal offset (mm)", "dupX", "4", "number")}
        ${fieldRow("Vertical offset (mm)", "dupY", "0", "number")}
      </div>
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool primary" id="dupOk">Duplicate</button>
      </div>`);
    const ok = $("#dupOk");
    if (ok) ok.addEventListener("click", () => {
      const n = clamp(Math.round(num($("#dupN").value, 3)), 1, 40);
      const dx = num($("#dupX").value, 4);
      const dy = num($("#dupY").value, 0);
      const p = page();
      const copies = Array.from({ length: n }, (_, i) => {
        const c = JSON.parse(JSON.stringify(obj));
        c.id = uid(obj.type[0]);
        c.x = obj.x + dx * (i + 1);
        c.y = obj.y + dy * (i + 1);
        c.name = dedupeName(p, obj.name + " " + (i + 1));
        return c;
      });
      p.objects.push(...copies);
      ui.selection = copies.map((c) => c.id);
      commit("Duplicate with parameters");
      renderAll();
      closeModal();
    });
  }

  function spacingDialog() {
    const objs = selectedObjects();
    if (!objs.length) { toast("Select boxes first."); return; }
    openModal(`<h2>Spacing and alignment</h2>
      <p class="note">Aligns the selected boxes to the page text area, as the Designer does.</p>
      <div class="btn-grid">
        <button class="tool" data-cmd="align:left">Align left</button>
        <button class="tool" data-cmd="align:hcenter">Centre</button>
        <button class="tool" data-cmd="align:right">Align right</button>
        <button class="tool" data-cmd="align:top">Align top</button>
        <button class="tool" data-cmd="align:vcenter">Middle</button>
        <button class="tool" data-cmd="align:bottom">Align bottom</button>
      </div>
      <div class="modal-actions"><button class="tool" data-close>Close</button></div>`);
    $$("#modal [data-cmd]").forEach((b) => b.addEventListener("click", () => {
      arrange(b.dataset.cmd);
      closeModal();
    }));
  }

  function groupSelection(ungroup) {
    const objs = selectedObjects();
    if (objs.length < 2 && !ungroup) { toast("Select two or more boxes to group."); return; }
    if (ungroup) {
      page().objects.forEach((o) => { delete o.group; });
      commit("Ungroup");
      toast("Groups removed");
      renderStage();
      return;
    }
    const gid = uid("g");
    objs.forEach((o) => { o.group = gid; });
    commit("Group");
    toast(objs.length + " boxes grouped");
  }

  function lockSelection() {
    const objs = selectedObjects();
    if (!objs.length) { toast("Select a box first."); return; }
    const lock = !objs.every((o) => o.locked);
    objs.forEach((o) => { o.locked = lock; });
    commit("Lock");
    renderStage();
    renderLayers();
  }

  function visibilityDialog() {
    const obj = selectedObjects()[0];
    if (!obj) { toast("Select a box first."); return; }
    openModal(`<h2>Visibility conditions</h2>
      <p class="note">In Milenium, visibility can depend on edition, status and author. The rebuild stores one visible flag per box.</p>
      <label class="modal-check"><input type="checkbox" id="visOk"${obj.visible ? " checked" : ""}> Visible in this edition</label>
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool primary" id="visApply">Apply</button>
      </div>`);
    const apply = $("#visApply");
    if (apply) apply.addEventListener("click", () => {
      obj.visible = $("#visOk").checked;
      commit("Visibility");
      renderAll();
      closeModal();
    });
  }

  function saveToCatalog() {
    const obj = selectedObjects()[0];
    if (!obj) { toast("Select a box first."); return; }
    doc.catalog = doc.catalog || [];
    const copy = JSON.parse(JSON.stringify(obj));
    copy.id = uid("c");
    copy.name = obj.name + " (catalog)";
    doc.catalog.push(copy);
    commit("Save in catalog");
    toast("Saved to catalog: " + copy.name);
  }

  function stylePaletteDialog(kind) {
    const titles = {
      paragraph: "Paragraph styles", character: "Character styles", macros: "Macros",
      tabulation: "Tabulation", glyphs: "Glyphs", colors: "Colors", frames: "Frames",
      gutter: "Gutter styles", distance: "Distance models between boxes", descriptors: "Descriptors",
      boxes: "Boxes adjusted to typography", associated: "Associated Collection"
    };
    const src = window.MILENIUM_REF || {};
    let rows = "";
    if (kind === "glyphs") {
      rows = "À Á Â Ã Ä Å Æ Ç È É Ê Ë Ì Í Î Ï Ñ Ò Ó Ô Õ Ö Ø Ù Ú Û Ü Ý ß à á â ã ä å æ ç è é ê ë ì í î ï ñ ò ó ô õ ö ø ù ú û ü ý ÿ Œ œ Š š Ž ž € £ ¥ ¢ © ® ™ § ¶ † ‡ • … – — “ ” ‘ ’ « »"
        .split(" ").map((c) => `<span class="glyph">${esc(c)}</span>`).join("");
    } else if (kind === "colors") {
      const colors = ["Black", "Registration", "Cyan", "Magenta", "Yellow", "Red", "Green", "Blue", "Warm grey", "Cool grey"];
      rows = colors.map((c) => `<div class="layer-row" style="padding:5px"><span class="layer-type">&#9632;</span><span class="layer-name">${esc(c)}</span><span class="layer-meta">CMYK</span></div>`).join("");
    } else if (kind === "distance") {
      rows = ["0 mm", "1 mm", "2 mm", "3 mm", "4 mm", "5 mm", "6 mm", "8 mm", "10 mm"].map((d) => `<div class="layer-row" style="padding:5px"><span class="layer-type">&#8596;</span><span class="layer-name">${esc(d)}</span></div>`).join("");
    } else {
      const styles = (src.allPairs || []).filter((p) => /estilo|style|plantilla|template/i.test(p[1] || "")).slice(0, 25);
      rows = styles.length
        ? styles.map((p) => `<div class="layer-row" style="padding:5px"><span class="layer-type">&#9633;</span><span class="layer-name">${esc(p[2] || p[1])}</span><span class="layer-meta">${esc(p[1])}</span></div>`).join("")
        : `<p class="note">No ${esc(kind)} entries could be read from the installation.</p>`;
    }
    openModal(`<h2>${esc(titles[kind] || kind)}</h2>${rows}
      <div class="modal-actions"><button class="tool" data-close>Close</button></div>`);
  }

  function infoDialog(title, text) {
    openModal(`<h2>${esc(title)}</h2>
      <p>${esc(text)}</p>
      <div class="modal-actions"><button class="tool primary" data-close>OK</button></div>`);
  }

  function publicationDialog() {
    openModal(`<h2>Publications</h2>
      <p>Publication selection comes from the Milenium server. In offline layout mode the working publication is fixed.</p>
      <div class="layer-row" style="padding:6px"><span class="layer-type">&#128196;</span><span class="layer-name">${esc(ui.publication)} &mdash; current</span></div>
      <div class="modal-actions">
        <button class="tool" data-close>Close</button>
        <button class="tool primary" id="pubOk">Use local edition</button>
      </div>`);
    const ok = $("#pubOk");
    if (ok) ok.addEventListener("click", () => {
      ui.publication = doc.name;
      $("#navTitle").textContent = doc.name;
      closeModal();
      toast("Working publication: " + doc.name);
    });
  }

  function connectDialog() {
    openModal(`<h2>Connect to Database</h2>
      <p>Protec Milenium connection. This rebuild runs in offline layout mode and does not implement the LSO protocol.</p>
      <div class="modal-field"><label>Connection name:</label>
        <select id="cxnName"><option>milenium_lso</option><option>local_layout</option></select></div>
      <div class="modal-field"><label>Username:</label><input id="cxnUser" value="editor"></div>
      <div class="modal-field"><label>Password:</label><input id="cxnPass" type="password" value=""></div>
      <label class="inline-check" style="display:flex;margin:6px 0"><input type="checkbox" id="cxnDefault"> Default connection</label>
      <label class="inline-check" style="display:flex;margin:6px 0"><input type="checkbox"> Validation through Active Directory</label>
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool primary" id="cxnOk">OK</button>
      </div>`);
    $("#cxnOk").addEventListener("click", () => {
      ui.connected = true;
      const state = $("#connState");
      if (state) state.textContent = $("#cxnName").value + " (offline)";
      closeModal();
      toast("Connected in offline layout mode.");
    });
  }

  function preferencesDialog() {
    openModal(`<h2>Preferences</h2>
      <h3>Workspace</h3>
      <label class="inline-check" style="display:flex;margin:5px 0"><input type="checkbox" id="prefGuides" ${ui.showGuides ? "checked" : ""}> Show margins, columns and bleed guides</label>
      <label class="inline-check" style="display:flex;margin:5px 0"><input type="checkbox" id="prefSnap" ${ui.snap ? "checked" : ""}> Snap objects to guides and page geometry</label>
      <label class="inline-check" style="display:flex;margin:5px 0"><input type="checkbox" id="prefHyphen" ${doc.hyphenation !== false ? "checked" : ""}> Automatic hyphenation in text frames</label>
      <h3>Units and storage</h3>
      <p>Layout units: millimetres. Projects autosave to this browser; use the <b>Save</b> command (Ctrl+S) to download a project file.</p>
      <h3>Text engine</h3>
      <p>Typefaces are the system fonts installed on this computer. The Milenium PARTIPRO dictionary is not bundled.</p>
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool primary" id="prefOk">OK</button>
      </div>`);
    $("#prefOk").addEventListener("click", () => {
      ui.showGuides = $("#prefGuides").checked;
      ui.snap = $("#prefSnap").checked;
      doc.hyphenation = $("#prefHyphen").checked;
      commit("Preferences");
      closeModal();
      renderStage(); renderStatus();
    });
  }

  function dimensionsDialog() {
    const p = page();
    openModal(`<h2>Dimensions</h2>
      <p>Page geometry for <b>${esc(p.name)}</b>.</p>
      <div class="dlg-grid">
        <label>Width (mm)</label><input class="inp" id="dimW" type="number" step="0.5" value="${fmt(p.width)}">
        <label>Height (mm)</label><input class="inp" id="dimH" type="number" step="0.5" value="${fmt(p.height)}">
        <label>Top margin</label><input class="inp" id="dimT" type="number" step="0.5" value="${fmt(p.margin.t)}">
        <label>Bottom margin</label><input class="inp" id="dimB" type="number" step="0.5" value="${fmt(p.margin.b)}">
        <label>Left margin</label><input class="inp" id="dimL" type="number" step="0.5" value="${fmt(p.margin.l)}">
        <label>Right margin</label><input class="inp" id="dimR" type="number" step="0.5" value="${fmt(p.margin.r)}">
        <label>Columns</label><input class="inp" id="dimCols" type="number" min="1" max="12" value="${p.columns}">
        <label>Gutter (mm)</label><input class="inp" id="dimGut" type="number" step="0.5" value="${fmt(p.gutter)}">
        <label>Bleed (mm)</label><input class="inp" id="dimBleed" type="number" step="0.5" value="${fmt(p.bleed)}">
        <label>Background</label><input class="inp" id="dimBg" type="color" value="${p.background}">
      </div>
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool primary" id="dimOk">Apply</button>
      </div>`);
    $("#dimOk").addEventListener("click", () => {
      p.width = clamp(num($("#dimW").value, p.width), 20, 2000);
      p.height = clamp(num($("#dimH").value, p.height), 20, 2000);
      p.margin.t = clamp(num($("#dimT").value, p.margin.t), 0, 200);
      p.margin.b = clamp(num($("#dimB").value, p.margin.b), 0, 200);
      p.margin.l = clamp(num($("#dimL").value, p.margin.l), 0, 200);
      p.margin.r = clamp(num($("#dimR").value, p.margin.r), 0, 200);
      p.columns = clamp(Math.round(num($("#dimCols").value, p.columns)), 1, 12);
      p.gutter = clamp(num($("#dimGut").value, p.gutter), 0, 100);
      p.bleed = clamp(num($("#dimBleed").value, p.bleed), 0, 50);
      p.background = $("#dimBg").value;
      commit("Page dimensions");
      closeModal();
      renderAll();
      toast("Page dimensions updated");
    });
  }

  function fontsDialog() {
    const canApply = selectedObjects().some((o) => o.type === "text");
    openModal(`<h2>System Fonts</h2>
      <p>Typefaces available to text frames on this computer.</p>
      <div style="max-height:44vh;overflow:auto;border:1px solid #a0a0a0;background:#fff">
        ${FONTS.map((f, i) => `<div style="display:flex;align-items:center;gap:10px;padding:6px 8px;border-bottom:1px solid #e0ddd6">
          <span style="flex:1;font-family:${f.css};font-size:16px">${esc(f.label)}</span>
          <button class="mini-btn" data-font="${f.id}" ${canApply ? "" : "disabled"}>Apply</button>
        </div>`).join("")}
      </div>
      <p class="note">${canApply ? "Apply sets the typeface on the selected text frame(s)." : "Select a text frame to apply a typeface."}</p>
      <div class="modal-actions"><button class="tool primary" data-close>Close</button></div>`);
    $$("#modal [data-font]").forEach((b) => b.addEventListener("click", () => {
      const font = b.dataset.font;
      selectedObjects().forEach((o) => { if (o.type === "text") o.font = font; });
      commit("Change typeface");
      renderStage(); renderInspector();
      toast("Typeface applied");
    }));
  }

  function statusDialog() {
    const objects = doc.pages.reduce((n, p) => n + p.objects.length, 0);
    const wordsCount = doc.stories.reduce((n, s) => n + (s.words || 0), 0);
    let bytes = 0;
    try { bytes = (localStorage.getItem(LS_KEY) || "").length; } catch (e) { bytes = 0; }
    openModal(`<h2>System Status</h2>
      <div class="kv"><span>Application</span><b>Milenium Rebuild 0.3 (classic shell)</b></div>
      <div class="kv"><span>Connection</span><b>${ui.connected ? esc($("#connState") ? $("#connState").textContent : "Connected") : "Offline layout mode"}</b></div>
      <div class="kv"><span>Document</span><b>${esc(doc.name)}</b></div>
      <div class="kv"><span>Pages / objects</span><b>${doc.pages.length} / ${objects}</b></div>
      <div class="kv"><span>Stories</span><b>${doc.stories.length} (${wordsCount} words)</b></div>
      <div class="kv"><span>Autosave size</span><b>${Math.round(bytes / 1024)} KB</b></div>
      <div class="kv"><span>Last saved</span><b>${lastSaved ? lastSaved.toLocaleTimeString() : "not yet"}</b></div>
      <h3>Analysis engines</h3>
      <p class="note">No Ghidra, IDA or Kuna provider is configured on this machine. Native decompilation was not part of this reconstruction.</p>
      <div class="modal-actions"><button class="tool primary" data-close>OK</button></div>`);
  }

  function colorDialog() {
    const inks = [
      ["Cyan of process color", 105, 8], ["Magenta of process color", 75, 2],
      ["Yellow of process color", 90, 4], ["Black of process colors", 45, 1]
    ];
    openModal(`<h2>Color Management</h2>
      <p>Process inks and screening recorded for <b>The Sun Daily</b> in the local Milenium settings.</p>
      <table style="width:100%;border-collapse:collapse;font-size:11px">
        <thead><tr style="background:#e4e2dd;text-align:left"><th style="padding:4px;border:1px solid #b8b4ac">Plate</th><th style="border:1px solid #b8b4ac">Angle</th><th style="border:1px solid #b8b4ac">ID</th><th style="border:1px solid #b8b4ac">Screen</th></tr></thead>
        <tbody>${inks.map(([n, a, id]) => `<tr><td style="padding:4px;border:1px solid #d0ccc4">${n}</td><td style="border:1px solid #d0ccc4">${a}&deg;</td><td style="border:1px solid #d0ccc4">${id}</td><td style="border:1px solid #d0ccc4">60 lpi</td></tr>`).join("")}</tbody>
      </table>
      <p class="note">The rebuild previews process colours only. ICC profiles and real plate separations from the original PDF engine are not reproduced.</p>
      <div class="modal-actions"><button class="tool primary" data-close>OK</button></div>`);
  }

  function outputDialog() {
    const out = doc.output;
    openModal(`<h2>Default Output</h2>
      <div class="dlg-grid">
        <label>Preset</label><select class="sel" id="outPreset">
          <option ${out.preset === "PDF" ? "selected" : ""}>PDF</option>
          <option ${out.preset === "Print" ? "selected" : ""}>Print</option>
        </select>
        <label>Resolution</label><input class="inp" id="outRes" type="number" value="${out.resolution}">
        <label>Bleed (mm)</label><input class="inp" id="outBleed" type="number" step="0.5" value="${fmt(out.bleed)}">
        <label>Crop marks</label><label class="inline-check"><input type="checkbox" id="outCrop" ${out.cropMarks ? "checked" : ""}> Include</label>
        <label>Separations</label><label class="inline-check"><input type="checkbox" id="outSep" ${out.separations ? "checked" : ""}> Simulate</label>
      </div>
      <p class="note">Crop marks are drawn inside the trim on exported pages. Bleed and separations are stored as job settings; true separated output requires the original PDF library.</p>
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool primary" id="outOk">Save</button>
      </div>`);
    $("#outOk").addEventListener("click", () => {
      doc.output.preset = $("#outPreset").value;
      doc.output.resolution = clamp(num($("#outRes").value, 300), 72, 1200);
      doc.output.bleed = clamp(num($("#outBleed").value, 3), 0, 20);
      doc.output.cropMarks = $("#outCrop").checked;
      doc.output.separations = $("#outSep").checked;
      commit("Output settings");
      closeModal();
      toast("Default output updated");
    });
  }

  function metadataDialog() {
    openModal(`<h2>Metadata</h2>
      ${fieldRow("Issue name", "metaName", doc.name)}
      ${fieldRow("Issue detail", "metaIssue", doc.issue)}
      ${fieldRow("Author", "metaAuthor", doc.meta.author || "")}
      ${fieldRow("Keywords", "metaKeywords", doc.meta.keywords || "")}
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool primary" id="metaOk">Apply</button>
      </div>`);
    $("#metaOk").addEventListener("click", () => {
      doc.name = $("#metaName").value.trim() || "Untitled";
      doc.issue = $("#metaIssue").value.trim() || "Working issue";
      doc.meta.author = $("#metaAuthor").value.trim();
      doc.meta.keywords = $("#metaKeywords").value.trim();
      commit("Document metadata");
      closeModal();
      renderAll();
      $("#docTitle").value = doc.name;
      updateStatus();
    });
  }

  function filterDialog() {
    openModal(`<h2>Filter View</h2>
      <p>Control which object types and guides are visible on the page.</p>
      <label class="inline-check" style="display:flex;margin:5px 0"><input type="checkbox" id="fltText" ${ui.filter.text ? "checked" : ""}> Text frames</label>
      <label class="inline-check" style="display:flex;margin:5px 0"><input type="checkbox" id="fltImage" ${ui.filter.image ? "checked" : ""}> Image frames</label>
      <label class="inline-check" style="display:flex;margin:5px 0"><input type="checkbox" id="fltShape" ${ui.filter.shape ? "checked" : ""}> Rules and shapes</label>
      <label class="inline-check" style="display:flex;margin:5px 0"><input type="checkbox" id="fltGuides" ${ui.showGuides ? "checked" : ""}> Page guides</label>
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool primary" id="fltOk">Apply</button>
      </div>`);
    $("#fltOk").addEventListener("click", () => {
      ui.filter.text = $("#fltText").checked;
      ui.filter.image = $("#fltImage").checked;
      ui.filter.shape = $("#fltShape").checked;
      ui.showGuides = $("#fltGuides").checked;
      ui.selection = [];
      renderStage();
      renderInspector();
      closeModal();
    });
  }

  function searchStoriesDialog() {
    openModal(`<h2>Search for Advance Article</h2>
      <div class="modal-field"><label>Headline, author or category</label>
        <input id="storyQuery" value="${esc(ui.storyQuery)}" placeholder="Type to filter the wire list"></div>
      <p class="note">The Stories panel shows matching articles. Drag a result onto a page.</p>
      <div class="modal-actions">
        <button class="tool" data-close>Cancel</button>
        <button class="tool" id="storyClear">Clear filter</button>
        <button class="tool primary" id="storyApply">Apply</button>
      </div>`);
    $("#storyApply").addEventListener("click", () => {
      ui.storyQuery = $("#storyQuery").value.trim();
      activateTab("stories");
      renderStories();
      closeModal();
      const n = doc.stories.filter((s) => matchesStory(s, ui.storyQuery)).length;
      toast(`${n} matching article${n === 1 ? "" : "s"}`);
    });
    $("#storyClear").addEventListener("click", () => {
      ui.storyQuery = "";
      activateTab("stories");
      renderStories();
      closeModal();
    });
  }

  function matchesStory(s, q) {
    if (!q) return true;
    return (s.headline + " " + s.author + " " + s.category + " " + s.slug).toLowerCase().includes(q.toLowerCase());
  }

  function searchContentsDialog() {
    openModal(`<h2>Search for Contents</h2>
      <div class="modal-field"><label>Object name or type</label><input id="contentQuery" placeholder="e.g. headline, photo, rule"></div>
      <div id="contentResults" style="max-height:40vh;overflow:auto;border:1px solid #a0a0a0;background:#fff"></div>
      <div class="modal-actions"><button class="tool" data-close>Close</button></div>`);
    const draw = () => {
      const q = $("#contentQuery").value.trim().toLowerCase();
      const results = page().objects.filter((o) => !q || (o.name + " " + o.type).toLowerCase().includes(q));
      $("#contentResults").innerHTML = results.length
        ? results.map((o) => `<div class="layer-row" data-obj="${o.id}" style="cursor:pointer"><span class="layer-type">${o.type === "text" ? "T" : o.type === "image" ? "▣" : "▬"}</span><span class="layer-name">${esc(o.name)}</span></div>`).join("")
        : '<div class="note" style="padding:8px">No matching objects on this page.</div>';
      $$("#contentResults [data-obj]").forEach((row) => row.addEventListener("click", () => {
        select([row.dataset.obj]);
        closeModal();
      }));
    };
    $("#contentQuery").addEventListener("input", draw);
    draw();
  }

  function referenceDialog() {
    const data = window.MILENIUM_REF;
    if (!data) { toast("Reference data is missing (data/reference-data.js)."); return; }
    const tabs = [
      ["ui", "Designer labels", data.uiPairs.length],
      ["allui", "All catalogs", data.allPairs ? data.allPairs.length : 0],
      ["menus", "Menus", data.menuPairs.length],
      ["livemenus", "Live menus", data.designerMenus ? data.designerMenus.menus.length : 0],
      ["dialogs", "Dialogs", data.dialogs.length],
      ["schema", "Data model", data.schema ? Object.keys(data.schema).length : data.tables.length],
      ["classes", "Classes", data.classes.length],
      ["sql", "SQL", data.sql.length],
      ["prefs", "Preferences", data.spref ? data.spref.length : 0],
      ["output", "Output", data.assets ? data.assets.length : 0],
      ["ghidra", "Ghidra", data.ghidra ? data.ghidra.length : 0],
      ["features", "Features", null],
      ["mensa", "MensaDll", null]
    ];
    openModal(`<h2>Milenium Reference Library</h2>
      <p class="ref-intro">Read-only extract from Milenium Designer 7.0.0.16: ${data.uiPairs.length.toLocaleString()} UI labels, ${data.classes.length.toLocaleString()} classes, ${data.sql.length} SQL statements and ${data.tables.length} tables. This is reference data, not linked to the open document.</p>
      <div class="ref-toolbar">
        <input id="refQuery" class="inp" placeholder="Search labels, tables, classes, SQL..." autocomplete="off">
        <span class="ref-count" id="refCount"></span>
      </div>
      <div class="ref-tabs" id="refTabs">
        ${tabs.map(([id, label, count], i) => `<button class="ref-tab${i === 0 ? " active" : ""}" data-ref="${id}">${label}${count != null ? ` <b>${count.toLocaleString()}</b>` : ""}</button>`).join("")}
      </div>
      <div class="ref-body" id="refBody"></div>
      <div class="modal-actions"><button class="tool primary" data-close>Close</button></div>`);
    $("#modal").classList.add("ref");

    let tab = "ui";
    let query = "";
    const body = $("#refBody");
    const countEl = $("#refCount");
    const row = (a, b) => `<div class="ref-row"><span class="ref-es">${esc(a)}</span><span class="ref-en">${esc(b)}</span></div>`;

    const render = () => {
      const q = query.trim().toLowerCase();
      let list = [];
      let html = "";
      if (tab === "ui" || tab === "menus") {
        const src = tab === "ui" ? data.uiPairs : data.menuPairs;
        list = src.filter(([a, b]) => !q || a.toLowerCase().includes(q) || b.toLowerCase().includes(q));
        html = list.slice(0, 300).map(([a, b]) => row(a, b)).join("");
      } else if (tab === "allui") {
        list = (data.allPairs || []).filter(([src, a, b]) => !q || src.toLowerCase().includes(q) || a.toLowerCase().includes(q) || b.toLowerCase().includes(q));
        html = list.slice(0, 300).map(([src, a, b]) => `<div class="ref-row"><span class="ref-src">${esc(src)}</span><span class="ref-es">${esc(a)}</span><span class="ref-en">${esc(b)}</span></div>`).join("");
      } else if (tab === "livemenus") {
        const m = data.designerMenus;
        if (!m) {
          html = '<p class="note">No live menu capture available.</p>';
        } else {
          const menus = m.menus.filter((menu) => !q || JSON.stringify(menu).toLowerCase().includes(q));
          list = menus;
          const renderMenu = (menu) => {
            const rows = menu.items.map((item) => {
              if (item.sep) return '<div class="ref-menusep"></div>';
              const sub = item.sub ? item.sub.map((s) => `<div class="ref-menusub">&#9656; ${esc(typeof s === "string" ? s : s.label)}</div>`).join("") : "";
              return `<div class="ref-menuitem"><span class="ref-menucheck">${item.checked ? "&#10003;" : ""}</span><span class="ref-menulabel">${esc(item.label || item)}</span><span class="ref-menusc">${esc(item.sc || "")}</span></div>${sub}`;
            }).join("");
            return `<div class="ref-menu"><div class="ref-menuhead">${esc(menu.name)}</div>${rows}</div>`;
          };
          const panels = (m.panels || []).map((p) => `<div class="ref-row"><span class="ref-src">${esc(p.type)}</span><span class="ref-en">${esc(p.name)}</span><span class="ref-menusc">${esc(p.size || "")}${p.hidden ? " (hidden)" : ""}</span></div>`).join("");
          const bars = (m.toolbars || []).map((t) => `<span class="ref-pill">${esc(t)}</span>`).join("");
          html = menus.map(renderMenu).join("") +
            `<div class="ref-menu"><div class="ref-menuhead">Docked panels (live window tree)</div>${panels}</div>` +
            `<div class="ref-menu"><div class="ref-menuhead">Toolbars</div><div class="ref-pills">${bars}</div></div>`;
        }
      } else if (tab === "dialogs") {
        list = data.dialogs.filter((s) => !q || s.toLowerCase().includes(q));
        html = list.slice(0, 300).map((s) => `<div class="ref-row"><span class="ref-en">${esc(s)}</span></div>`).join("");
      } else if (tab === "schema") {
        if (data.schema) {
          const entries = Object.entries(data.schema).filter(([t, cols]) => !q || t.toLowerCase().includes(q) || cols.some((c) => c.toLowerCase().includes(q)));
          list = entries;
          html = entries.slice(0, 120).map(([t, cols]) => `<div class="ref-schema-row"><b>${esc(t)}</b><span>${cols.map(esc).join(", ")}</span></div>`).join("");
        } else {
          const t = data.tables.filter((s) => !q || s.toLowerCase().includes(q));
          const c = data.columns.filter((s) => !q || s.toLowerCase().includes(q));
          list = t.concat(c);
          html = `<div class="ref-schema"><div><h4>Tables (${t.length})</h4>${t.slice(0, 250).map((s) => `<div class="ref-row">${esc(s)}</div>`).join("")}</div><div><h4>Columns / IDs (${c.length})</h4>${c.slice(0, 250).map((s) => `<div class="ref-row">${esc(s)}</div>`).join("")}</div></div>`;
        }
      } else if (tab === "classes") {
        list = data.classes.filter((s) => !q || s.toLowerCase().includes(q));
        html = list.slice(0, 400).map((s) => `<div class="ref-row">${esc(s)}</div>`).join("");
      } else if (tab === "sql") {
        list = data.sql.filter((s) => !q || s.toLowerCase().includes(q));
        html = `<pre class="ref-sql">${esc(list.slice(0, 120).join("\n"))}</pre>`;
      } else if (tab === "prefs") {
        list = (data.spref || []).filter(([g, k]) => !q || g.toLowerCase().includes(q) || k.toLowerCase().includes(q));
        html = list.slice(0, 300).map(([g, k]) => `<div class="ref-row"><span class="ref-src">${esc(g)}</span><span class="ref-en">${esc(k)}</span></div>`).join("");
      } else if (tab === "output") {
        list = (data.assets || []).filter((a) => !q || a.name.toLowerCase().includes(q));
        const reg = data.registry ? `Registry: ${data.registry.keys} keys / ${data.registry.values} values · ${data.registry.publications.join(", ")}` : "";
        html = `<div class="note" style="padding:4px 6px">${esc(reg)}</div>` + list.slice(0, 120).map((a) => `<div class="ref-row"><span class="ref-en">${esc(a.name)}</span><span class="ref-src">${esc(a.kb)} KB</span></div>`).join("");
      } else if (tab === "ghidra") {
        list = (data.ghidra || []).filter((f) => !q || [f.name, f.address, ...(f.keys || []), ...(f.strings || [])].join(" ").toLowerCase().includes(q));
        html = list.slice(0, 120).map((f) => `<div class="ref-fn"><div><b>${esc(f.name || f.address)}</b> <span class="ref-src">${esc(f.address)} · ${f.length} bytes · ${f.keys.length} keys</span></div><pre>${esc(f.snippet)}</pre></div>`).join("");
      } else if (tab === "features") {
        html = `<pre class="ref-text">${esc(data.features || "")}</pre>`;
      } else {
        html = `<pre class="ref-text">${esc(data.mensa || "")}</pre>`;
      }
      body.innerHTML = html || '<div class="note" style="padding:10px">No matches.</div>';
      if (tab === "features" || tab === "mensa") {
        countEl.textContent = tab === "features" ? "feature inventory" : "MensaDll extract";
      } else {
        const limit = tab === "classes" ? 400 : (tab === "sql" || tab === "schema" || tab === "output" || tab === "ghidra") ? 120 : 300;
        countEl.textContent = `${list.length.toLocaleString()} match${list.length === 1 ? "" : "es"} · showing ${Math.min(list.length, limit).toLocaleString()}`;
      }
    };

    $("#refQuery").addEventListener("input", (e) => { query = e.target.value; render(); });
    $$("#refTabs [data-ref]").forEach((b) => b.addEventListener("click", () => {
      $$("#refTabs [data-ref]").forEach((x) => x.classList.toggle("active", x === b));
      tab = b.dataset.ref;
      render();
    }));
    render();
    setTimeout(() => $("#refQuery").focus(), 20);
  }

  function aboutDialog() {
    openModal(`<h2>About Milenium Rebuild</h2>
      <div class="dlg-banner" style="margin:0 0 12px">
        <div class="logo">milenium <span>rebuild</span></div>
        <div class="sub">7.0 shell study</div>
      </div>
      <p><b>Milenium Rebuild 0.3</b> — an independent, clean-room reconstruction of the core Milenium Designer 7 pagination workflow.</p>
      <p>Shell layout, menu structure and status bar follow the installed <i>Milenium Designer 7.0.0.16</i> application observed on this computer. Layout, stories, images and output are reimplemented from scratch.</p>
      <h3>Not included</h3>
      <ul>
        <li>Milenium server, LSO/Comms, users and editions</li>
        <li>Adobe PDF Library, ICC profiles and plate separations</li>
        <li>Native PSD/EPS rendering and the CEF browser preview</li>
      </ul>
      <p class="note">Demo articles and photos are fictional. No original code, fonts or assets are copied.</p>
      <div class="modal-actions"><button class="tool primary" data-close>OK</button></div>`);
  }

  /* ------------------------------------------------------------------ */
  /* Wiring                                                              */
  /* ------------------------------------------------------------------ */

  function wireUi() {
    $("#undoBtn").addEventListener("click", undo);
    $("#redoBtn").addEventListener("click", redo);
    $("#zoomInBtn").addEventListener("click", () => setZoom(ui.zoom + 0.1));
    $("#zoomOutBtn").addEventListener("click", () => setZoom(ui.zoom - 0.1));
    $("#zoomLabel").addEventListener("click", () => setZoom(0.42));
    $("#zoomFitBtn").addEventListener("click", fitPage);
    $("#previewBtn").addEventListener("click", () => {
      ui.preview = !ui.preview;
      ui.selection = [];
      renderStage(); renderInspector(); renderStatus();
    });
    $("#snapBtn").addEventListener("click", () => { ui.snap = !ui.snap; renderStatus(); });
    const pbZoom = $("#pbZoom");
    if (pbZoom) pbZoom.addEventListener("input", () => setZoom(+pbZoom.value / 100));
    const pbIn = $("#pbZoomIn");
    if (pbIn) pbIn.addEventListener("click", () => setZoom(ui.zoom + 0.05));
    const pbOut = $("#pbZoomOut");
    if (pbOut) pbOut.addEventListener("click", () => setZoom(ui.zoom - 0.05));
    const pbPrev = $("#pbPrev");
    if (pbPrev) pbPrev.addEventListener("click", () => switchPage(ui.pageIndex - 1));
    const pbNext = $("#pbNext");
    if (pbNext) pbNext.addEventListener("click", () => switchPage(ui.pageIndex + 1));
    const pbEdition = $("#pbEdition");
    if (pbEdition) pbEdition.addEventListener("change", () => switchPage(+pbEdition.value));
    $$(".page-bar .pb-icon[data-view]").forEach((b) => b.addEventListener("click", () => {
      toast(b.dataset.view === "plates" ? "Plate view is not part of the offline rebuild." : "Page view active.");
    }));
    $("#saveBtn").addEventListener("click", saveProject);
    $("#pdfBtn").addEventListener("click", exportPdf);
    $("#helpBtn").addEventListener("click", helpModal);
    const refBtn = $("#refBtn");
    if (refBtn) refBtn.addEventListener("click", referenceDialog);
    const propsBtn = $("#propsBtn");
    if (propsBtn) propsBtn.addEventListener("click", () => runCommand("toggleDetail"));

    $("#addPageBtn").addEventListener("click", addPage);
    const newEdBtn = $("#newEditionBtn");
    if (newEdBtn) newEdBtn.addEventListener("click", newEdition);
    $("#newStoryBtn").addEventListener("click", newStoryModal);
    $("#importXmlBtn").addEventListener("click", () => $("#xmlFile").click());
    $("#xmlFile").addEventListener("change", (e) => {
      if (e.target.files && e.target.files.length) importXmlFiles(e.target.files);
      e.target.value = "";
    });
    $("#uploadBtn").addEventListener("click", () => $("#imageFile").click());
    $("#imageFile").addEventListener("change", (e) => {
      if (e.target.files && e.target.files.length) uploadImages(e.target.files);
      e.target.value = "";
    });

    $("#raiseBtn").addEventListener("click", () => arrange("front"));
    $("#lowerBtn").addEventListener("click", () => arrange("back"));

    $("#openBtn").addEventListener("click", () => {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.accept = ".json,application/json";
      inp.addEventListener("change", () => { if (inp.files[0]) openProjectFile(inp.files[0]); });
      inp.click();
    });

    $("#docTitle").addEventListener("change", (e) => {
      doc.name = e.target.value.trim() || "Untitled";
      commit("Rename document");
      renderStories();
      renderStage();
      updateStatus();
    });

    $$(".nav-view").forEach((tab) => {
      tab.addEventListener("click", () => activateTab(tab.dataset.tab));
    });

    const navPin = $("#navPin");
    if (navPin) navPin.addEventListener("click", () => {
      $("#navigator").classList.toggle("pinned");
      toast("Navigator " + ($("#navigator").classList.contains("pinned") ? "pinned" : "auto-hide enabled"));
    });
    const navClose = $("#navClose");
    if (navClose) navClose.addEventListener("click", () => runCommand("toggleNav"));
    const navCaret = $("#navCaret");
    if (navCaret) navCaret.addEventListener("click", publicationDialog);
    const navPrint = $("#navPrint");
    if (navPrint) navPrint.addEventListener("click", exportPdf);
    const navRefresh = $("#navRefresh");
    if (navRefresh) navRefresh.addEventListener("click", () => { renderAll(); toast("Navigator refreshed"); });
    const navExpand = $("#navExpand");
    if (navExpand) navExpand.addEventListener("click", () => { $("#pageList").classList.remove("compact-tree"); toast("Tree expanded"); });
    const navCollapse = $("#navCollapse");
    if (navCollapse) navCollapse.addEventListener("click", () => { $("#pageList").classList.add("compact-tree"); toast("Tree collapsed"); });
    const navFilter = $("#navFilter");
    if (navFilter) navFilter.addEventListener("click", filterDialog);
    const saveTpl = $("#saveTemplateBtn");
    if (saveTpl) saveTpl.addEventListener("click", savePageAsTemplate);

    const statusMessages = $("#statusMessages");
    if (statusMessages) statusMessages.addEventListener("click", () => toast("No new messages."));
    const statusHelp = $("#statusHelpIcon");
    if (statusHelp) statusHelp.addEventListener("click", helpModal);

    $$(".menu-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const name = btn.dataset.menu;
        if (openMenuName === name) closeMenu();
        else showMenu(name, btn);
      });
      btn.addEventListener("mouseenter", () => {
        if (openMenuName && openMenuName !== btn.dataset.menu) showMenu(btn.dataset.menu, btn);
      });
    });
    document.addEventListener("pointerdown", (e) => {
      if (!e.target.closest("#menuPopup") && !e.target.closest(".menu-btn")) closeMenu();
    });
    window.addEventListener("resize", closeMenu);
    const hint = $("#statusHint");
    if (hint) hint.addEventListener("click", helpModal);

    const pageEl = $("#page");
    pageEl.addEventListener("pointerdown", (e) => {
      if (e.target === pageEl || e.target.classList.contains("guide")) clearSelection();
    });
    pageEl.addEventListener("dragover", (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; });
    pageEl.addEventListener("drop", onPageDrop);

    $("#inspectorBody").addEventListener("input", (e) => {
      if (!e.target.matches("[data-prop],[data-page],[data-doc]")) return;
      applyInspector(e.target);
      renderStatus();
    });
    $("#inspectorBody").addEventListener("change", (e) => {
      if (!e.target.matches("[data-prop],[data-page],[data-doc]")) return;
      commit("Edit property");
      renderPageList();
    });
    $("#inspectorBody").addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      const act = b.dataset.act;
      if (act.startsWith("template:")) applyTemplateAction(act.split(":")[1]);
      else if (act === "edit-text") { const o = selectedObjects()[0]; if (o) openEditor(o); }
      else if (act === "fit-text") { const o = selectedObjects()[0]; if (o) { fitText(o); commit("Fit text"); } }
      else if (act === "unlink-story") { selectedObjects().forEach((o) => { o.storyId = null; }); commit("Unlink story"); renderInspector(); renderStories(); }
      else if (act === "replace-image") {
        const o = selectedObjects()[0];
        if (!o) return;
        const inp = document.createElement("input");
        inp.type = "file"; inp.accept = "image/*";
        inp.addEventListener("change", () => {
          if (!inp.files[0]) return;
          const fr = new FileReader();
          fr.onload = () => {
            const asset = { id: uid("a"), name: inp.files[0].name, src: String(fr.result) };
            doc.assets.push(asset);
            o.src = asset.src; o.assetId = asset.id;
            commit("Replace image");
            renderAssets(); renderStage(); renderInspector();
          };
          fr.readAsDataURL(inp.files[0]);
        });
        inp.click();
      }
      else if (act.startsWith("align:")) arrange(act);
      else if (act.startsWith("order:")) arrange(act.split(":")[1]);
      else if (act === "duplicate") arrange("duplicate");
      else if (act === "delete") arrange("delete");
    });

    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("beforeunload", () => { if (history.length > 1) saveLocal(); });
    window.addEventListener("resize", () => updateRulers());
  }

  function onKeyDown(e) {
    if (ui.editorOpen) return;
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
    const mod = e.ctrlKey || e.metaKey;

    if (e.key === "F1") { e.preventDefault(); helpModal(); return; }
    if (e.key === "F5") { e.preventDefault(); renderAll(); toast("View refreshed"); return; }
    if (e.altKey && e.key === "Enter") { e.preventDefault(); runCommand("toggleNav"); return; }
    if (mod && e.shiftKey && e.key.toLowerCase() === "q") { e.preventDefault(); runCommand("toggleDetail"); return; }
    if (mod && e.key === "F9") { e.preventDefault(); runCommand("searchQueries"); return; }

    if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); undo(); return; }
    if ((mod && e.key.toLowerCase() === "y") || (mod && e.shiftKey && e.key.toLowerCase() === "z")) { e.preventDefault(); redo(); return; }
    if (mod && e.key.toLowerCase() === "s") { e.preventDefault(); saveProject(); return; }
    if (mod && e.key.toLowerCase() === "p") { e.preventDefault(); exportPdf(); return; }
    if (mod && e.key.toLowerCase() === "d") {
      e.preventDefault();
      if (ui.selection.length) arrange("duplicate");
      return;
    }
    if (mod && (e.key === "=" || e.key === "+")) { e.preventDefault(); setZoom(ui.zoom + 0.1); return; }
    if (mod && e.key === "-") { e.preventDefault(); setZoom(ui.zoom - 0.1); return; }
    if (mod && e.key === "0") { e.preventDefault(); fitPage(); return; }

    if (e.key === "Escape") { clearSelection(); closeModal(); return; }
    if ((e.key === "Delete" || e.key === "Backspace") && ui.selection.length) {
      e.preventDefault();
      arrange("delete");
      return;
    }
    if (e.key.startsWith("Arrow") && ui.selection.length) {
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      selectedObjects().forEach((o) => { o.x += dx; o.y += dy; refreshObject(o); });
      updateInspectorGeometry(selectedObjects()[0]);
      commit("Nudge object");
      renderPageList();
    }
    if (e.key === "Enter" && ui.selection.length === 1) {
      const o = selectedObjects()[0];
      if (o && o.type === "text") { e.preventDefault(); openEditor(o); }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Init                                                                */
  /* ------------------------------------------------------------------ */

  function init() {
    doc = loadLocal() || newDocument();
    doc = normalizeDoc(doc);

    // Every session works on today's edition, the way Designer opens the edition of the day.
    const todayName = editionNameFor(new Date());
    if (/^TSD_\d{8} MasterCopy$/.test(doc.name) && doc.name !== todayName) {
      doc.editions = doc.editions || [];
      doc.editions.unshift({ name: doc.name, pages: doc.pages.length, date: doc.editionDate || "" });
      doc.name = todayName;
      doc.editionDate = isoDate();
      doc.issue = "Working issue \u2013 " + today();
    } else if (doc.name === todayName) {
      doc.editionDate = isoDate();
    }

    // Reshape the edition to the section plan read from Designer (today's edition).
    if (!doc.planVersion || doc.planVersion < 4) {
      applyEditionPlan();
      doc.sectionsSynced = true;
    }

    history = [snapshot()];
    future = [];
    wireUi();
    renderAll();
    setDetailVisible(false);
    setToolbarVisible(false);
    updateHistoryButtons();
    $("#docTitle").value = doc.name;
    const initSub = $("#docSub");
    if (initSub) initSub.textContent = doc.issue + " · " + doc.pages.length + " pages";
    const navTitle = $("#navTitle");
    if (navTitle) navTitle.textContent = ui.publication;
    setZoom(0.42);
    setTimeout(() => {
      if (!localStorage.getItem(LS_KEY + ".seen")) {
        localStorage.setItem(LS_KEY + ".seen", "1");
        if ($("#modalBackdrop").hidden) connectDialog();
      }
    }, 400);
    void editingStoryId;
  }

  // Debug/testing handle
  window.MR = {
    get doc() { return doc; },
    get state() { return ui; },
    setDoc(d) { doc = normalizeDoc(d); history = [snapshot()]; future = []; renderAll(); },
    render: renderAll,
    addPage, newEdition, fitPage, exportPdf, applyTemplate, select, buildPrint: buildPrintDocument
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
