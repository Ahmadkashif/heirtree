/** Entries that no real family has: questions for a person, never an answer. */
import { long, on, range } from "./dates.ts";
import type { File, Id, Note, Person } from "./types.ts";

const YEAR = 365.25, OLDEST = 115, YOUNGEST = 12;
const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** `today` in days since 1970. */
export function odd(file: File, today: number): Note[] {
  const who = new Map(file.people.map((p) => [p.id, p])), told = new Map<Id, { text: string[]; seen: string[] }>(), out: Note[] = [];
  const say = (id: Id, text: string, seen: string) => { const t = told.get(id) ?? { text: [], seen: [] }; t.text.push(text); t.seen.push(seen); told.set(id, t); };
  const lo = (w: string) => range(w).lo, hi = (w: string) => range(w).hi;
  for (const p of file.people) {
    if (!p.born) continue;
    if (lo(p.born) > today) say(p.id, `${p.name} is entered as born ${on(p.born)}, which has not come yet.`, p.born);
    else if (p.life === "dead" && p.died) {
      if (hi(p.died) < lo(p.born)) say(p.id, `${p.name} is entered as dead ${on(p.died)}, before being born ${on(p.born)}.`, `${p.born} ${p.died}`);
      else if (lo(p.died) - hi(p.born) >= OLDEST * YEAR) say(p.id, `${p.name} would have reached ${Math.floor((lo(p.died) - hi(p.born)) / YEAR)} years.`, `${p.born} ${p.died}`);
    } else if (p.life !== "dead" && today - hi(p.born) >= OLDEST * YEAR) say(p.id, `${p.name}, born ${on(p.born)}, would be ${Math.floor((today - hi(p.born)) / YEAR)} years old now and is not marked as dead.`, `${p.born} ${p.life}`);
  }
  const under = new Map<Id, Person[]>();
  for (const b of file.births) {
    const c = who.get(b.child), p = who.get(b.parent); if (!c || !p) continue;
    const l = under.get(p.id) ?? []; if (!l.includes(c)) l.push(c); under.set(p.id, l);
    if (!c.born) continue;
    if (p.born && hi(c.born) - lo(p.born) < (b.how === "adopted" ? 0 : YOUNGEST * YEAR)) say(c.id, `${c.name}, born ${on(c.born)}, is entered as a child of ${p.name}, born ${on(p.born)}.`, `${c.born} ${p.id} ${p.born}`);
    // A child may be born after the father's death, but not after the mother's.
    if (b.how !== "adopted" && p.life === "dead" && p.died && lo(c.born) > hi(p.died) + (p.sex === "f" ? 0 : 304)) say(c.id, `${c.name}, born ${on(c.born)}, is entered as a child of ${p.name}, who died ${on(p.died)}.`, `${c.born} ${p.id} ${p.died}`);
  }
  for (const m of file.marriages) {
    const a = who.get(m.a), b = who.get(m.b); if (!a || !b) continue;
    if (m.from && m.to && hi(m.to) < lo(m.from)) say(a.id, `${a.name} and ${b.name} are entered as married ${on(m.from)}, but the marriage ended ${on(m.to)}.`, `${m.from} ${m.to}`);
    if (m.from && lo(m.from) > today || m.to && lo(m.to) > today) say(a.id, `The marriage of ${a.name} and ${b.name} has a date that has not come yet.`, `${m.from} ${m.to}`);
    for (const p of [a, b]) {
      if (m.from && p.life === "dead" && p.died && lo(m.from) > hi(p.died)) say(p.id, `${p.name} is entered as married ${on(m.from)}, after dying ${on(p.died)}.`, `${m.from} ${p.died}`);
      if (m.from && p.born && hi(m.from) - lo(p.born) < YOUNGEST * YEAR) say(p.id, `${p.name}, born ${on(p.born)}, is entered as married ${on(m.from)}.`, `${m.from} ${p.born}`);
    }
  }
  for (const d of file.deeds) if (lo(d.date) > today) say(d.from, `A deed by ${who.get(d.from)?.name ?? "someone"} is dated ${long(d.date)}, which has not come yet.`, d.date);
  for (const [about, t] of told) out.push({ kind: "odd", about, text: t.text.join(" "), get: "Check the dates on the papers and correct the wrong one.", seen: t.seen.join(" ") });
  // The same name twice among one parent's children.
  const pairs = new Set<string>();
  for (const [parent, kids] of under) {
    const first = new Map<string, Person[]>();
    for (const c of kids) {
      const key = plain(c.name), same = first.get(key) ?? [], twin = key ? same.find((x) => !x.born || !c.born || (lo(x.born) <= hi(c.born) && lo(c.born) <= hi(x.born))) : undefined;
      first.set(key, [...same, c]);
      if (!twin || pairs.has(`${twin.id} ${c.id}`)) continue;
      pairs.add(`${twin.id} ${c.id}`);
      out.push({ kind: "twice", about: c.id, other: twin.id, text: `${c.name} is entered twice as a child of ${who.get(parent)!.name}, and each entry counts as a person of its own.`, get: "If this is one person, remove one entry. If there were two, add the day each was born, or mark this as checked.", seen: `${[twin, c].map((x) => x.born || "?").join(" ")}` });
    }
  }
  return out;
}
