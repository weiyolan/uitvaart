/* One-off: turns the standalone corporate mockup into the pieces the Next site uses.
   node scripts/corporate/extract.mjs <Milo-Weiler-Corporate-Mockup-v20-clean.html>

   → public/corporate/img/*            images (base64 → files)
   → components/corporate/corporate.css stylesheet, scoped under .corp
   → components/corporate/engine.js     page behaviour as mount(root, data) → dispose
   → components/corporate/markup/*.tsx  static markup, one component per top-level block
   → lib/corporate-content.json         content arrays the engine reads (seed for Sanity) */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import postcss from "postcss";
import * as parse5 from "parse5";
import * as acorn from "acorn";

const SRC = process.argv[2];
if (!SRC) throw new Error("usage: extract.mjs <clean.html>");
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const out = (p) => path.join(ROOT, p);
const html = fs.readFileSync(SRC, "utf8");

const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].map((m) => ({ attrs: m[1], body: m[2], index: m.index }));
const byId = (id) => scripts.find((s) => s.attrs.includes(`id="${id}"`)).body;
const dataScript = scripts.find((s) => s.body.trimStart().startsWith("const IMG=")).body;
const appScript = scripts.find((s) => s.body.trimStart().startsWith("(function(){\nconst $=") || s.body.includes("const $=(s,r=document)")).body;

/* ---------- images ---------- */
const imgDir = out("public/corporate/img");
fs.rmSync(imgDir, { recursive: true, force: true });
fs.mkdirSync(imgDir, { recursive: true });
const seen = new Map();
function saveUri(uri, name) {
  if (seen.has(uri)) return seen.get(uri);
  const m = uri.match(/^data:image\/([a-z+]+);base64,(.*)$/s);
  if (!m) return uri;
  const ext = m[1] === "svg+xml" ? "svg" : m[1];
  const file = `${name.replace(/[^\w-]/g, "_")}.${ext}`;
  fs.writeFileSync(path.join(imgDir, file), Buffer.from(m[2], "base64"));
  const url = `/corporate/img/${file}`;
  seen.set(uri, url);
  return url;
}
const dIMG = JSON.parse(byId("dIMG"));
const dGAL = JSON.parse(byId("dGAL"));

const sandbox = {
  document: { getElementById: (id) => ({ textContent: id === "dIMG" ? byId("dIMG") : byId("dGAL") }) },
  JSON,
  Proxy,
};
vm.createContext(sandbox);
const names = ["IMG", "GC0", "LOGOS", "PROJ", "SERV", "INFO", "REV", "FAQ", "GM", "IMGD", "LART0"];
vm.runInContext(`${dataScript}\n;globalThis.__out={${names.join(",")}};`, sandbox);
const D = sandbox.__out;

const IMG = Object.fromEntries(Object.entries(dIMG).map(([k, v]) => [k, saveUri(v, `i-${k}`)]));
const GAL = Object.fromEntries(
  Object.entries({ ...dGAL, ...D.GC0 }).map(([k, v]) => [k, saveUri(v, `g-${k}`)]),
);
const LOGOS = D.LOGOS.map((l) => ({ ...l, s: saveUri(l.s, `logo-${l.n.toLowerCase()}`) }));
const content = {
  IMG,
  GAL,
  LOGOS,
  PROJ: D.PROJ,
  SERV: D.SERV,
  INFO: D.INFO,
  REV: D.REV,
  FAQ: D.FAQ,
  GM: D.GM,
  IMGD: D.IMGD,
  LART0: D.LART0,
};
const leftover = JSON.stringify(content).match(/data:image[^"]{0,40}/);
if (leftover) throw new Error(`data URI left in content: ${leftover[0]}`);
fs.writeFileSync(out("lib/corporate-content.json"), JSON.stringify(content, null, 1) + "\n");

/* ---------- CSS ---------- */
const css = html.slice(html.indexOf("<style>") + 7, html.indexOf("</style>"));
const FONTS = {
  "'Instrument Sans'": "var(--cf-inst)",
  "'IBM Plex Sans'": "var(--cf-plex)",
  "'IBM Plex Mono'": "var(--cf-plexm)",
  "'Geist Mono'": "var(--cf-geist)",
};
const tree = postcss.parse(css);
const kf = new Set();
tree.walkAtRules("keyframes", (a) => {
  kf.add(a.params);
  a.params = `corp-${a.params}`;
});
const KEEP = /^html\.lenis/;
function scopeSel(sel) {
  const s = sel.trim();
  if (KEEP.test(s)) return s;
  // Every selector gains exactly one class of specificity, so the cascade is unchanged:
  // html/body (0,0,1) → div.corp (0,1,1); :root (0,1,0) → .corp.corp (0,2,0); others get ".corp ".
  // html.x body.y … — both are the .corp element now.
  const hb = s.match(/^html((?:[.:\[][^\s>+~]*)?)\s+body((?:[.:\[][^\s>+~]*)?)(.*)$/);
  if (hb) return `div.corp${hb[1]}${hb[2]}${hb[3]}`;
  const m = s.match(/^(:root|html|body)(?![\w-])/);
  if (m) {
    const rest = s.slice(m[0].length);
    return `${m[1] === ":root" ? ".corp.corp" : "div.corp"}${rest}`;
  }
  if (s === "*" || s.startsWith("*::")) return `.corp${s.slice(1)}, .corp ${s}`;
  return `.corp ${s}`;
}
tree.walkRules((r) => {
  if (r.parent.type === "atrule" && r.parent.name === "keyframes") return;
  r.selectors = r.selectors.map(scopeSel).flatMap((x) => x.split(", "));
});
tree.walkDecls((d) => {
  if (/^animation(-name)?$/.test(d.prop)) {
    d.value = d.value
      .split(",")
      .map((part) => part.replace(/[\w-]+/g, (w) => (kf.has(w) ? `corp-${w}` : w)))
      .join(",");
  }
  for (const [k, v] of Object.entries(FONTS)) d.value = d.value.split(k).join(v);
});
// Next's CSS minifier drops backdrop-filter when a -webkit- copy follows it; it adds prefixes itself.
// Language switch is links now (was buttons with a "coming soon" toast): same look.
tree.walkRules((r) => {
  if (/\.lang button/.test(r.selector)) r.selectors = r.selectors.flatMap((x) => (x.includes(".lang button") ? [x, x.replace(/\.lang button/g, ".lang a")] : [x]));
});
// …minus what <button> resets on its own.
tree.append(postcss.parse(".corp .lang a{letter-spacing:normal;text-transform:none;text-align:center;text-decoration:none;color:inherit}"));
tree.walkDecls("-webkit-backdrop-filter", (d) => {
  if (d.parent.some((n) => n.type === "decl" && n.prop === "backdrop-filter")) d.remove();
});
fs.rmSync(out("components/corporate/markup"), { recursive: true, force: true });
fs.mkdirSync(out("components/corporate/markup"), { recursive: true });
fs.writeFileSync(
  out("components/corporate/corporate.css"),
  "/* Generated by scripts/corporate/extract.mjs from the standalone mockup. Every rule is scoped under .corp. */\n" +
    tree.toResult().css.trim() +
    "\n",
);

/* ---------- engine ---------- */
let js = appScript.trim();
if (!js.startsWith("(function(){") || !js.endsWith("})();")) throw new Error("unexpected app script wrapper");
js = js.slice("(function(){".length, -"})();".length);
const rep = (from, to, n) => {
  const c = js.split(from).length - 1;
  if (n !== undefined && c !== n) throw new Error(`expected ${n}× ${from}, got ${c}`);
  if (!c) throw new Error(`missing ${from}`);
  js = js.split(from).join(to);
};
rep("const root=document.documentElement;", "const root=ROOT;", 1);
rep("document.body.classList", "ROOT.classList");
rep("document.addEventListener(", "K.don(");
rep("document.body.appendChild(", "ROOT.appendChild(", 3);
rep(".observe(document.body", ".observe(ROOT");
rep("if(st<4){step(st+1);return}sent()});", "if(st<4){step(st+1);return}sent();submitQuote(qf,val,toast,CT)});", 1);
rep("AC=new C()", "AC=K.ac(new C())", 1);
rep("$('meta[name=theme-color]').content=d?", "const tc=$('meta[name=theme-color]');if(tc)tc.content=d?", 1);
/* Contact details come from the Studio (siteSettings.business) as data.CT:
   every string literal / template chunk holding them becomes an expression. */
const CONTACT = [
  ["+32 476 50 62 09", "CT.disp"],
  ["+32476506209", "CT.tel"],
  ["32476506209", "CT.wa"],
  ["milo.weiler@gmail.com", "CT.mail"],
];
{
  const src = `(function(){${js}})`;
  const edits = [];
  const visit = (n) => {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "Literal" && typeof n.value === "string" && CONTACT.some(([t]) => n.value.includes(t))) {
      let parts = [JSON.stringify(n.value)];
      for (const [t, expr] of CONTACT) parts = parts.flatMap((x) => (x.startsWith('"') ? JSON.parse(x).split(t).flatMap((y, i) => (i ? [expr, JSON.stringify(y)] : [JSON.stringify(y)])) : [x]));
      edits.push([n.start, n.end, `(${parts.filter((x) => x !== '""').join("+") || '""'})`]);
    } else if (n.type === "TemplateElement" && CONTACT.some(([t]) => n.value.raw.includes(t))) {
      let raw = n.value.raw;
      for (const [t, expr] of CONTACT) raw = raw.split(t).join(`\${${expr}}`);
      edits.push([n.start, n.end, raw]);
    }
    for (const k in n) {
      if (k === "parent") continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(visit);
      else if (v && typeof v === "object" && typeof v.type === "string") visit(v);
    }
  };
  visit(acorn.parse(src, { ecmaVersion: "latest" }));
  let out = src;
  for (const [a, b, r] of edits.sort((x, y) => y[0] - x[0])) out = out.slice(0, a) + r + out.slice(b);
  js = out.slice("(function(){".length, -"})".length);
  if (CONTACT.some(([t]) => js.includes(t))) throw new Error("contact literal left in engine");
}
{ const m = js.match(/.{0,40}(document\.body|document\.documentElement(?!\.clientWidth)).{0,40}/); if (m) throw new Error(`unhandled: ${m[0]}`); }
const engine = `/* eslint-disable */
// @ts-nocheck
/* Generated by scripts/corporate/extract.mjs from the standalone mockup.
   mount(root, data) runs the corporate page behaviour inside \`root\` (.corp) and
   returns dispose(): window/document listeners, timers, frames, observers,
   Lenis instances and audio are all released, so the page can mount again
   after client-side navigation. */
import BaseLenis from "lenis";
import { kit } from "./kit";
import { submitQuote } from "./submit";

export function mount(ROOT, data) {
  const K = kit();
  const { addEventListener, setTimeout, setInterval, requestAnimationFrame, IntersectionObserver, ResizeObserver, MutationObserver } = K;
  const Lenis = K.lenis(BaseLenis);
  const { IMG, GAL, LOGOS, PROJ, SERV, INFO, REV, FAQ, GM, IMGD, LART0, CT } = data;
  try {
${js}
  } catch (e) {
    console.error("[corporate]", e);
  }
  return K.dispose;
}
`;
fs.writeFileSync(out("components/corporate/engine.js"), engine);

/* ---------- markup ---------- */
const bodyHtml = html.slice(html.indexOf("<body>") + 6, scripts.find((s) => s.index > html.indexOf("<body>")).index);
/* Values the page fills in (links, CMS copy): @@name@@ in an attribute or as a
   whole text node becomes {p.name}. DEFAULTS keeps the mockup's own values. */
const DEFAULTS = {
  privateHref: "/nl/prive",
  entryHref: "/nl",
  heroImg: "47",
  heroAlt: "Keynote at Mastercard's Personalization Pioneers summit in Berlin",
  heroCap1: "Mastercard · Personalization Pioneers",
  heroCap2: "Berlin",
  heroLine1: "Corporate & event",
  heroLine2: "photographer",
  heroLine3: "in Brussels",
  heroLead:
    "I photograph conferences, summits, brand activations and the people behind them, for companies and the agencies they work with. You get highlights the same evening and a complete gallery as early as the next day.",
};

/* Section headings: "before <em>accent</em> after" → three slots per heading. */
const HEADINGS = {
  services: ["The ", "four", " services"],
  clients: ["", "Trusted by", " brands, broadcasters & agencies"],
  work: ["Selected ", "projects", ""],
  quote: ["Build your ", "quote", ""],
  voices: ["Client ", "testimonials", ""],
  about: ["The photographer ", "behind", " the gallery"],
  faq: ["Good to ", "know", ""],
  contact: ["Tell me about ", "your event", ""],
};
const escHtml = (t) => t.replace(/&/g, "&amp;");
for (const [k, [a, b, c]] of Object.entries(HEADINGS)) Object.assign(DEFAULTS, { [`h_${k}_a`]: a, [`h_${k}_b`]: b, [`h_${k}_c`]: c });
const headPatch = (k, open, close) => {
  const [a, b, c] = HEADINGS[k];
  return [`${open}${escHtml(a)}<em>${escHtml(b)}</em>${escHtml(c)}${close}`, `${open}@@h_${k}_a@@<em>@@h_${k}_b@@</em>@@h_${k}_c@@${close}`];
};
Object.assign(DEFAULTS, {
  aboutImg: "milo",
  aboutAlt: "Portrait of Milo Weiler",
  aboutP1:
    "I'm Milo Weiler, and I've been working as a photographer for almost ten years. Alongside corporate and event work, I spend a lot of time on film sets as a set photographer. That work taught me to move fast and quietly, and to stay out of the way while still catching the moment that matters.",
  aboutP2:
    "Today I photograph summits, conferences and brand events for clients such as Mastercard and VRT, from Brussels and Antwerp to Amsterdam, London, Barcelona and Berlin. I handle the whole process myself, from the first call to the final gallery.",
  aboutBased: "Antwerp and Brussels",
  aboutAcross: "Belgium and Europe",
  aboutLangs: "English, Dutch, French",
  contactLead:
    "Call or e-mail me. Your request lands with me directly, not with a sales team, and I reply within one working day. If you’d like a tailored quote quickly, start with the quote builder, because the more details you give me there, the faster and more accurately I can prepare it.",
  langEnHref: "/en/corporate",
  langNlHref: "/nl/corporate",
  langFrHref: "/fr/corporate",
  langEnCls: "on",
  langNlCls: "",
  langFrCls: "",
});
const PATCHES = [
  [
    'Set photography and fine art at <a class="ul" href="https://www.miloweiler.com" target="_blank" rel="noopener">miloweiler.com</a>',
    'Set photography and fine art at <a class="ul" href="@@privateHref@@">miloweiler.com</a>',
  ],
  [
    '<a class="ul" href="https://www.miloweiler.com" target="_blank" rel="noopener">miloweiler.com</a>',
    '<a class="ul" href="@@privateHref@@">Private photography</a><a class="ul" href="@@entryHref@@">All websites</a>',
  ],
  [
    `<img data-img="47" alt="Keynote at Mastercard's Personalization Pioneers summit in Berlin"><figcaption class="cap mono"><span>Mastercard · Personalization Pioneers</span><span>Berlin</span></figcaption>`,
    '<img data-img="@@heroImg@@" alt="@@heroAlt@@"><figcaption class="cap mono"><span>@@heroCap1@@</span><span>@@heroCap2@@</span></figcaption>',
  ],
  [
    '<h1 class="h1"><span class="ln"><span><em>Corporate &amp; event</em></span></span><span class="ln"><span><span class="bw">photographer</span></span></span><span class="ln"><span><span class="bw">in Brussels</span></span></span></h1>',
    '<h1 class="h1"><span class="ln"><span><em>@@heroLine1@@</em></span></span><span class="ln"><span><span class="bw">@@heroLine2@@</span></span></span><span class="ln"><span><span class="bw">@@heroLine3@@</span></span></span></h1>',
  ],
  [`<p class="lead fi">${DEFAULTS.heroLead}</p>`, '<p class="lead fi">@@heroLead@@</p>'],
  headPatch("services", '<h2 class="h2 sp">', "</h2>"),
  headPatch("clients", '<h2 class="h2 sp">', "</h2>"),
  headPatch("work", '<h2 class="h2 sp">', "</h2>"),
  headPatch("quote", '<h2 class="h2 sp">', "</h2>"),
  headPatch("voices", '<h2 class="h2 sp">', "</h2>"),
  headPatch("about", '<h2 class="h2 sp" style="margin-bottom:34px">', "</h2>"),
  headPatch("about", '<p class="h2">', "</p>"),
  headPatch("faq", '<h2 class="h2 sp">', "</h2>"),
  headPatch("contact", '<h2 class="h2 sp">', "</h2>"),
  ['<img data-img="milo" alt="Portrait of Milo Weiler">', '<img data-img="@@aboutImg@@" alt="@@aboutAlt@@">'],
  [`<div class="txt r"><p>${DEFAULTS.aboutP1}</p><p>${DEFAULTS.aboutP2}</p></div>`, '<div class="txt r"><p>@@aboutP1@@</p><p>@@aboutP2@@</p></div>'],
  ['<span class="mono">Based in</span>Antwerp and Brussels', '<span class="mono">Based in</span>@@aboutBased@@'],
  ['<span class="mono">Working across</span>Belgium and Europe', '<span class="mono">Working across</span>@@aboutAcross@@'],
  ['<span class="mono">Languages</span>English, Dutch, French', '<span class="mono">Languages</span>@@aboutLangs@@'],
  [`<p class="ctp">${DEFAULTS.contactLead.replace("’", "&rsquo;")}</p>`, '<p class="ctp">@@contactLead@@</p>'],
  [
    '<button class="on" aria-pressed="true">EN</button><button data-lang>NL</button><button data-lang>FR</button>',
    '<a class="@@langEnCls@@" href="@@langEnHref@@" hreflang="en">EN</a><a class="@@langNlCls@@" href="@@langNlHref@@" hreflang="nl">NL</a><a class="@@langFrCls@@" href="@@langFrHref@@" hreflang="fr">FR</a>',
  ],
  [
    '<form class="qsteps" id="qform" novalidate autocomplete="on">',
    '<form class="qsteps" id="qform" novalidate autocomplete="on"><input type="text" name="_hp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">',
  ],
];
Object.assign(DEFAULTS, {
  telHref: "tel:+32476506209",
  mailHref: "mailto:milo.weiler@gmail.com",
  waHref: "https://wa.me/32476506209",
  phoneDisplay: "+32 476 50 62 09",
  email: "milo.weiler@gmail.com",
  ariaCall: "Call +32 476 50 62 09",
  ariaCallMilo: "Call Milo, +32 476 50 62 09",
  ariaMail: "E-mail milo.weiler@gmail.com",
});
PATCHES.push(
  ['href="tel:+32476506209"', 'href="@@telHref@@"'],
  ['href="mailto:milo.weiler@gmail.com"', 'href="@@mailHref@@"'],
  ['href="https://wa.me/32476506209"', 'href="@@waHref@@"'],
  ['aria-label="Call Milo, +32 476 50 62 09"', 'aria-label="@@ariaCallMilo@@"'],
  ['aria-label="Call +32 476 50 62 09"', 'aria-label="@@ariaCall@@"'],
  ['aria-label="E-mail milo.weiler@gmail.com"', 'aria-label="@@ariaMail@@"'],
  [">+32 476 50 62 09<", ">@@phoneDisplay@@<"],
  [">milo.weiler@gmail.com<", ">@@email@@<"],
);
let patched = bodyHtml;
for (const [from, to] of PATCHES) {
  if (patched.split(from).length < 2) throw new Error(`patch target not found: ${from.slice(0, 60)}`);
  patched = patched.split(from).join(to);
}
for (const t of ["32476506209", "milo.weiler@gmail.com", "476 50 62 09"]) if (patched.includes(t)) throw new Error(`contact detail left in markup: ${t}`);
const frag = parse5.parseFragment(patched);
const ATTR = {
  class: "className", for: "htmlFor", tabindex: "tabIndex", readonly: "readOnly", maxlength: "maxLength",
  autocomplete: "autoComplete", inputmode: "inputMode", enterkeyhint: "enterKeyHint", spellcheck: "spellCheck",
  "stroke-width": "strokeWidth", "stroke-linecap": "strokeLinecap", "stroke-linejoin": "strokeLinejoin",
  "stroke-dasharray": "strokeDasharray", "stroke-dashoffset": "strokeDashoffset", "stroke-miterlimit": "strokeMiterlimit",
  "fill-rule": "fillRule", "clip-rule": "clipRule", "stop-color": "stopColor", "stop-opacity": "stopOpacity",
  "fill-opacity": "fillOpacity", "stroke-opacity": "strokeOpacity", "text-anchor": "textAnchor",
  "dominant-baseline": "dominantBaseline", "font-size": "fontSize", "font-family": "fontFamily",
  "font-weight": "fontWeight", "letter-spacing": "letterSpacing", "vector-effect": "vectorEffect",
  "clip-path": "clipPath", "xlink:href": "xlinkHref", "xmlns:xlink": "xmlnsXlink", srcset: "srcSet",
  hreflang: "hrefLang", crossorigin: "crossOrigin", colspan: "colSpan", rowspan: "rowSpan", novalidate: "noValidate",
  autofocus: "autoFocus", contenteditable: "contentEditable", "accept-charset": "acceptCharset",
  datetime: "dateTime", frameborder: "frameBorder", allowfullscreen: "allowFullScreen", playsinline: "playsInline",
  fetchpriority: "fetchPriority", decoding: "decoding", loading: "loading",
};
const BOOL = new Set(["checked", "disabled", "hidden", "multiple", "required", "selected", "readonly", "autofocus", "novalidate", "inert", "open"]);
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const camel = (p) => (p.startsWith("--") ? p : p.replace(/^-ms-/, "ms-").replace(/-([a-z])/g, (_, c) => c.toUpperCase()));
function styleObj(s) {
  const parts = [];
  for (const decl of s.split(/;(?![^(]*\))/)) {
    const i = decl.indexOf(":");
    if (i < 0) continue;
    const k = decl.slice(0, i).trim();
    const v = decl.slice(i + 1).trim();
    if (k) parts.push(`${JSON.stringify(camel(k))}: ${JSON.stringify(v)}`);
  }
  return `{{ ${parts.join(", ")} }}`;
}
function attrs(el) {
  const tag = el.tagName;
  const type = el.attrs.find((a) => a.name === "type")?.value;
  const out = [];
  for (const a of el.attrs) {
    let name = a.prefix ? `${a.prefix}:${a.name}` : a.name;
    let v = a.value;
    if (name === "style") {
      out.push(`style=${styleObj(v)}`);
      continue;
    }
    if (tag === "input" && name === "checked") {
      out.push("defaultChecked");
      continue;
    }
    if (tag === "input" && name === "value" && type !== "radio" && type !== "checkbox") name = "defaultValue";
    if (name === "inert") {
      out.push(`inert={true}`);
      continue;
    }
    if (BOOL.has(name) && v === "") {
      out.push(ATTR[name] || name);
      continue;
    }
    name = ATTR[name] || name;
    if (/^on/.test(name)) throw new Error(`inline handler ${name}`);
    if (/^(maxLength|minLength|tabIndex|rows|cols|colSpan|rowSpan|size|span)$/.test(name) && /^-?\d+$/.test(v)) {
      out.push(`${name}={${v}}`);
      continue;
    }
    const ph = v.match(/^@@(\w+)@@$/);
    if (ph) {
      out.push(`${name}={p.${ph[1]}}`);
      continue;
    }
    out.push(`${name}=${JSON.stringify(v)}`);
  }
  return out.length ? " " + out.join(" ") : "";
}
function text(t) {
  if (!t) return "";
  if (/^[^{}<>&\n'"]*$/.test(t) && t === t.trim() && t !== "") return t;
  return `{${JSON.stringify(t)}}`;
}
function jsx(node, depth) {
  const pad = "  ".repeat(depth);
  if (node.nodeName === "#text") {
    const ph = node.value.match(/^@@(\w+)@@$/);
    if (ph) return `${pad}{p.${ph[1]}}`;
    const t = text(node.value);
    if (!t) return "";
    if (/^\s+$/.test(node.value)) return `${pad}{" "}`;
    return pad + t;
  }
  if (node.nodeName === "#comment") return "";
  const tag = node.tagName;
  const kids = (tag === "template" ? node.content.childNodes : node.childNodes) || [];
  if (tag === "textarea") {
    const val = kids.map((k) => k.value || "").join("");
    return `${pad}<textarea${attrs(node)}${val ? ` defaultValue=${JSON.stringify(val)}` : ""} />`;
  }
  if (VOID.has(tag) || !kids.length) return `${pad}<${tag}${attrs(node)} />`;
  const inner = kids.map((k) => jsx(k, depth + 1)).filter(Boolean);
  return `${pad}<${tag}${attrs(node)}>\n${inner.join("\n")}\n${pad}</${tag}>`;
}
const pascal = (s) => s.replace(/(^|[-_])(\w)/g, (_, __, c) => c.toUpperCase());
const blocks = [];
for (const n of frag.childNodes) {
  if (n.nodeName === "#text" && !n.value.trim()) continue;
  if (n.nodeName === "#comment") continue;
  if (n.nodeName === "#text") throw new Error(`stray text at top level: ${n.value.slice(0, 40)}`);
  if (n.tagName === "main") {
    for (const c of n.childNodes) {
      if (c.nodeName === "#text" && !c.value.trim()) continue;
      blocks.push({ node: c, inMain: true });
    }
  } else blocks.push({ node: n, inMain: false });
}
const mainAttrs = frag.childNodes.find((n) => n.tagName === "main");
const files = [];
const used = new Set();
for (const b of blocks) {
  const id = b.node.attrs?.find((a) => a.name === "id")?.value || b.node.attrs?.find((a) => a.name === "class")?.value.split(" ")[0] || b.node.tagName;
  let name = `C${pascal(id)}`;
  while (used.has(name)) name += "X";
  used.add(name);
  b.name = name;
  const body = jsx(b.node, 2);
  const src = `${body.includes("<img") ? "/* eslint-disable @next/next/no-img-element */\n" : ""}${body.includes("{p.") ? 'import type { CorporateProps } from "./index";\n' : ""}/* Generated by scripts/corporate/extract.mjs — markup only; behaviour lives in ../engine.js. */\nexport function ${name}(${body.includes("{p.") ? "{ p }: { p: CorporateProps }" : ""}) {\n  return (\n${body}\n  );\n}\n`;
  fs.writeFileSync(out(`components/corporate/markup/${name}.tsx`), src);
  b.props = body.includes("{p.");
  files.push(b);
}
const before = files.filter((b) => !b.inMain && blocks.indexOf(b) < blocks.findIndex((x) => x.inMain));
const inMain = files.filter((b) => b.inMain);
const after = files.filter((b) => !b.inMain && !before.includes(b));
const imp = files.map((b) => `import { ${b.name} } from "./${b.name}";`).join("\n");
const tagLine = (b) => `      <${b.name}${b.props ? " p={p}" : ""} />`;
const index = `/* Generated by scripts/corporate/extract.mjs — the page markup in document order. */
${imp}

export type CorporateProps = Record<keyof typeof MARKUP_DEFAULTS, string>;

/* The mockup's own values for every {p.…} slot. */
export const MARKUP_DEFAULTS = ${JSON.stringify(DEFAULTS, null, 2)};

export function CorporateMarkup({ p }: { p: CorporateProps }) {
  return (
    <>
${before.map(tagLine).join("\n")}
      <main${mainAttrs ? attrs(mainAttrs) : ""}>
${inMain.map((b) => "  " + tagLine(b)).join("\n")}
      </main>
${after.map(tagLine).join("\n")}
    </>
  );
}
`;
fs.writeFileSync(out("components/corporate/markup/index.tsx"), index);
console.log(`images ${seen.size}, css ${tree.toResult().css.length}B, engine ${engine.length}B, blocks ${files.length}`);
