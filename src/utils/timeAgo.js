// Relative-time formatter for feed timestamps: "now", "4m", "3h", "2d",
// "5w", then an absolute date for anything older. The single algorithm for
// both platforms -- see kowloon-design/components/Timestamp.md. Previously
// duplicated as mobile's lib/timeAgo.js and web's Timestamp.jsx formatCompact
// (kept in sync by hand, per a code comment asking someone to remember to).
//
// Language: pass { t, locale } (each app's lib/time.js does this) and the
// compact units come from the phrasebook (common.time.*) and the date from
// the reader's locale. style: "long" gives the spoken form for screen readers
// ("4 minutes ago"), from the platform's Intl.RelativeTimeFormat, so it is
// already right in every language the device knows. Without options it
// behaves exactly as before (English).

const EN = { now: 'now', minute: 'm', hour: 'h', day: 'd', week: 'w' };

function relativeParts(then) {
  const sec = Math.round((Date.now() - then) / 1000);
  if (sec < 45) return { unit: 'now', value: 0 };
  const min = Math.round(sec / 60);
  if (min < 60) return { unit: 'minute', value: min };
  const hr = Math.round(min / 60);
  if (hr < 24) return { unit: 'hour', value: hr };
  const day = Math.round(hr / 24);
  if (day < 7) return { unit: 'day', value: day };
  const wk = Math.round(day / 7);
  if (wk < 5) return { unit: 'week', value: wk };
  return null;
}

export function timeAgo(input, { t, locale, style = 'compact' } = {}) {
  if (!input) return '';
  const then = new Date(input).getTime();
  if (Number.isNaN(then)) return '';

  const rel = relativeParts(then);
  if (rel) {
    if (style === 'long') {
      try {
        const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
        return rel.unit === 'now' ? rtf.format(0, 'second') : rtf.format(-rel.value, rel.unit);
      } catch {
        // No Intl.RelativeTimeFormat: fall through to the compact form.
      }
    }
    if (t) return t(`common.time.${rel.unit}`, { count: rel.value });
    return rel.unit === 'now' ? EN.now : `${rel.value}${EN[rel.unit]}`;
  }

  const d = new Date(then);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

// "3d 4h", "2h 15m", "7m" -- an elapsed span such as server uptime.
export function formatDuration(seconds, { t } = {}) {
  if (seconds == null) return '--';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const one = (unit, count) => (t ? t(`common.time.${unit}`, { count }) : `${count}${EN[unit]}`);
  if (d) return `${one('day', d)} ${one('hour', h)}`;
  if (h) return `${one('hour', h)} ${one('minute', m)}`;
  return one('minute', m);
}
