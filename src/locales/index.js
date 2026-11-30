// The shared phrasebook for the web app and the mobile app.
//
// Every piece of text a person sees or hears -- labels, buttons, empty states,
// error toasts, and screen-reader labels -- lives here, keyed by area
// ("post.reply", "a11y.openMenu"). Both apps load this same catalog, so a
// phrase is written once and the two can't drift apart.
//
// Layout: locales/<lang>/<area>.json, one file per area. Adding an area means
// adding its file and one import line below. Adding a language means copying
// the en/ folder, translating the values (never the keys), and registering it
// in LANGUAGES.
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
};

// Languages the apps offer. English is the only one until a translation
// exists; the code paths all work for more.
export const LANGUAGES = [{ code: "en", name: "English" }];

export const DEFAULT_LANGUAGE = "en";

// Languages written right to left. When the interface is in one of these the
// whole layout mirrors (web: <html dir="rtl">).
export const RTL_LANGUAGES = ["ar", "he", "fa", "ur", "ps", "sd", "ug", "yi", "dv", "ckb"];
export const isRtlLanguage = (code) =>
  RTL_LANGUAGES.includes(String(code || "").toLowerCase().split("-")[0]);

// i18next resources object: { en: { translation: {...} } }
export const resources = Object.fromEntries(
  [["en", en]].map(([code, catalog]) => [code, { translation: catalog }])
);

// Options both apps pass to i18next.init(), so they behave the same.
export const i18nOptions = {
  resources,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES.map((l) => l.code),
  defaultNS: "translation",
  interpolation: { escapeValue: false }, // React escapes already
  returnNull: false,
};
