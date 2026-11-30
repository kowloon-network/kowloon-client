# Phrasebook conventions

One catalog feeds both the web app (`frontend`) and the mobile app (`mobile`):
`import { i18nOptions } from "@kowloon/client/locales"`. In components, use
`const { t } = useTranslation()` from `react-i18next` and `t("area.key")`.

## What goes in

Everything a person reads or hears:

- visible text: headings, buttons, menu items, placeholders, empty states,
  confirmation dialogs, toasts and error messages written by the app
- screen-reader text: web `aria-label` / `title` on icon-only controls, and
  app `accessibilityLabel` / `accessibilityHint`

What stays out: user content, server names, usernames, ids, URLs, CSS class
names, log messages, and error text that comes back from the server (that
gets its own pass later).

## Keys

- Group by area: one JSON file per area under `en/`. Reuse an existing area
  if it fits; add a new file (and one import in `index.js`) if not.
- camelCase, named for the job: `post.delete`, `post.confirmDelete`,
  `post.a11y.moreActions`.
- Screen-reader-only strings go under an `a11y` object inside the area
  (`post.a11y.moreActions`), or in `a11y.json` if shared everywhere.
- Before adding a key, check `common.json` and the area file; reuse matching
  strings ("Cancel", "Save", "Delete") instead of duplicating them.
- Web and app must use the SAME key for the same meaning. If the two apps
  word it differently today, pick the app's wording (the app is the source of
  truth) unless it's clearly worse.

## Sentences

- Never glue fragments together (`t("a") + name + t("b")`). Use variables:
  `"Reply to {{name}}"`. Word order differs by language.
- Plurals: `"replyCount_one": "{{count}} reply", "replyCount_other": "{{count}} replies"`,
  called as `t("post.replyCount", { count })`.
- Inline markup (a link inside a sentence) uses `<Trans>` with components,
  not string splitting.
- Keep typographic characters (the ellipsis, curly quotes) as they appear
  today; don't change the wording while moving it.

## Screen-reader labels

- Every control without visible text needs one: icon buttons, avatar links,
  close/back buttons, image-only links.
- Label says what happens or where it goes: "Reply", "More actions",
  "Open {{name}}'s profile". Not "button", not "icon".
- Toggles state their state: web `aria-pressed`, app
  `accessibilityState={{ selected }}` or `{{ checked }}`.
- App: `accessibilityRole="button"` (or "link", "image", "header") on
  Pressables that act as one.
- Images: alt text from the post when there is one; decorative images get
  `alt=""` (web) or `accessible={false}` (app).
