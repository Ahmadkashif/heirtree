/** Dates as family papers give them: "1974", "1974-03" or "1974-03-12". */
export type When = string;
export type Range = { lo: number; hi: number };
const DAY = 86400_000;
export const isWhen = (s: string) => {
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(s);
  if (!m) return false;
  if (!m[2]) return true;
  const last = new Date(Date.UTC(+m[1], +m[2], 0)).getUTCDate();
  return +m[2] >= 1 && +m[2] <= 12 && (!m[3] || (+m[3] >= 1 && +m[3] <= last));
};
/** Days since 1970. */
/** The same few dates are asked for thousands of times in a large family, so each answer is kept. */
const keep = <K, V>(f: (k: K) => V) => { const had = new Map<K, V>(); return (k: K): V => { let v = had.get(k); if (v === undefined) { if (had.size > 20_000) had.clear(); v = f(k); had.set(k, v); } return v; }; };
export const day = keep((iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY);
export const iso = keep((d: number) => new Date(d * DAY).toISOString().slice(0, 10));
export function range(w: When): Range {
  if (w.length === 10) return { lo: day(w), hi: day(w) };
  if (w.length === 7) return { lo: day(`${w}-01`), hi: Date.UTC(+w.slice(0, 4), +w.slice(5), 0) / DAY };
  return { lo: day(`${w}-01-01`), hi: day(`${w}-12-31`) };
}
export const middle = (w: When) => { const r = range(w); return Math.floor((r.lo + r.hi) / 2); };
export const exact = (w: When) => w.length === 10;
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const long = (w: When) => (w.length === 4 ? w : w.length === 7 ? `${months[+w.slice(5) - 1]} ${w.slice(0, 4)}` : `${months[+w.slice(5, 7) - 1]} ${+w.slice(8)}, ${w.slice(0, 4)}`);
export const on = (w: When) => `${exact(w) ? "on" : "in"} ${long(w)}`;
