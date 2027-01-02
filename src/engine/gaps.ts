/** What the answer rests on, whether a paper backs it, and how much of the land hangs on it. */
import { exact, long, on } from "./dates.ts";
import { add, cmp, type Frac, zero } from "./fraction.ts";
import { noteKey } from "./kin.ts";
import { stamp } from "./order.ts";
import { dateMatters, deedDateMatters, moved, settle, totals } from "./settle.ts";
import type { Fact, File, Id, Settled } from "./types.ts";

export type Backing = {
  /** The papers behind each fact. `seen`: what was entered when the paper was linked. */
  papers: Record<Fact, { name: string; seen?: string }[]>;
  /** Facts and points a named person accepted. `seen`: what was entered then. */
  accepted: Record<Fact, { by: string; reason: string; on?: string; seen?: string }>;
};
export type Gap = {
  key: string; title: string; get: string;
  /** The part of the land that hangs on it. */
  share: Frac;
  state: "missing" | "backed" | "accepted" | "check";
  fact: Fact | null;
  /** What it rests on, as it is entered now. A paper or a mark counts only while it was given for the same. */
  seen: string;
  /** What stood behind it before the file changed: papers, or a person's mark with the key it is kept under. */
  before: { papers: string[] } | { key: Fact; by: string; on: string } | null;
};
/** What one fact rests on. "Left no will" and a deed rest on nothing that can be entered in another way. */
export function rests(file: File, fact: Fact): string {
  const [kind, id] = fact.split(":"), m = kind === "marriage" || kind === "divorce" ? file.marriages.find((x) => x.id === id) : null, b = kind === "birth" ? file.births.find((x) => x.id === id) : null;
  if (kind === "death") return file.people.find((p) => p.id === id)?.died ?? "";
  if (m) return kind === "marriage" ? m.from : m.to;
  if (b) return b.how === "unmarried" ? `${b.how} ${b.paternity}` : b.how;
  if (kind !== "family") return "";
  const sorted = (l: Id[]) => [...new Set(l)].sort().join(" "), all = `${sorted(file.births.filter((x) => x.parent === id).map((x) => x.child))}, ${sorted(file.marriages.flatMap((x) => (x.a === id ? [x.b] : x.b === id ? [x.a] : [])))}`;
  return all.length > 200 ? `long ${stamp(all)}` : all;
}
/** A point about the order of deeds of one day. */
export const dayOrder = /^note:(order|first):/;
/** The deeds that a mark on such a point was given for. */
export const markedDeeds = (key: Fact, seen = "") => [...new Set([key.split(":")[2], ...seen.split(" ").slice(1)])];
const died = (n: string, d: string) => `${n} died${d ? ` ${on(d)}` : ""}`;

/** One line for each fact, the largest share of land first. */
export function gaps(file: File, base: Settled, back: Backing): Gap[] {
  const who = new Map(file.people.map((p) => [p.id, p])), name = (id: Id) => who.get(id)?.name ?? "someone";
  const passed = new Map<Id, Frac>(), through = new Map<Fact, Frac>();
  for (const s of base.steps) {
    if (s.kind !== "deed") passed.set(s.person, add(passed.get(s.person) ?? zero, s.held));
    for (const t of s.takers) for (const f of t.path) through.set(f, add(through.get(f) ?? zero, t.share));
  }
  const out: Gap[] = [];
  /** Does a paper or a mark still count? If not, `old` is the key of a mark that did. */
  const judge = (key: Fact, seen: string, open: "missing" | "check", old?: Fact): Pick<Gap, "state" | "seen" | "before"> => {
    const papers = back.papers[key] ?? [], mark = back.accepted[key], was = mark ? key : old;
    if (papers.some((p) => p.seen === seen)) return { state: "backed", seen, before: null };
    if (mark?.seen === seen) return { state: "accepted", seen, before: null };
    if (papers.length) return { state: "check", seen, before: { papers: papers.map((p) => p.name) } };
    return { state: open, seen, before: was ? { key: was, by: back.accepted[was].by, on: back.accepted[was].on ?? "" } : null };
  };
  const add1 = (fact: Fact, title: string, get: string, share: Frac) => out.push({ key: fact, fact, title, get, share, ...judge(fact, rests(file, fact), "missing") });
  for (const fact of base.used) {
    const [kind, id] = fact.split(":") as [string, Id];
    const hung = passed.get(id) ?? through.get(`death:${id}`) ?? zero;
    if (kind === "death") { const p = who.get(id)!; add1(fact, died(p.name, p.died), "Certified death certificate. If there is none, an obituary with a grave record or a funeral home's record.", hung); }
    if (kind === "will") add1(fact, `${name(id)} left no will`, "Search of the probate court's index in the county where they lived, showing no will and no estate.", passed.get(id) ?? zero);
    if (kind === "family") { const kids = file.births.filter((b) => b.parent === id).length; add1(fact, kids ? `${name(id)} had no other children or marriages` : `${name(id)} left no children`, "Sworn statement from someone who knew the family and takes nothing, naming every marriage and child.", hung); }
    if (kind === "marriage" || kind === "divorce") {
      const m = file.marriages.find((x) => x.id === id)!;
      if (kind === "marriage") add1(fact, `${name(m.a)} and ${name(m.b)} were married`, "Marriage certificate or license, or the county's marriage index.", moved(base, settle(file, { without: fact })));
      else add1(fact, `${name(m.a)} and ${name(m.b)} divorced${m.to ? ` ${on(m.to)}` : ""}`, "Certified copy of the final divorce order.", passed.get(m.a) ?? passed.get(m.b) ?? zero);
    }
    if (kind === "birth") {
      const b = file.births.find((x) => x.id === id)!;
      if (!through.has(fact)) continue; // the branch ended before it took anything
      add1(fact, `${name(b.child)} is ${name(b.parent)}'s child`, b.how === "adopted" ? "Final adoption order." : b.how === "unmarried" && who.get(b.parent)?.sex !== "f" ? "Court finding of paternity, or proof of a marriage ceremony between the parents." : "Birth certificate naming the parent, or an obituary that names the child.", moved(base, settle(file, { without: fact })));
    }
    if (kind === "deed") { const d = file.deeds.find((x) => x.id === id)!; add1(fact, `${name(d.from)}'s deed to ${name(d.to)}, ${long(d.date)}`, "Recorded deed, with the book and page.", base.steps.find((s) => s.kind === "deed" && s.takers[0].path[0] === fact)?.held ?? zero); }
  }
  for (const d of dateMatters(file, base)) { const p = who.get(d.person)!; out.push({ key: `date:${d.person}`, fact: null, title: `The exact day ${p.name} died changes the shares`, get: `We only have ${long(p.died)}. ${exact(p.died) ? "" : "Get the death certificate and add the full date."}`, share: d.share, state: "check", seen: "", before: null }); }
  for (const { deeds, share } of deedDateMatters(file, base)) {
    const few = deeds.map((d) => `${name(d.from)} to ${name(d.to)}`), one = deeds.length === 1;
    out.push({ key: `date:${deeds.at(-1)!.id}`, fact: null, title: one ? `The exact day of ${name(deeds[0].from)}'s deed to ${name(deeds[0].to)} changes the shares` : `The exact days of ${deeds.length} deeds change the shares: ${few.slice(0, 8).join(", ")}${few.length > 8 ? ` and ${few.length - 8} more` : ""}`, get: `We only have ${long(deeds[0].date)}. Get the recorded ${one ? "deed, then remove this one and add it" : "deeds, then remove these and add them"} again with the full date.`, share, state: "check", seen: "", before: null });
  }
  const keys = new Set(base.notes.map(noteKey)), idle = Object.keys(back.accepted).filter((k) => k.startsWith("note:") && !keys.has(k));
  for (const n of base.notes) {
    // A mark on deeds of one day may be kept under another deed of that day.
    const key = noteKey(n), deeds = dayOrder.test(key) ? n.seen.split(" ").slice(1) : [], at = idle.findIndex((k) => (deeds.length ? dayOrder.test(k) && markedDeeds(k, back.accepted[k].seen).some((d) => deeds.includes(d)) : k === `note:${n.kind}:${n.about}`)), b = n.kind === "paternity" ? file.births.find((x) => x.id === n.about) : undefined;
    const twice = n.kind === "twice" ? totals(base).get(n.about) ?? zero : null;
    out.push({ key, fact: key, title: n.text, get: n.get, share: twice ?? (b && b.paternity === "unknown" ? moved(base, settle({ ...file, births: file.births.map((x) => (x.id === b.id ? { ...x, paternity: "proved" } : x)) })) : zero), ...judge(key, n.seen, "check", at < 0 || back.accepted[key] ? undefined : idle.splice(at, 1)[0]) });
  }
  const order = { check: 0, missing: 0, accepted: 1, backed: 2 };
  return out.sort((a, b) => order[a.state] - order[b.state] || cmp(b.share, a.share) || a.title.localeCompare(b.title));
}
