#!/usr/bin/env node
// Generates design-system/components/<Comp>/preview.html for TimeGrid.
//
//   npm ci && node design-system/scripts/gen-previews.mjs [components-dir] [lucide-icons-dir]
//
// Icons: exact Lucide geometry read from the installed lucide-react package (regex, no eval).
// Times: computed with Intl for the scenario instant 2026-10-23T08:00:00Z (2:00 PM in Dhaka,
// two days before the UK clock change), so the DST warning and overlap are real, not typed in.
// Previews contain markup only: the design-system page supplies tokens.css and bundle.css.
import { mkdirSync,readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] ?? join(here, "..", "components");
const LUCIDE = process.argv[3] ?? join(here, "..", "..", "node_modules", "lucide-react", "dist", "esm", "icons");

const ICON_FILES = {
  clock: "clock", pin: "map-pin", house: "house", x: "x", grip: "grip-vertical", plus: "plus",
  share: "share-2", search: "search", calendar: "calendar", chevron: "chevron-down", user: "user",
  userCheck: "user-check", cloud: "cloud", globe: "globe", menu: "menu", check: "check",
  briefcase: "briefcase", users: "users", heart: "heart", alert: "triangle-alert", settings: "settings",
  palette: "palette", download: "download", help: "circle-help", plane: "plane", logout: "log-out",
  copy: "copy", wifiOff: "wifi-off", coffee: "coffee", trash: "trash-2", laptop: "laptop", star: "star", zap: "zap",
};
const icons = {};
for (const [key, file] of Object.entries(ICON_FILES)) {
  const src = readFileSync(join(LUCIDE, `${file}.js`), "utf8");
  const nodes = [...src.matchAll(/\[\s*"(\w+)",\s*\{([^}]*)\}\s*\]/g)].map(([, tag, attrs]) => {
    const a = [...attrs.matchAll(/(\w+):\s*"([^"]*)"/g)].filter(([, k]) => k !== "key").map(([, k, v]) => `${k}="${v}"`);
    return `<${tag} ${a.join(" ")}/>`;
  });
  if (!nodes.length) throw new Error(`no geometry for ${file}`);
  icons[key] = nodes.join("");
}
const I = (name, cls = "tg-icon") =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;

// ---- Scenario times (Intl) -------------------------------------------------
const AT = new Date("2026-10-23T08:00:00Z");
const fmt = (tz, o) => new Intl.DateTimeFormat("en-US", { timeZone: tz, ...o }).format(AT);
const time = (tz) => fmt(tz, { hour: "numeric", minute: "2-digit" });
const ordinal = (n) => n + (["th", "st", "nd", "rd"][((n % 100) - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
const dateLabel = (tz) => `${ordinal(Number(fmt(tz, { day: "numeric" })))} ${fmt(tz, { month: "long" })}`;
const weekday = (tz) => fmt(tz, { weekday: "long" });
const offsetMin = (tz) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(AT).map((x) => [x.type, x.value]));
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - AT.getTime()) / 60000;
};
const REF = "Asia/Dhaka";
const diff = (tz) => {
  const h = (offsetMin(tz) - offsetMin(REF)) / 60;
  return `${h >= 0 ? "+" : "−"}${Math.abs(h)}h`;
};

// ---- Document wrapper -------------------------------------------------------
const doc = (title, marker, body, extraStyle = "") => `${marker}
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title} · preview</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@100;300;400;500;700&display=swap">
<style>html, body { margin: 0; min-height: 100%; } body { background: var(--bg-deep); }${extraStyle}</style>
</head>
<body>
${body}
</body>
</html>
`;
const write = (comp, html) => {
  mkdirSync(join(OUT, comp), { recursive: true });
  writeFileSync(join(OUT, comp, "preview.html"), html);
};
const label = (t) => `<div class="caption" style="color:var(--text-muted);margin:0 0 var(--space-2)">${t}</div>`;

// ---- GlassSurface -----------------------------------------------------------
write("GlassSurface", doc("Glass surfaces", `<!-- @dsCard group="Foundations" height=220 subtitle="Five glass levels" -->`, `<div class="tg-stage">
  <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:var(--space-4)">
    <div class="tg-glass-card" style="padding:var(--space-4);height:120px"><div class="label">Card</div><div class="caption" style="color:var(--text-muted)">surface-card · border-card · blur-card</div></div>
    <div class="tg-glass-raised" style="padding:var(--space-4);height:120px"><div class="label">Raised</div><div class="caption" style="color:var(--text-muted)">surface-raised · rows, tiles</div></div>
    <div class="tg-glass-control" style="padding:var(--space-4);height:120px"><div class="label">Control</div><div class="caption" style="color:var(--text-muted)">surface-control · buttons</div></div>
    <div class="tg-glass-overlay" style="padding:var(--space-4);height:120px"><div class="label">Overlay</div><div class="caption" style="color:var(--text-muted)">surface-overlay · menus, dialogs</div></div>
    <div style="padding:var(--space-4);height:120px;display:flex;flex-direction:column;gap:var(--space-2);align-items:flex-start"><span class="tg-pill">Chip</span><div class="caption" style="color:var(--text-muted)">surface-chip · meta pills</div></div>
  </div>
</div>`));

// ---- Button -----------------------------------------------------------------
write("Button", doc("Button", `<!-- @dsCard group="Actions" height=200 subtitle="CTA, glass, tinted, ghost" -->`, `<div class="tg-stage tg-stack">
  <div class="tg-row">
    <button class="tg-btn tg-btn--cta">${I("plus")}Add Timezone</button>
    <button class="tg-btn tg-btn--glass">Cancel</button>
    <button class="tg-btn tg-btn--glass" data-tone="accent">Reset to Current Time</button>
    <button class="tg-btn tg-btn--ghost">Not Now</button>
  </div>
  <div class="tg-row">
    <button class="tg-btn tg-btn--tinted" data-tone="accent">${I("cloud")}Save to Cloud</button>
    <button class="tg-btn tg-btn--tinted" data-tone="success">${I("plus")}Create Workspace</button>
    <button class="tg-btn tg-btn--tinted" data-tone="danger">Remove</button>
    <button class="tg-btn tg-btn--glass" disabled>Disabled</button>
  </div>
  <div class="tg-row">
    <button class="tg-btn tg-btn--glass tg-btn--sm">${I("calendar")}Small</button>
    <button class="tg-btn tg-btn--glass">Medium</button>
    <button class="tg-btn tg-btn--glass tg-btn--lg">Large</button>
  </div>
</div>`));

// ---- IconButton ---------------------------------------------------------------
write("IconButton", doc("Icon button", `<!-- @dsCard group="Actions" height=120 subtitle="Square glass buttons; always labelled" -->`, `<div class="tg-stage tg-row">
  <button class="tg-icon-btn tg-icon-btn--sm" data-grab aria-label="Drag to reorder New York">${I("grip")}</button>
  <button class="tg-icon-btn tg-icon-btn--sm" data-tone="accent" aria-label="Make New York the reference">${I("house")}</button>
  <button class="tg-icon-btn tg-icon-btn--sm" data-tone="danger" aria-label="Remove New York">${I("x")}</button>
  <span style="width:var(--space-6)"></span>
  <button class="tg-icon-btn" aria-label="Settings">${I("settings")}</button>
  <button class="tg-icon-btn tg-icon-btn--lg" data-tone="danger" aria-label="Sign out">${I("logout")}</button>
</div>`));

// ---- Fab ----------------------------------------------------------------------
write("Fab", doc("Floating action button", `<!-- @dsCard group="Actions" height=252 subtitle="Menu, share, add" -->`, `<div class="tg-stage" style="display:flex;justify-content:flex-end">
  <div class="tg-fab-cluster">
    <button class="tg-fab tg-fab--menu" aria-label="More actions" aria-expanded="false">${I("menu")}</button>
    <button class="tg-fab tg-fab--share" aria-label="Copy share link">${I("share")}</button>
    <button class="tg-fab tg-fab--cta" aria-label="Add timezone">${I("plus")}</button>
  </div>
</div>`));

// ---- SpeedDial ----------------------------------------------------------------
const dial = [["share", "Share View", "color:var(--success-text)"], ["settings", "Settings", ""], ["palette", "Theme", ""], ["download", "Export", ""], ["help", "Help", ""]];
write("SpeedDial", doc("Speed dial", `<!-- @dsCard group="Actions" height=420 subtitle="Secondary actions behind the menu FAB" -->`, `<div class="tg-stage" style="display:flex;justify-content:flex-end">
  <div class="tg-speed-dial" role="menu" aria-label="More actions">
${dial.map(([i, l, st]) => `    <div class="tg-speed-dial__item"><span class="tg-speed-dial__label">${l}</span><button class="tg-fab tg-fab--mini" role="menuitem" style="${st}">${I(i)}</button></div>`).join("\n")}
    <button class="tg-fab tg-fab--menu" aria-label="Close actions" aria-expanded="true">${I("x")}</button>
  </div>
</div>`));

// ---- Pill ---------------------------------------------------------------------
write("Pill", doc("Pill", `<!-- @dsCard group="Data display" height=140 subtitle="Meta, offset, status" -->`, `<div class="tg-stage tg-stack">
  <div class="tg-row" style="gap:var(--space-1-5)">
    <span class="tg-pill">Bangladesh</span><span class="tg-pill tg-pill--mono">GMT+6</span><span class="tg-pill">${dateLabel(REF)}</span><span class="tg-pill">${weekday(REF)}</span>
  </div>
  <div class="tg-row" style="gap:var(--space-1-5)">
    <span class="tg-pill tg-tabular" data-tone="accent">${diff("America/New_York")}</span>
    <span class="tg-pill" data-tone="accent">Tomorrow</span>
    <span class="tg-pill" data-tone="warning">${I("alert")}Clocks go back Sun</span>
    <span class="tg-pill tg-pill--sm" data-tone="abbr">TZ</span>
    <span class="tg-pill" data-tone="success">${I("check")}Synced</span>
    <span class="tg-pill" data-tone="danger">${I("alert")}Sync failed</span>
    <span class="tg-pill tg-pill--micro">v0.1.0</span>
  </div>
</div>`));

// ---- IconTile -----------------------------------------------------------------
const tiles = [["blue", "user"], ["green", "briefcase"], ["purple", "heart"], ["orange", "plane"], ["pink", "users"], ["cyan", "globe"], ["yellow", "coffee"], ["red", "zap"]];
write("IconTile", doc("Icon tile", `<!-- @dsCard group="Data display" height=196 subtitle="Workspace hues (data-accent) and meaning (data-tone)" -->`, `<div class="tg-stage tg-stack" style="gap:var(--space-4)">
  <div>${label("Workspace hues: the user's choice")}<div class="tg-row" style="gap:var(--space-3)">
${tiles.map(([a, i]) => `    <span class="tg-icon-tile" data-accent="${a}" title="${a}">${I(i)}</span>`).join("\n")}
    <span class="tg-icon-tile">${I("settings")}</span>
  </div></div>
  <div>${label("Tones: meaning")}<div class="tg-row" style="gap:var(--space-3)">
    <span class="tg-icon-tile" data-tone="accent" title="accent">${I("user")}</span>
    <span class="tg-icon-tile" data-tone="success" title="success">${I("check")}</span>
    <span class="tg-icon-tile" data-tone="warning" title="warning">${I("wifiOff")}</span>
    <span class="tg-icon-tile" data-tone="danger" title="danger">${I("logout")}</span>
    <span class="tg-icon-tile" data-tone="abbr" title="abbr">${I("clock")}</span>
    <span class="tg-icon-tile tg-icon-tile--lg" data-tone="accent">${I("clock", "tg-icon tg-icon--lg")}</span>
  </div></div>
</div>`));

// ---- SearchField --------------------------------------------------------------
write("SearchField", doc("Search field", `<!-- @dsCard group="Inputs" height=110 -->`, `<div class="tg-stage">
  <label class="tg-sr-only" for="q">Search places</label>
  <div class="tg-search">
    <span class="tg-search__icon">${I("search")}</span>
    <input id="q" class="tg-search__input" type="search" placeholder="Search a city, country, zone or abbreviation" autocomplete="off">
  </div>
</div>`));

// ---- Tabs ---------------------------------------------------------------------
write("Tabs", doc("Tabs", `<!-- @dsCard group="Inputs" height=200 subtitle="Tabs and segmented controls" -->`, `<div class="tg-stage tg-stack" style="--stage-max:480px">
  <div class="tg-tabs" role="tablist" aria-label="Search by">
    <button class="tg-tab" role="tab" aria-selected="true">${I("pin")}Cities</button>
    <button class="tg-tab" role="tab" aria-selected="false" data-tone="abbr">${I("clock")}Abbreviations</button>
  </div>
  <div class="tg-tabs" role="tablist" aria-label="Search by">
    <button class="tg-tab" role="tab" aria-selected="false">${I("pin")}Cities</button>
    <button class="tg-tab" role="tab" aria-selected="true" data-tone="abbr">${I("clock")}Abbreviations</button>
  </div>
  <div class="tg-tabs" role="radiogroup" aria-label="Clock format" style="max-width:200px">
    <button class="tg-tab" role="radio" aria-checked="true">12h</button>
    <button class="tg-tab" role="radio" aria-checked="false">24h</button>
  </div>
</div>`));

// ---- TimeScrubber -------------------------------------------------------------
const scrubber = `<div class="tg-scrubber">
    <div class="tg-scrubber__head">
      <span class="tg-scrubber__title">${I("clock")}Set Time</span>
      <button class="tg-btn tg-btn--tinted tg-btn--sm" data-tone="accent">${I("calendar")}${dateLabel(REF)}${I("chevron")}</button>
    </div>
    <div class="tg-scrubber__track" aria-hidden="true">
      <span class="tg-scrubber__band" style="left:37.5%;width:33.33%"></span>
      <span class="tg-scrubber__range" style="width:58.33%"></span>
      <span class="tg-scrubber__now" style="left:58.33%"></span>
      <span class="tg-scrubber__thumb tg-scrubber__thumb--placed" role="slider" tabindex="0" aria-label="Time in Dhaka" aria-valuemin="0" aria-valuemax="1439" aria-valuenow="840" aria-valuetext="${time(REF)}" style="left:58.33%"></span>
    </div>
    <div class="tg-scrubber__ticks"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11:59 PM</span></div>
  </div>`;
write("TimeScrubber", doc("Time scrubber", `<!-- @dsCard group="Inputs" height=170 subtitle="Scrub the reference day in 15-minute steps" -->`, `<div class="tg-stage">
  ${scrubber}
</div>`));

// ---- TimezoneCard -------------------------------------------------------------
const actions = (city) => `<div class="tg-tz-card__actions">
          <button class="tg-icon-btn tg-icon-btn--sm" data-grab aria-label="Drag to reorder ${city}">${I("grip")}</button>
          <button class="tg-icon-btn tg-icon-btn--sm" data-tone="accent" aria-label="Make ${city} the reference">${I("house")}</button>
          <button class="tg-icon-btn tg-icon-btn--sm" data-tone="danger" aria-label="Remove ${city}">${I("x")}</button>
        </div>`;
const card = ({ city, country, tz, abbr, extra = "", isAbbr = false }) => `<article class="tg-glass-card tg-tz-card${isAbbr ? " tg-tz-card--abbr" : ""}" aria-label="${city}">
      <div class="tg-tz-card__head">
        <div class="tg-tz-card__place">${I(isAbbr ? "clock" : "pin")}<span class="tg-tz-card__name">${city}</span>${isAbbr ? `<span class="tg-pill tg-pill--sm" data-tone="abbr">TZ</span>` : ""}</div>
        ${actions(city)}
      </div>
      <div class="tg-tz-card__time">${time(tz)}</div>
      <div class="tg-tz-card__meta">
        <span class="tg-pill tg-tabular" data-tone="accent">${diff(tz)}</span><span class="tg-pill">${country}</span><span class="tg-pill tg-pill--mono">${abbr}</span><span class="tg-pill">${weekday(tz)}</span>${extra}
      </div>
    </article>`;
write("TimezoneCard", doc("Timezone card", `<!-- @dsCard group="Timezone" height=560 subtitle="Reference card, secondary cards, abbreviation entry" -->`, `<div class="tg-stage tg-stack" style="gap:var(--space-6)">
  <article class="tg-glass-card tg-tz-card tg-tz-card--reference" aria-label="Dhaka, reference">
    <div class="tg-tz-card__head">
      <div class="tg-stack" style="gap:var(--space-2)">
        <div class="tg-tz-card__place">${I("pin")}<span class="tg-tz-card__name">Dhaka</span></div>
        <div class="tg-tz-card__meta"><span class="tg-pill">Bangladesh</span><span class="tg-pill tg-pill--mono">GMT+6</span><span class="tg-pill">${dateLabel(REF)}</span><span class="tg-pill">${weekday(REF)}</span></div>
      </div>
      <span class="tg-icon-tile tg-icon-tile--round" data-tone="accent" title="Reference timezone">${I("house")}</span>
    </div>
    <div class="tg-tz-card__time">${time(REF)}</div>
    ${scrubber}
  </article>
  <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--space-6)">
    ${card({ city: "London", country: "United Kingdom", tz: "Europe/London", abbr: "BST", extra: `<span class="tg-pill" data-tone="warning">${I("alert")}Clocks go back Sun</span>` })}
    ${card({ city: "New York", country: "United States", tz: "America/New_York", abbr: "EDT" })}
    ${card({ city: "JST", country: "Japan", tz: "Asia/Tokyo", abbr: "UTC+9", isAbbr: true })}
  </div>
</div>`));

// ---- TimeRangePicker -------------------------------------------------------------
const people = [["Dhaka", "", "Asia/Dhaka"], ["Mike", "Lisbon", "Europe/Lisbon"], ["Gedas", "Berlin", "Europe/Berlin"], ["Ahmed", "Istanbul", "Europe/Istanbul"]];
const refOff = offsetMin(REF) / 60;
const kind = (local) => (local >= 9 && local < 17 ? "work" : local >= 22 || local < 7 ? "night" : "shoulder");
const rows = people.map(([name, city, tz]) => {
  const d = offsetMin(tz) / 60 - refOff;
  const cells = Array.from({ length: 24 }, (_, h) => {
    const local = (((h + d) % 24) + 24) % 24;
    return { local, k: kind(local), newday: local === 0 && h > 0 };
  });
  return { name, city, tz, d, cells };
});
const overlapHours = [...Array(24).keys()].filter((h) => rows.every((r) => r.cells[h].k === "work"));
const oFrom = overlapHours[0], oTo = overlapHours[overlapHours.length - 1];
const selFrom = 15, selTo = 16;
const ap = (h) => (h % 12 || 12) + (h < 12 ? "a" : "p");
const ticks = [...Array(24).keys()].map((h) => `<span class="tg-range__tick">${h % 3 === 0 ? ap(h) : ""}</span>`).join("");
const local = (r, h) => { const l = (((h + r.d) % 24) + 24) % 24; return `${l % 12 || 12}:00 ${l < 12 ? "AM" : "PM"}`; };
const n = rows.length;
write("TimeRangePicker", doc("Time range picker", `<!-- @dsCard group="Timezone" height=430 subtitle="NEW · drag across the hours to choose a meeting time" -->`, `<div class="tg-stage tg-stack" style="gap:var(--space-4)">
  <div class="tg-range__legend">
    <span><i class="tg-range__swatch tg-range__swatch--work"></i>Working</span>
    <span><i class="tg-range__swatch tg-range__swatch--shoulder"></i>Awake</span>
    <span><i class="tg-range__swatch tg-range__swatch--off"></i>Day off</span>
    <span><i class="tg-range__swatch tg-range__swatch--night"></i>Night</span>
    <span><i class="tg-range__swatch tg-range__swatch--overlap"></i>Everyone working</span>
    <span><i class="tg-range__swatch tg-range__swatch--change"></i>Clocks change</span>
  </div>
  <div class="tg-range">
    <div class="tg-range__names">
      <span class="tg-range__corner">Dhaka time</span>
${rows.map((r, i) => `      <div class="tg-range__who">
        <div><div class="tg-range__name">${i === 0 ? I("house") : ""}<span class="tg-range__person">${r.name}</span>${i ? `<span class="tg-range__diff">${r.d > 0 ? "+" : "−"}${Math.abs(r.d)}h</span>` : ""}</div><div class="tg-range__sub">${r.city || "Bangladesh"} · 9a–5p Mon–Fri</div></div>
        <div class="tg-range__local"><span class="tg-range__time">${local(r, selFrom)} – ${local(r, selTo)}</span><span><span class="tg-pill tg-pill--sm" data-tone="success">Working</span> <span class="tg-range__date">Mon 7 Dec</span></span></div>
      </div>`).join("\n")}
    </div>
    <div class="tg-range__hours tg-scroll">
     <div class="tg-range__board" style="width:calc(var(--range-cell) * 24 + 8px)">
      <div class="tg-range__ruler">${ticks}</div>
${rows.map((r) => `      <div class="tg-range__row"><div class="tg-range__track">${r.cells.map((c) => c.newday ? `<span class="tg-range__cell tg-range__cell--newday"><b>MON</b>7 Dec</span>` : `<span class="tg-range__cell tg-range__cell--${c.k}"><b>${c.local % 12 || 12}</b>${c.local < 12 ? "am" : "pm"}</span>`).join("")}</div></div>`).join("\n")}
      <span class="tg-range__overlap" style="left:calc(var(--range-cell) * ${oFrom} - 2px);width:calc(var(--range-cell) * ${oTo - oFrom + 1});top:var(--range-ruler);height:calc((var(--range-row) + 1px) * ${n})" aria-hidden="true"></span>
      <span class="tg-range__now" style="left:calc(var(--range-cell) * 14.4);top:var(--range-ruler);height:calc((var(--range-row) + 1px) * ${n})" aria-hidden="true"></span>
      <div class="tg-range__band" tabindex="0" role="group" aria-roledescription="time range" aria-label="Chosen time: 3:00 – 4:00 PM Dhaka time" style="left:calc(var(--range-cell) * ${selFrom});width:calc(var(--range-cell) * ${selTo - selFrom});top:var(--range-ruler);height:calc((var(--range-row) + 1px) * ${n})">
      <span class="tg-range__label">3:00 – 4:00 PM · 1 h</span>
      <button class="tg-range__handle tg-range__handle--start" aria-label="Start, 3:00 PM"></button>
      <button class="tg-range__handle tg-range__handle--end" aria-label="End, 4:00 PM"></button>
      </div>
     </div>
    </div>
  </div>
</div>`));

// ---- TextField --------------------------------------------------------------
write("TextField", doc("Text field", `<!-- @dsCard group="Inputs" height=300 subtitle="Label, input, hint, error; textarea" -->`, `<div class="tg-stage tg-stack" style="--stage-max:420px;gap:var(--space-4)">
  <div class="tg-field">
    <label class="tg-field__label" for="ws-name">Workspace Name</label>
    <input class="tg-input" id="ws-name" value="Product team">
    <p class="tg-field__hint">Shown in the workspace switcher.</p>
  </div>
  <div class="tg-field">
    <label class="tg-field__label" for="ws-bad">Workspace Name</label>
    <input class="tg-input" id="ws-bad" value="" aria-invalid="true" aria-describedby="ws-err" placeholder="e.g. Travel, Family">
    <p class="tg-field__error" id="ws-err">Name required</p>
  </div>
</div>`));

// ---- ResultRow ------------------------------------------------------------------
write("ResultRow", doc("Result row", `<!-- @dsCard group="Timezone" height=320 subtitle="Search results: place, already added, abbreviation" -->`, `<div class="tg-stage tg-stack" style="--stage-max:520px">
  <button class="tg-row-item"><span class="tg-stack" style="gap:2px"><span class="tg-row-item__title">Berlin</span><span class="tg-row-item__sub">Germany · Europe/Berlin</span></span><span class="tg-pill tg-pill--mono">GMT+2</span></button>
  <div class="tg-row-item" aria-disabled="true"><span class="tg-stack" style="gap:2px"><span class="tg-row-item__title">London</span><span class="tg-row-item__sub">United Kingdom · Europe/London</span></span><span class="tg-pill" data-tone="success">${I("check")}Added</span></div>
  <button class="tg-row-item"><span class="tg-stack" style="gap:2px"><span class="tg-row"><span class="tg-row-item__code">JST</span><span class="tg-row-item__sub">Japan Standard Time</span></span><span class="tg-row-item__sub">Japan · Asia/Tokyo</span></span><span class="tg-pill tg-pill--mono">UTC+9</span></button>
</div>`));

// ---- WorkspaceSwitcher ------------------------------------------------------------
write("WorkspaceSwitcher", doc("Workspace switcher", `<!-- @dsCard group="Navigation" height=472 subtitle="Trigger and open menu" -->`, `<div class="tg-stage tg-stack" style="align-items:flex-start">
  <button class="tg-glass-control tg-trigger" aria-haspopup="menu" aria-expanded="true">
    <span class="tg-icon-tile" data-accent="green">${I("briefcase")}</span>
    <span class="tg-trigger__text"><span class="tg-trigger__title">Product team</span><span class="tg-trigger__sub">4 timezones</span></span>
    ${I("chevron")}
  </button>
  <div class="tg-glass-overlay tg-menu" role="menu">
    <div class="tg-menu__label">Workspaces</div>
    <div class="tg-menu__sep"></div>
    <button class="tg-menu__item" role="menuitemradio" aria-checked="false"><span class="tg-icon-tile" data-accent="blue">${I("user")}</span><span class="tg-trigger__text"><span class="tg-trigger__title">Personal</span><span class="tg-trigger__sub">2 timezones</span></span></button>
    <button class="tg-menu__item" role="menuitemradio" aria-checked="true" aria-current="true"><span class="tg-icon-tile" data-accent="green">${I("briefcase")}</span><span class="tg-trigger__text"><span class="tg-trigger__title">Product team</span><span class="tg-trigger__sub">4 timezones</span></span><span class="tg-pill" data-tone="accent">Active</span></button>
    <button class="tg-menu__item" role="menuitemradio" aria-checked="false"><span class="tg-icon-tile" data-accent="orange">${I("plane")}</span><span class="tg-trigger__text"><span class="tg-trigger__title">Travel</span><span class="tg-trigger__sub">3 timezones</span></span></button>
    <div class="tg-menu__sep"></div>
    <button class="tg-menu__item" data-tone="success" role="menuitem"><span class="tg-icon-tile" data-tone="success">${I("plus")}</span>Create Workspace</button>
    <button class="tg-menu__item" role="menuitem"><span class="tg-icon-tile">${I("settings")}</span>Manage Workspaces</button>
  </div>
</div>`));

// ---- AccountButton ------------------------------------------------------------------
const signedIn = (sub, state, label) => `<div class="tg-row" style="gap:var(--space-2)">
    <div class="tg-glass-control tg-trigger tg-trigger--static">
      <span class="tg-icon-tile" data-tone="success">${I("userCheck")}</span>
      <span class="tg-trigger__text"><span class="tg-trigger__title">Alex Rivera</span><span class="tg-trigger__sub">${sub}</span></span>
    </div>
    <button class="tg-icon-btn tg-icon-btn--lg" data-tone="accent" aria-label="${label}" style="position:relative">${I("cloud")}<span class="tg-status-dot"${state ? ` data-state="${state}"` : ""} aria-hidden="true"></span></button>
    <button class="tg-icon-btn tg-icon-btn--lg" data-tone="danger" aria-label="Sign out">${I("logout")}</button>
  </div>`;
write("AccountButton", doc("Account button", `<!-- @dsCard group="Navigation" height=228 subtitle="Signed out; signed in and synced; changes waiting to sync" -->`, `<div class="tg-stage tg-stack">
  <div><a class="tg-glass-control tg-trigger" href="#sign-in" style="text-decoration:none">
    <span class="tg-icon-tile" data-tone="accent">${I("user")}</span>
    <span class="tg-trigger__text"><span class="tg-trigger__title">Sign In</span><span class="tg-trigger__sub">Sync across devices</span></span>
    ${I("cloud")}
  </a></div>
  ${signedIn("Synced 2 minutes ago", "", "Sync now. All changes saved")}
  ${signedIn("2 changes waiting to sync", "pending", "Sync now. 2 changes not saved yet")}
</div>`));

// ---- Dialog ---------------------------------------------------------------------------
write("Dialog", doc("Dialog", `<!-- @dsCard group="Overlays" height=260 subtitle="Confirming a destructive action" -->`, `<div class="tg-stage" style="background:linear-gradient(var(--scrim),var(--scrim)),var(--bg-deep);display:grid;place-items:center">
  <div class="tg-glass-overlay tg-dialog" data-tone="danger" role="alertdialog" aria-labelledby="t" aria-describedby="d">
    <h2 class="tg-dialog__title" id="t">${I("trash")}Delete Workspace</h2>
    <p class="tg-dialog__body" id="d">Delete <strong>Product team</strong> and its 4 timezones? It will also be removed from your other signed-in devices. This can't be undone.</p>
    <div class="tg-dialog__foot">
      <button class="tg-btn tg-btn--glass">Cancel</button>
      <button class="tg-btn tg-btn--tinted" data-tone="danger">Delete</button>
    </div>
  </div>
</div>`));

// ---- Toast ----------------------------------------------------------------------------
write("Toast", doc("Toast", `<!-- @dsCard group="Overlays" height=240 subtitle="Brief confirmation and warnings" -->`, `<div class="tg-stage tg-stack" style="align-items:flex-end">
  <div class="tg-glass-overlay tg-toast" role="status">
    <span class="tg-icon-tile" data-tone="success">${I("check")}</span>
    <span class="tg-toast__text"><span class="tg-toast__title">Share link copied</span><span class="tg-toast__desc">Anyone with the link sees this view in their own time.</span></span>
    <button class="tg-btn tg-btn--ghost tg-btn--sm">Open</button>
  </div>
  <div class="tg-glass-overlay tg-toast" role="status">
    <span class="tg-icon-tile" data-tone="warning">${I("wifiOff")}</span>
    <span class="tg-toast__text"><span class="tg-toast__title">You're offline</span><span class="tg-toast__desc">Changes are saved on this device and sync when you reconnect.</span></span>
  </div>
</div>`));

// ---- EmptyState -----------------------------------------------------------------------
write("EmptyState", doc("Empty state", `<!-- @dsCard group="Feedback" height=280 -->`, `<div class="tg-stage">
  <div class="tg-empty">
    ${I("globe", "tg-icon tg-icon--xl")}
    <p class="tg-empty__copy">Add the cities your team works from to see everyone's time at a glance.</p>
    <button class="tg-btn tg-btn--cta">${I("plus")}Add Timezone</button>
  </div>
</div>`));

// ---- Skeleton ---------------------------------------------------------------------------
write("Skeleton", doc("Skeleton", `<!-- @dsCard group="Feedback" height=260 subtitle="Loading a timezone card" -->`, `<div class="tg-stage" style="--stage-max:360px">
  <div class="tg-glass-card tg-tz-card" aria-busy="true" aria-label="Loading">
    <div class="tg-row" style="gap:var(--space-2)"><span class="tg-skeleton" style="width:16px;height:16px;border-radius:var(--radius-pill)"></span><span class="tg-skeleton" style="width:96px;height:20px"></span></div>
    <span class="tg-skeleton" style="width:160px;height:40px"></span>
    <div class="tg-row" style="gap:var(--space-1-5)"><span class="tg-skeleton" style="width:72px;height:24px;border-radius:var(--radius-pill)"></span><span class="tg-skeleton" style="width:48px;height:24px;border-radius:var(--radius-pill)"></span><span class="tg-skeleton" style="width:64px;height:24px;border-radius:var(--radius-pill)"></span></div>
  </div>
</div>`));

// ---- BrandHeader -----------------------------------------------------------------------
write("BrandHeader", doc("Brand header", `<!-- @dsCard group="Navigation" height=230 -->`, `<div class="tg-stage" style="padding-top:var(--space-12)">
  <header class="tg-brand">
    <div class="tg-brand__lockup">
      <span class="tg-glass-raised tg-brand__mark">${I("clock", "tg-icon tg-icon--lg")}</span>
      <span class="tg-brand__title"><h1 class="tg-brand__word">TimeGrid</h1><span class="tg-pill tg-pill--micro tg-brand__version">v0.1.0</span></span>
    </div>
    <p class="tg-brand__tagline">Synchronize time across the globe</p>
  </header>
</div>`));

console.log("previews written; overlap hours", overlapHours, "rows", rows.map((r) => r.city + ":" + r.cells.map((c) => c.k[0]).join("")));
