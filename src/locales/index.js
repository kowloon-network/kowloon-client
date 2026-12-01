// The shared phrasebook for the web app and the mobile app.
//
// Every piece of text a person sees or hears -- labels, buttons, empty states,
// error toasts, and screen-reader labels -- lives here, keyed by area
// ("post.reply", "a11y.openMenu"). Both apps load this same catalog, so a
// phrase is written once and the two can't drift apart.
//
// Layout: locales/<lang>/<area>.json, one file per area. Adding an area means
// adding its file and one import line below. Adding a language means copying
// the en/ folder, translating the values (never the keys), adding a
// <lang>/index.js, listing it in languages.json and in LOADERS below.
//
// Turning a language ON is one change: add its code to "enabled" in
// languages.json. The server reads the same file (server/methods/i18n), so
// apps, push text and emails switch together. Spanish (es) and Arabic (ar)
// are machine-drafted and dormant until then (GLOSSARY.md;
// scripts/check-locales.js checks them against English).
//
// Conventions (see CONVENTIONS.md next to this file):
//  - Keys are camelCase and describe the job, not the words ("post.delete",
//    not "post.deletePost").
//  - Plurals use i18next suffixes: "replyCount_one" / "replyCount_other".
//  - Variables use {{name}}; never build sentences by joining fragments.
//  - Screen-reader-only text goes in the area file with an "a11y" prefix
//    or in a11y.json if it's shared across areas.

import a11y from "./en/a11y.json";
import common from "./en/common.json";
import nav from "./en/nav.json";
import postTypes from "./en/postTypes.json";
import composer from "./en/composer.json";
import editor from "./en/editor.json";
import feed from "./en/feed.json";
import visibility from "./en/visibility.json";
import circles from "./en/circles.json";
import sort from "./en/sort.json";
import pagination from "./en/pagination.json";
import circle from "./en/circle.json";
import group from "./en/group.json";
import post from "./en/post.json";
import sidebar from "./en/sidebar.json";
import notification from "./en/notification.json";
import auth from "./en/auth.json";
import dev from "./en/dev.json";
import profile from "./en/profile.json";
import settings from "./en/settings.json";
import reacts from "./en/reacts.json";
import prefs from "./en/prefs.json";
import cw from "./en/cw.json";
import bookmark from "./en/bookmark.json";
import discovery from "./en/discovery.json";
import discoverFeed from "./en/discoverFeed.json";
import search from "./en/search.json";
import groups from "./en/groups.json";
import notif from "./en/notif.json";
import pages from "./en/pages.json";
import server from "./en/server.json";
import users from "./en/users.json";
import pics from "./en/pics.json";
import admin from "./en/admin.json";
import adminContent from "./en/adminContent.json";
import email from "./en/email.json";
import languageList from "./languages.json";

export const en = {
  a11y,
  common,
  nav,
  postTypes,
  composer,
  editor,
  feed,
  visibility,
  circles,
  sort,
  pagination,
  circle,
  group,
  post,
  sidebar,
  notification,
  auth,
  dev,
  profile,
  settings,
  reacts,
  prefs,
  cw,
  bookmark,
  discovery,
  discoverFeed,
  search,
  groups,
  notif,
  pages,
  server,
  users,
  pics,
  admin,
  adminContent,
  email,
};

// Catalogs other than English load on demand (loadLanguage below), so the
// web bundle carries only English plus the one language in use -- and
// nothing at all for a dormant draft.
const LOADERS = {
  es: () => import("./es/index.js").then((m) => m.es),
  ar: () => import("./ar/index.js").then((m) => m.ar),
};
const CATALOGS = { en, ...LOADERS };

// Every language with a catalog, enabled or not: { code, name, englishName,
// draft? }. `name` is the language's own name ("Español", "العربية").
export const ALL_LANGUAGES = languageList.languages.filter((l) => CATALOGS[l.code]);

// Codes switched on in languages.json. English is always on.
export const ENABLED_LANGUAGES = [
  ...new Set(["en", ...languageList.enabled.filter((c) => CATALOGS[c])]),
];

// Languages the apps offer (the enabled ones), in languages.json order.
export const LANGUAGES = ALL_LANGUAGES.filter((l) => ENABLED_LANGUAGES.includes(l.code));

export const DEFAULT_LANGUAGE = "en";

// Languages written right to left. When the interface is in one of these the
// whole layout mirrors (web: <html dir="rtl">).
export const RTL_LANGUAGES = ["ar", "he", "fa", "ur", "ps", "sd", "ug", "yi", "dv", "ckb"];
export const isRtlLanguage = (code) =>
  RTL_LANGUAGES.includes(String(code || "").toLowerCase().split("-")[0]);

// i18next resources object: { en: { translation: {...} } }. Other enabled
// languages are added by loadLanguage().
export const resources = { en: { translation: en } };

// Make sure an enabled language's catalog is in `i18n` (an i18next
// instance) before switching to it. Resolves true when it's there; false
// for English (always there), unknown or dormant languages.
export async function loadLanguage(i18n, code) {
  const c = String(code || "").toLowerCase().split("-")[0];
  if (!c || c === "en" || !ENABLED_LANGUAGES.includes(c) || !LOADERS[c]) return false;
  if (!i18n.hasResourceBundle(c, "translation")) {
    i18n.addResourceBundle(c, "translation", await LOADERS[c](), true, true);
  }
  return true;
}

// Switch `i18n` to `code`, loading its catalog first. Unknown or dormant
// codes switch to English. Resolves to the code in use.
export async function switchLanguage(i18n, code) {
  const c = String(code || "").toLowerCase().split("-")[0];
  const target = ENABLED_LANGUAGES.includes(c) ? c : DEFAULT_LANGUAGE;
  const fresh = target !== DEFAULT_LANGUAGE && !i18n.hasResourceBundle(target, "translation");
  await loadLanguage(i18n, target);
  // A freshly added catalog needs a languageChanged event to re-render, even
  // when i18next already had this language selected (falling back to English).
  if (fresh || i18n.language !== target) await i18n.changeLanguage(target);
  return target;
}

// A saved prefs.lang ("" = Automatic) -> the enabled language code to use,
// or null for "follow the device / browser".
export function chosenLanguage(pref) {
  const code = String(pref || "").toLowerCase().split("-")[0];
  return code && ENABLED_LANGUAGES.includes(code) ? code : null;
}

// Options for the language preference (manifest type "language"):
// "Automatic" (value "") then each enabled language in its own name, with
// `lang` set so screen readers pronounce it right. null when only one
// language is enabled -- the apps hide the picker then. `t` is i18next's t
// (null for English).
export function languagePickerOptions(t) {
  if (LANGUAGES.length < 2) return null;
  const automatic = t ? t("prefs.lang.automatic", { defaultValue: "Automatic" }) : "Automatic";
  return [
    { value: "", label: automatic },
    ...LANGUAGES.map((l) => ({ value: l.code, label: l.name, lang: l.code })),
  ];
}

// Options both apps pass to i18next.init(), so they behave the same.
export const i18nOptions = {
  resources,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES.map((l) => l.code),
  defaultNS: "translation",
  interpolation: { escapeValue: false }, // React escapes already
  returnNull: false,
};
