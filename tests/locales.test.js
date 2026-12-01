// Phrasebook checks: every translation has exactly the English keys (plural
// forms per language), the same {{placeholders}}, $t() nestings and <tags>,
// and is wired into index.js. Run alone: node --test tests/locales.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { LOCALES_DIR, checkLanguage, translatedLanguages, tokens } from "../scripts/check-locales.js";

const languages = JSON.parse(readFileSync(join(LOCALES_DIR, "languages.json"), "utf8"));

test("languages.json lists English, enables only listed languages", () => {
  const codes = languages.languages.map((l) => l.code);
  assert.ok(codes.includes("en"));
  assert.ok(languages.enabled.includes("en"));
  for (const c of languages.enabled) assert.ok(codes.includes(c), `${c} enabled but not listed`);
  for (const l of languages.languages) assert.ok(l.name && l.englishName, `${l.code} needs name + englishName`);
});

test("every listed language has a folder and an index.js with the same areas as English", () => {
  const enImports = [...readFileSync(join(LOCALES_DIR, "index.js"), "utf8").matchAll(/from "\.\/en\/([\w]+)\.json"/g)]
    .map((m) => m[1])
    .sort();
  const enFiles = readdirSync(join(LOCALES_DIR, "en"))
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.slice(0, -5))
    .sort();
  assert.deepEqual(enImports, enFiles, "index.js must import every en/*.json");
  for (const { code } of languages.languages) {
    if (code === "en") continue;
    const src = readFileSync(join(LOCALES_DIR, code, "index.js"), "utf8");
    const imports = [...src.matchAll(/from "\.\/([\w]+)\.json"/g)].map((m) => m[1]).sort();
    assert.deepEqual(imports, enFiles, `${code}/index.js must import the same areas as English`);
    assert.match(src, new RegExp(`export const ${code} = \\{`));
  }
});

for (const lang of translatedLanguages()) {
  test(`${lang}: same keys, plural forms and placeholders as English`, () => {
    const problems = checkLanguage(lang);
    assert.equal(problems.length, 0, problems.slice(0, 40).join("\n"));
  });
}

test("tokens(): placeholders, nestings and tags", () => {
  assert.deepEqual(
    tokens("<actor>{{name}}</actor> -- $t(notif.objects.{{what}}) {{count, number}}"),
    ["$t(notif.objects.{{what}})", "</actor>", "<actor>", "{{count,number}}", "{{name}}", "{{what}}"].sort()
  );
});
