/** Deeds with the same written date. Which one counts first can decide how much each of them moves. */
import { exact, long } from "./dates.ts";
import { add, cmp, type Frac, mul, one, read, same, show, sub, zero } from "./fraction.ts";
import type { Deed, Id } from "./types.ts";

export const partOf = (d: Deed) => (d.part === "all" ? one : read(d.part));
const passes = (x: Deed, y: Deed) => x.to === y.from, rivals = (x: Deed, y: Deed) => x.from === y.from && x.to !== y.to;
const touch = (x: Deed, y: Deed) => passes(x, y) || passes(y, x) || x.from === y.from;

/** Deeds that can change what another one of them moves, in the order they were typed. */
export function groups(deeds: Deed[]): Deed[][] {
  const left = new Set(deeds), out: Deed[][] = [];
  for (const first of deeds) {
    if (!left.delete(first)) continue;
    const group = [first];
    for (const x of group) for (const y of left) if (touch(x, y)) { left.delete(y); group.push(y); }
    out.push(deeds.filter((d) => group.includes(d)));
  }
  return out;
}
/** Each person receives before giving. Null when they give in a circle. */
function receiveFirst(deeds: Deed[]): Deed[] | null {
  const left = [...deeds], out: Deed[] = [];
  while (left.length) { const i = left.findIndex((d) => !left.some((x) => passes(x, d))); if (i < 0) return null; out.push(...left.splice(i, 1)); }
  return out;
}
function amounts(deeds: Deed[], holds: ReadonlyMap<Id, Frac>): Map<Id, Frac> {
  const now = new Map(holds), out = new Map<Id, Frac>();
  for (const d of deeds) { const had = now.get(d.from) ?? zero, m = mul(had, partOf(d)!); now.set(d.from, sub(had, m)); now.set(d.to, add(now.get(d.to) ?? zero, m)); out.set(d.id, m); }
  return out;
}

/** `deeds`: everyone in the group. `seen` is all that a person looks at when they check the point: the deeds, their order and what each one moves. `other`: another order is worth showing beside ours. */
export type Point = { kind: "order" | "first"; about: Id; deeds: Id[]; text: string; get: string; seen: string; other: boolean };
/** A short name for a text. A mark keeps it, so it stops counting when the text changes. */
export function stamp(s: string) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0; return h.toString(36); }

/**
 * Puts deeds of one written date in the order we follow: as typed, with a point to check when another order gives other shares.
 * One case is clear. On one exact day, when nobody who both receives and gives held a share before, giving first would move nothing. Then each person receives first.
 * `swap` takes the other order for one point, to see what that would give.
 */
export function inOrder(deeds: Deed[], holds: ReadonlyMap<Id, Frac>, name: (id: Id) => string, swap?: Id): { deeds: Deed[]; points: Point[] } {
  const out = [...deeds], points: Point[] = [];
  for (const typed of groups(deeds.filter(partOf))) {
    if (typed.length < 2) continue;
    const date = typed[0].date, had = (id: Id) => cmp(holds.get(id) ?? zero, zero) > 0;
    const received = exact(date) ? receiveFirst(typed) : null, clear = !!received && !typed.some((x) => had(x.from) && typed.some((y) => passes(y, x)));
    // Only people who hold something by then can move anything.
    const able = new Set(typed.flatMap((d) => [d.from, d.to]).filter(had));
    for (let n = -1; n !== able.size;) { n = able.size; for (const d of typed) if (able.has(d.from)) able.add(d.to); }
    const clash = (test: typeof passes) => typed.some((x) => able.has(x.from) && typed.some((y) => x !== y && test(x, y))), split = clash(rivals);
    const was = amounts(typed, holds), is = received && !split ? amounts(received, holds) : was, differ = typed.some((d) => !same(was.get(d.id)!, is.get(d.id)!));
    const about = typed.at(-1)!.id, tell = (l: Deed[]) => `${l.slice(0, 8).map((d) => `${name(d.from)} to ${name(d.to)}`).join(", then ")}${l.length > 8 ? `, and ${l.length - 8} more` : ""}`;
    const seen = (l: Deed[], m: Map<Id, Frac>) => JSON.stringify(l.map((d) => [d.id, d.date, d.from, d.to, d.part, show(m.get(d.id)!)]));
    const put = (l: Deed[]) => { const slots = typed.map((d) => deeds.indexOf(d)); l.forEach((d, i) => { out[slots[i]] = d; }); };
    if (split || (!clear && clash(passes))) {
      if (differ && about === swap) put(received!);
      points.push({ kind: "order", about, deeds: typed.map((d) => d.id), other: differ, text: `The order of the ${typed.length} deeds dated ${long(date)} decides the shares. We follow them as they were typed: ${tell(typed)}.`, get: exact(date) ? "Check the order against the recorded times or numbers. If it is wrong, remove these deeds and add them again in the right order." : "Get the full dates, or check the order against the recorded times or numbers. To correct it, remove these deeds and add them again.", seen: seen(typed, was) });
    } else if (differ) {
      if (about !== swap) put(received!);
      points.push({ kind: "first", about, deeds: typed.map((d) => d.id), other: true, text: `We follow the ${typed.length} deeds dated ${long(date)} so that each person receives before giving: ${tell(received!)}.`, get: "Check the order against the recorded times or numbers. If someone did give first, a deed or a death before that day is missing here.", seen: seen(received!, is) + seen(typed, was) });
    }
  }
  return { deeds: out, points };
}
