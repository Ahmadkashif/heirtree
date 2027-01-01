/** What the answer rests on, whether a paper backs it, and how much of the land hangs on it. */
import { exact, long, on } from "./dates.ts";
import { add, cmp, type Frac, zero } from "./fraction.ts";
import { dateMatters, deedDateMatters, moved, settle } from "./settle.ts";
import type { Fact, File, Id, Settled } from "./types.ts";

export type Backing = {
  /** Facts with at least one paper behind them. */
  papers: Record<Fact, string[]>;
  /** Facts a named person accepted without a paper. */
  accepted: Record<Fact, { by: string; reason: string }>;
};
export type Gap = {
  key: string; title: string; get: string;
  /** The part of the land that hangs on it. */
  share: Frac;
  state: "missing" | "backed" | "accepted" | "check";
  fact: Fact | null;
};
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
  const add1 = (fact: Fact, title: string, get: string, share: Frac) => out.push({ key: fact, fact, title, get, share, state: back.papers[fact]?.length ? "backed" : back.accepted[fact] ? "accepted" : "missing" });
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
  for (const d of dateMatters(file, base)) { const p = who.get(d.person)!; out.push({ key: `date:${d.person}`, fact: null, title: `The exact day ${p.name} died changes the shares`, get: `We only have ${long(p.died)}. ${exact(p.died) ? "" : "Get the death certificate and add the full date."}`, share: d.share, state: "check" }); }
  for (const { deeds, share } of deedDateMatters(file, base)) {
    const few = deeds.map((d) => `${name(d.from)} to ${name(d.to)}`), one = deeds.length === 1;
    out.push({ key: `date:${deeds.at(-1)!.id}`, fact: null, title: one ? `The exact day of ${name(deeds[0].from)}'s deed to ${name(deeds[0].to)} changes the shares` : `The exact days of ${deeds.length} deeds change the shares: ${few.slice(0, 8).join(", ")}${few.length > 8 ? ` and ${few.length - 8} more` : ""}`, get: `We only have ${long(deeds[0].date)}. Get the recorded ${one ? "deed, then remove this one and add it" : "deeds, then remove these and add them"} again with the full date.`, share, state: "check" });
  }
  for (const n of base.notes) {
    const key = `${n.kind}:${n.about}`, b = n.kind === "paternity" ? file.births.find((x) => x.id === n.about) : undefined;
    out.push({ key: `note:${key}`, fact: `note:${key}`, title: n.text, get: n.get, share: b && b.paternity === "unknown" ? moved(base, settle({ ...file, births: file.births.map((x) => (x.id === b.id ? { ...x, paternity: "proved" } : x)) })) : zero, state: back.accepted[`note:${key}`] ? "accepted" : "check" });
  }
  const order = { check: 0, missing: 0, accepted: 1, backed: 2 };
  return out.sort((a, b) => order[a.state] - order[b.state] || cmp(b.share, a.share) || a.title.localeCompare(b.title));
}
