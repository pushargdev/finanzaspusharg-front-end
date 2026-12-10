const nf = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });
// Dates are stored as day-only values (midnight UTC), so format them in UTC to avoid the
// Argentina offset showing the previous day.
const dayFmt = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayParts = new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: 'short', timeZone: 'UTC' });

export const ars = (n) => `$ ${nf.format(Math.round(n || 0))}`;
export const usd = (n) => `US$ ${nf.format(Math.round(n || 0))}`;
export const pct = (part, total) => (total > 0 ? Math.min(100, Math.round((part / total) * 100)) : 0);

export const idOf = (x) => x?._id || x?.id;

export const toDay = (d) => {
  if (!d) return '';
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? '' : t.toISOString().slice(0, 10);
};
export const todayISO = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
};
export const shortDate = (d) => (toDay(d) ? dayFmt.format(new Date(toDay(d))).replace('.', '') : '—');
export const dayAndMonth = (d) => {
  if (!toDay(d)) return { day: '—', month: '' };
  const parts = dayParts.formatToParts(new Date(toDay(d)));
  return {
    day: parts.find((p) => p.type === 'day')?.value,
    month: (parts.find((p) => p.type === 'month')?.value || '').replace('.', '').toUpperCase(),
  };
};
// Whole days from today to `d` (negative = past).
export const daysUntil = (d) => Math.round((Date.parse(toDay(d)) - Date.parse(todayISO())) / 864e5);
export const monthKey = (d) => toDay(d).slice(0, 7);

export const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

// Colors per theme live in src/index.css (--avN-bg / --avN-fg).
const AVATARS = [0, 1, 2, 3, 4].map((i) => [`var(--av${i}-bg)`, `var(--av${i}-fg)`]);
const hash = (s) => {
  let h = 0;
  for (const c of String(s).toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};
export const avatarColors = (name = '') => AVATARS[hash(name) % AVATARS.length];

const PROJECT_COLORS = ['#8B7CF6', '#2DD4BF', '#F5B544', '#60A5FA', '#F472B6', '#4ADE9A'];
export const projectColor = (project) => PROJECT_COLORS[hash(idOf(project) || project?.name || '') % PROJECT_COLORS.length];
