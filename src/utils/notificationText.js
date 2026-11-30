// A notification's message in the reader's language.
//
// The server stores each notification's message as a phrasebook key
// (notif.text.*) plus variables, alongside the English `summary`. This turns
// that into text with the app's i18next `t`. Notifications from before keys
// existed, or from a server that doesn't send them, fall back to `summary`.
//
// The actor's name is wrapped in <actor>...</actor> in the phrase so the web
// can link it (react-i18next <Trans>); `notificationText` strips those tags
// for plain text.

import { contentWarningCategoryLabel } from '../contentWarnings.js';

const OBJECTS = new Set(['post', 'reply', 'page', 'bookmark', 'user', 'group', 'circle', 'react', 'item']);

// The key and variables to hand to t() / <Trans>, or null to use `summary`.
export function notificationMessage(n, t) {
  if (!n?.key || typeof t !== 'function') return null;
  const vars = { ...(n.vars || {}) };
  if (!vars.name) vars.name = n.actorName || n.actorId || '';
  if (vars.what && !OBJECTS.has(vars.what)) vars.what = 'item';
  // Content-warning notices: name the categories in the reader's language.
  if (Array.isArray(vars.categories) && vars.categories.length) {
    const cats = vars.categories.map((k) => contentWarningCategoryLabel(k, t)).join(', ');
    vars.warning = vars.note ? `${cats}: ${vars.note}` : cats;
  }
  return { key: n.key, vars: { ...vars, defaultValue: n.summary } };
}

export function notificationText(n, t) {
  const m = notificationMessage(n, t);
  if (!m) return n?.summary || '';
  return String(t(m.key, m.vars)).replace(/<\/?actor>/g, '');
}
