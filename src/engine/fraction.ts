/** Exact fractions. A share of land is never rounded. */
export type Frac = { n: bigint; d: bigint };
const gcd = (a: bigint, b: bigint): bigint => { while (b) [a, b] = [b, a % b]; return a < 0n ? -a : a; };
export const frac = (n: bigint | number, d: bigint | number = 1): Frac => {
  let a = BigInt(n), b = BigInt(d);
  if (b === 0n) throw new Error("A fraction can't be divided by zero");
  if (b < 0n) { a = -a; b = -b; }
  const g = gcd(a, b) || 1n;
  return { n: a / g, d: b / g };
};
export const zero = frac(0), one = frac(1), half = frac(1, 2), third = frac(1, 3);
export const add = (a: Frac, b: Frac) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Frac, b: Frac) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Frac, b: Frac) => frac(a.n * b.n, a.d * b.d);
export const div = (a: Frac, b: Frac) => frac(a.n * b.d, a.d * b.n);
export const cmp = (a: Frac, b: Frac) => { const x = a.n * b.d - b.n * a.d; return x < 0n ? -1 : x > 0n ? 1 : 0; };
export const same = (a: Frac, b: Frac) => a.n === b.n && a.d === b.d;
export const sum = (all: Frac[]) => all.reduce(add, zero);
export const abs = (a: Frac) => (a.n < 0n ? { n: -a.n, d: a.d } : a);
export const show = (a: Frac) => (a.d === 1n ? (a.n === 1n ? "all" : `${a.n}`) : `${a.n}/${a.d}`);
export const num = (a: Frac) => Number((a.n * 10n ** 12n) / a.d) / 1e12;
export const percent = (a: Frac) => { const p = num(a) * 100; return `${p >= 99.995 || Number.isInteger(p) ? Math.round(p) : p.toFixed(2)}%`; };
/** Reads "1/3", "2/6" or "1". Null when it is not a share between 0 and 1. */
export function read(s: string): Frac | null {
  const m = /^\s*(\d{1,9})\s*(?:\/\s*(\d{1,9})\s*)?$/.exec(s);
  if (!m || m[2] !== undefined && Number(m[2]) === 0) return null;
  const f = frac(BigInt(m[1]), BigInt(m[2] ?? 1));
  return cmp(f, zero) <= 0 || cmp(f, one) > 0 ? null : f;
}
