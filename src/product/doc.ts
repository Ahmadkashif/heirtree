/** Everything in one title file, and the checks on what a browser may send. */
import { z } from "zod";
import { type Backing, type Birth, type Fact, isWhen, read, type When } from "../engine/index.ts";

const id = z.string().regex(/^[\w-]{1,40}$/);
const words = (max: number) => z.string().trim().max(max).default("");
const when = z.string().refine((s): s is When => isWhen(s), "Use a year, a month or a full date, like 1974 or 1974-03-12");
const maybe = z.union([z.literal(""), when]).default("");
const share = z.string().trim().max(24);

export const Paper = z.object({
  id, name: z.string().trim().min(1, "Name the paper").max(160),
  /** Where to find it: book and page, case number or website. */
  where: words(200), file: z.string().max(64).nullable().default(null),
  facts: z.array(z.string().max(90)).max(200).default([]),
});
export const Doc = z.object({
  name: z.string().trim().min(1, "Name the land, like Lot 14, Mill Road").max(120),
  state: z.enum(["SC", "VA"]), county: words(60), parcel: words(60), legal: words(4000), ref: words(60),
  owners: z.array(z.object({ person: id, share })).max(40).default([]),
  held: z.enum(["common", "survivorship"]).default("common"),
  people: z.array(z.object({
    id, name: z.string().trim().min(1, "Give each person a name").max(100), sex: z.enum(["f", "m", ""]).default(""), born: maybe,
    life: z.enum(["living", "dead", "unknown"]).default("unknown"), died: maybe, will: z.enum(["none", "will", "unknown"]).default("unknown"),
  })).max(400).default([]),
  marriages: z.array(z.object({ id, a: id, b: id, from: maybe, end: z.enum(["none", "divorce", "annulled"]).default("none"), to: maybe })).max(400).default([]),
  births: z.array(z.object({ id, child: id, parent: id, how: z.enum(["married", "unmarried", "adopted"]).default("married"), paternity: z.enum(["proved", "unknown", "no"]).default("unknown") })).max(1200).default([]),
  rulings: z.array(z.object({ id, death: id, shares: z.array(z.object({ person: id, share })).max(100), reason: z.string().trim().min(1, "Say why").max(1000), by: z.string().trim().min(1, "Say who decided").max(100) })).max(100).default([]),
  deeds: z.array(z.object({ id, date: when, from: id, to: id, part: z.string().trim().max(24), note: words(200) })).max(200).default([]),
  papers: z.array(Paper).max(500).default([]),
  /** Facts a named person took on trust, with the reason. */
  accepted: z.record(z.string().max(120), z.object({ by: z.string().trim().min(1, "Say who accepts it").max(100), reason: z.string().trim().min(1, "Say why").max(500), on: z.string().max(10).default("") })).default({}),
  /** The person who will swear the affidavit. */
  affiant: z.object({ name: words(100), place: words(120), years: words(20), how: words(300) }).default({ name: "", place: "", years: "", how: "" }),
  notes: words(4000),
});
export type Doc = z.infer<typeof Doc>;
export type Paper = z.infer<typeof Paper>;
export type Person = Doc["people"][number];

export const NewTitle = z.object({ name: Doc.shape.name, state: Doc.shape.state, county: Doc.shape.county, owner: z.string().trim().min(1, "Name the owner on the last deed").max(100), died: maybe });

export const factKinds = ["death", "will", "family", "marriage", "divorce", "birth", "deed", "note"];
/** Takes out anything that points at a person, marriage or deed that is gone, and any parent who would be their own descendant. */
export function tidy(d: Doc): Doc {
  const once = <T extends { id: string }>(l: T[]) => { const s = new Set<string>(); return l.filter((x) => !s.has(x.id) && s.add(x.id)); };
  const people = once(d.people), has = new Set(people.map((p) => p.id));
  const marriages = once(d.marriages).filter((m) => has.has(m.a) && has.has(m.b) && m.a !== m.b);
  const up = new Map<string, string[]>(), births: Birth[] = [];
  const above = (id: string, target: string): boolean => { const seen = new Set<string>(), todo = [id]; while (todo.length) { const x = todo.pop()!; if (x === target) return true; if (seen.has(x)) continue; seen.add(x); todo.push(...(up.get(x) ?? [])); } return false; };
  for (const b of once(d.births)) {
    if (!has.has(b.child) || !has.has(b.parent) || (up.get(b.child) ?? []).includes(b.parent) || above(b.parent, b.child)) continue;
    births.push(b); up.set(b.child, [...(up.get(b.child) ?? []), b.parent]);
  }
  const deeds = once(d.deeds).filter((x) => has.has(x.from) && has.has(x.to) && x.from !== x.to);
  const live = new Set<Fact>([...people.flatMap((p) => ["death", "will", "family"].map((k) => `${k}:${p.id}`)), ...marriages.flatMap((m) => [`marriage:${m.id}`, `divorce:${m.id}`]), ...births.map((b) => `birth:${b.id}`), ...deeds.map((x) => `deed:${x.id}`)]);
  const owners = d.owners.filter((o, i) => has.has(o.person) && d.owners.findIndex((x) => x.person === o.person) === i);
  return {
    ...d, people, marriages, births, deeds, owners,
    rulings: once(d.rulings).filter((r) => has.has(r.death)).map((r) => ({ ...r, shares: r.shares.filter((s) => has.has(s.person)) })),
    papers: once(d.papers).map((p) => ({ ...p, facts: [...new Set(p.facts)].filter((f) => live.has(f)) })),
    accepted: Object.fromEntries(Object.entries(d.accepted).filter(([f]) => live.has(f) || (f.startsWith("note:") && [...has, ...marriages.map((m) => m.id), ...births.map((b) => b.id), ...deeds.map((x) => x.id)].includes(f.split(":").at(-1)!)))),
  };
}
export const readDoc = (given: unknown): Doc => tidy(Doc.parse(given));
export const nameOf = (d: Pick<Doc, "people">, id: string) => d.people.find((p) => p.id === id)?.name ?? "someone";
export function backing(d: Doc): Backing {
  const papers: Record<string, string[]> = {};
  for (const p of d.papers) for (const f of p.facts) (papers[f] ??= []).push(p.name);
  return { papers, accepted: d.accepted };
}
/** A share a person typed, or null when it is not a fraction above 0 and up to the whole. */
export const goodShare = (s: string) => { const f = read(s); return f && f.n > 0n && f.n <= f.d ? f : null; };
