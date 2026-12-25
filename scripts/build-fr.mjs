// Builds the French pages (fr/*.html) from the English ones and the sentence lists
// in scripts/fr-*.txt. Run after changing any of the five pages:
//   node scripts/build-fr.mjs
// It stops with a list when an English sentence has no French yet, or when a list
// entry no longer matches any page. Never edit fr/*.html by hand.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = f => readFileSync(join(root, f), "utf8").replace(/\r\n/g, "\n");
const SITE = "https://www.harvestflows.com";
const PAGES = ["index", "features", "pricing", "new-convert-follow-up", "first-time-visitor-follow-up"];
const SLUGS = PAGES.slice(1);

// French puts a no-break space before : ; ? ! » % and after «
const spacing = s => s.replace(/ ([:;?!»%])/g, "\u00a0$1").replace(/« /g, "«\u00a0").replace(/(\d) (\d{3})\b(?! \d)/g, "$1\u00a0$2");
function list(file) {
  const out = [];
  let en = null;
  for (const line of read(`scripts/${file}`).split("\n")) {
    if (!line.trim() || line.startsWith("# ")) continue;
    if (line.startsWith("= ")) { out.push({ en, fr: spacing(line.slice(2)), used: 0 }); en = null; }
    else { if (en) throw new Error(`No French after: ${en}`); en = line; }
  }
  return out;
}
const entries = ["fr-shared.txt", "fr-pages.txt", "fr-home.txt"].flatMap(list).sort((a, b) => b.en.length - a.en.length);
const options = list("fr-options.txt");

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
// A sentence counts only when it fills a whole text node, attribute or string
const matcher = s => new RegExp(`(?<=[>"']\\s*)${esc(s)}(?=\\s*[<"'])`, "g");
for (const e of entries) {
  e.res = [matcher(e.en)];
  if (e.en.includes('"')) e.res.push(matcher(e.en.replace(/"/g, '\\"')));   // inside JSON
}

// Country names: French label, English value, French alphabetical order
const enNames = new Intl.DisplayNames("en", { type: "region" }), frNames = new Intl.DisplayNames("fr", { type: "region" });
const codes = { "Cabo Verde": "CV", "Congo (Brazzaville)": "CG", "Congo (Kinshasa)": "CD", "Czech Republic": "CZ", "Ivory Coast": "CI", "Turkey": "TR", "Myanmar": "MM", "Bosnia and Herzegovina": "BA", "Saint Vincent and the Grenadines": "VC", "Saint Kitts and Nevis": "KN", "Saint Lucia": "LC", "Sao Tome and Principe": "ST", "Antigua and Barbuda": "AG", "Trinidad and Tobago": "TT" };
const byName = {};
for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) {
  const c = String.fromCharCode(a, b), n = enNames.of(c);
  if (n !== c) byName[n.replace(/&/g, "and").replace(/\bSt\. /g, "Saint ").normalize("NFD").replace(/[\u0300-\u036f]/g, "")] ??= c;
}
function country(name) {
  const c = codes[name] || byName[name];
  if (!c) throw new Error(`No country code for ${name}`);
  return frNames.of(c);
}

function frenchOptions(html) {
  html = html.replace(/(<select id="country"[\s\S]*?<\/option>)([\s\S]*?)(<\/select>)/, (_, head, body, tail) => {
    const rows = [...body.matchAll(/<option>([^<]+)<\/option>/g)].map(m => [m[1], country(m[1])]);
    rows.sort((x, y) => x[1].localeCompare(y[1], "fr"));
    return `${head}\n${rows.map(([v, l]) => `              <option value="${v}">${l}</option>`).join("\n")}\n            ${tail}`;
  });
  return html.replace(/<option>([^<]+)<\/option>/g, (_, v) => {
    const o = options.find(x => x.en === v);
    if (!o) throw new Error(`No French for the choice "${v}"`);
    o.used++;
    return `<option value="${v}">${o.fr}</option>`;
  });
}

const frPath = p => (p === "/" ? "/fr" : `/fr${p}`);
function links(html) {
  return html.replace(/<a\b[^>]*>/g, tag => {
    if (/class="lang"|data-lang/.test(tag)) return tag;
    const m = tag.match(/href="([^"]*)"/);
    if (!m) return tag;
    const href = m[1].startsWith(SITE + "/") ? m[1].slice(SITE.length) : m[1];
    if (!href.startsWith("/")) return tag;
    const [path, hash] = href.split("#");
    if (path === "/" || SLUGS.includes(path.slice(1))) return tag.replace(m[0], `href="${frPath(path)}${hash ? `#${hash}` : ""}"`);
    return tag.replace(m[0], `${m[0]} hreflang="en"`);                        // not translated: marked "EN" by nav.css
  });
}

// Everything a reader (or Google) sees, to find what was left in English
function visible(html) {
  const out = new Set(), add = s => { s = s.replace(/\s+/g, " ").trim(); if (/[A-Za-z]{2}/.test(s)) out.add(s); };
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))
    JSON.stringify(JSON.parse(m[1]), (k, v) => { if (typeof v === "string" && ["name", "text", "description", "slogan"].includes(k)) add(v); return v; });
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<option[\s\S]*?<\/option>/g, "");
  for (const m of body.matchAll(/(?:aria-label|placeholder|alt|title|data-title)="([^"]+)"/g)) add(m[1]);
  for (const m of body.matchAll(/<meta (?:name|property)="[^"]*(?:title|description|alt)" content="([^"]+)"/g)) add(m[1]);
  for (const m of body.matchAll(/>([^<]+)</g)) add(m[1]);
  return out;
}
const SAME = new Set(["HarvestFlow", "Songflow", "Blog", "Barnabas", "Contact", "Pastoral", "Guides", "FAQ", "Français", "English", "WhatsApp",
  "Adeniyi Owolabi", "Perfection Bible Church", "Perfection Bible Church, Nigeria", "PBC", "© 2026 HarvestFlow", "&copy; 2026 HarvestFlow",
  "🌾 HarvestFlow", "harvestflow.app/dashboard", "AO", "EK", "FS", "TO", "OG", "RO", "Adebimpe Ola", "Emeka Kalu", "Funmi Sule",
  "Lagos, Nigeria", "Enugu, Nigeria", "Abuja, Nigeria"]);

const problems = [];
mkdirSync(join(root, "fr"), { recursive: true });
for (const page of PAGES) {
  const en = read(`${page}.html`);
  const path = page === "index" ? "/" : `/${page}`;
  let html = frenchOptions(en);
  for (const e of entries) for (const re of e.res) html = html.replace(re, () => { e.used++; return e.fr; });
  html = links(html)
    .replace('<html lang="en">', '<html lang="fr">')
    .replace(`<link rel="canonical" href="${SITE}${path}">`, `<link rel="canonical" href="${SITE}${frPath(path)}">`)
    .replace(/(<meta (?:property="og:url"|name="twitter:url") content=")[^"]*/g, `$1${SITE}${frPath(path)}`)
    .replace('content="en_US"', 'content="fr_FR"')
    .replace(/("item": ")https:\/\/www\.harvestflows\.com(\/[^"]*)/g, (_, a, p) => `${a}${SITE}${frPath(p)}`)
    .replace(/<a ([^>]*)href="[^"]*" hreflang="fr" lang="fr">Français<\/a>/g, `<a $1href="${path}" hreflang="en" lang="en">English</a>`)
    // The server explains a refused registration in English
    .replace("err.fromServer ? err.message :", "err.fromServer ? window.hfFrenchError(err.message) :");
  if (page === "index") html = html.replace('<script src="/support-widget.js" defer></script>', '<script src="/assets/fr-errors.js" defer></script>\n$&');
  html = html.replace("<html", "<!-- Built by scripts/build-fr.mjs from the English page. Do not edit here. -->\n<html");

  const before = visible(en);
  for (const s of visible(html)) if (before.has(s) && !SAME.has(s)) problems.push(`${page}: still in English: ${s}`);
  for (const must of [`rel="canonical" href="${SITE}${frPath(path)}"`, 'hreflang="x-default"', 'class="lang"']) if (!html.includes(must)) problems.push(`${page}: missing ${must}`);
  writeFileSync(join(root, "fr", `${page}.html`), html);
}
for (const e of [...entries, ...options]) if (!e.used) problems.push(`Not found in any page: ${e.en}`);
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`Built ${PAGES.length} French pages from ${entries.length + options.length} sentences.`);
