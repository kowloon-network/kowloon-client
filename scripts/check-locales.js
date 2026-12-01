// Checks every translation against the English phrasebook.
//
//   node scripts/check-locales.js            # all languages found in src/locales
//   node scripts/check-locales.js es ar      # just these
//
// For each <lang>/<area>.json it reports:
//  - missing or extra files
//  - missing or extra keys (plural forms are compared by base key; every
//    English plural must have ALL of the language's CLDR plural forms)
//  - {{placeholders}}, $t(...) nestings and <tags> that differ from English
//  - values left empty
// Exit code 1 if anything is wrong. Also used by tests/locales.test.js.

import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
export const LOCALES_DIR = join(here, "..", "src", "locales");

const PLURAL_SUFFIXES = ["zero", "one", "two", "few", "many", "other"];
const PLURAL_RE = new RegExp(`_(${PLURAL_SUFFIXES.join("|")})$`);

// { "a.b": "value" } from nested JSON
export function flatten(obj, prefix = "", out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(v, key, out);
    else out[key] = v;
  }
  return out;
}

const pluralBase = (key) => key.replace(PLURAL_RE, "");
const isPluralKey = (key) => PLURAL_RE.test(key);

// What must survive translation untouched.
export function tokens(value) {
  const s = String(value ?? "");
  const placeholders = (s.match(/\{\{[^}]+\}\}/g) || []).map((p) => p.replace(/\s+/g, ""));
  const nestings = s.match(/\$t\([^)]*\)/g) || [];
  const tags = (s.match(/<\/?[A-Za-z0-9]+\s*\/?>/g) || []).map((t) => t.replace(/\s+/g, ""));
  return [...placeholders, ...nestings, ...tags].sort();
}

// Tokens of a plural group: `{{count}}` may be dropped in a form whose text
// names the number (Arabic "one"/"two": "reply"/"two replies"), so compare
// the union over all forms and allow count to be absent per form.
function sameTokens(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function checkLanguage(lang) {
  const problems = [];
  const enDir = join(LOCALES_DIR, "en");
  const dir = join(LOCALES_DIR, lang);
  if (!existsSync(dir)) return [`${lang}: folder missing`];
  const categories = new Intl.PluralRules(lang).resolvedOptions().pluralCategories;

  const enFiles = readdirSync(enDir).filter((f) => f.endsWith(".json")).sort();
  const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  for (const f of files) if (!enFiles.includes(f)) problems.push(`${lang}/${f}: no English file`);

  for (const f of enFiles) {
    if (!files.includes(f)) {
      problems.push(`${lang}/${f}: missing`);
      continue;
    }
    let tr;
    try {
      tr = flatten(JSON.parse(readFileSync(join(dir, f), "utf8")));
    } catch (e) {
      problems.push(`${lang}/${f}: invalid JSON (${e.message})`);
      continue;
    }
    const en = flatten(JSON.parse(readFileSync(join(enDir, f), "utf8")));
    const area = f.replace(/\.json$/, "");
    const at = (k) => `${lang}/${f}: ${area}.${k}`;

    // English plural groups (base keys that have at least one suffixed form)
    const enPluralBases = new Set(Object.keys(en).filter(isPluralKey).map(pluralBase));

    for (const k of Object.keys(en)) {
      const base = pluralBase(k);
      if (isPluralKey(k) && enPluralBases.has(base)) continue; // handled per group
      if (!(k in tr)) problems.push(`${at(k)}: missing`);
    }
    for (const base of enPluralBases) {
      for (const c of categories) {
        if (!(`${base}_${c}` in tr)) problems.push(`${at(`${base}_${c}`)}: missing plural form`);
      }
    }
    for (const k of Object.keys(tr)) {
      const base = pluralBase(k);
      if (k in en) continue;
      if (isPluralKey(k) && enPluralBases.has(base) && categories.includes(k.match(PLURAL_RE)[1])) continue;
      problems.push(`${at(k)}: not in English`);
    }

    for (const [k, v] of Object.entries(tr)) {
      if (typeof v !== "string") {
        if (typeof en[k] !== typeof v) problems.push(`${at(k)}: type differs from English`);
        continue;
      }
      if (v.trim() === "" && String(en[k] ?? "x").trim() !== "") problems.push(`${at(k)}: empty`);
      const base = pluralBase(k);
      let ref;
      if (k in en) ref = en[k];
      else if (enPluralBases.has(base)) ref = en[`${base}_other`] ?? en[base];
      if (ref === undefined) continue;
      const want = tokens(ref);
      const got = tokens(v);
      if (sameTokens(want, got)) continue;
      // plural forms may omit {{count}} (e.g. Arabic "one"/"two" forms say
      // the number in words)
      if (isPluralKey(k) || enPluralBases.has(base)) {
        const strip = (arr) => arr.filter((x) => !/^\{\{count(,number)?\}\}$/.test(x));
        if (sameTokens(strip(want), strip(got))) continue;
      }
      problems.push(`${at(k)}: placeholders/tags ${JSON.stringify(got)} != English ${JSON.stringify(want)}`);
    }
  }
  return problems;
}

export function translatedLanguages() {
  return readdirSync(LOCALES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== "en")
    .map((d) => d.name)
    .sort();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const langs = process.argv.slice(2).length ? process.argv.slice(2) : translatedLanguages();
  let bad = 0;
  for (const lang of langs) {
    const problems = checkLanguage(lang);
    bad += problems.length;
    console.log(problems.length ? problems.join("\n") : `${lang}: OK`);
  }
  process.exit(bad ? 1 : 0);
}
