/** Who is alive, who is whose child, and how one share divides down a family. All for one death, under one version of the law. */
import { day, exact, iso, long, middle, on, range } from "./dates.ts";
import { add, type Frac, frac, mul, zero } from "./fraction.ts";
import { firstDay, outlive, type SourceId, type Version } from "./rules.ts";
import type { Birth, Fact, File, Id, Marriage, Note, Person, Taker } from "./types.ts";

/** The rules can't finish this death. `need` says what a person must add or decide. */
export class Stuck extends Error { need: string; constructor(why: string, need: string) { super(why); this.need = need; } }
export type Stock = { id: Id; weight: number; path: Fact[] };
/** "stirpes": divide at the children and keep to the branches. "nearest": divide where someone is alive, at every level (South Carolina). "first": the same, but only for the first division (Virginia). */
export type Mode = "stirpes" | "nearest" | "first";

/** The name a mark for this point is kept under. */
export const noteKey = (n: Pick<Note, "kind" | "about" | "other">) => `note:${n.kind}:${(n.kind === "blood" ? [n.about, n.other!].sort() : n.other ? [n.about, n.other] : [n.about]).join(":")}`;
/** The chosen day for each death that is only known by its month or year. */
export type Dates = Map<Id, number>;
export const joined = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l.at(-1)}`);
export const dayOf = (p: Person, dates?: Dates) => (p.died ? dates?.get(p.id) ?? middle(p.died) : null);

/** Births by parent and by child, each pair once, made the first time a list is used. */
const indexes = new WeakMap<Birth[], { down: Map<Id, Birth[]>; up: Map<Id, Birth[]>; all: Map<Id, Birth[]> }>();
function indexOf(births: Birth[]) {
  let x = indexes.get(births); if (x) return x;
  x = { down: new Map(), up: new Map(), all: new Map() }; const seen = new Set<string>(), put = (m: Map<Id, Birth[]>, k: Id, b: Birth) => { const l = m.get(k); if (l) l.push(b); else m.set(k, [b]); };
  for (const b of births) { put(x.all, b.child, b); const pair = `${b.child}<${b.parent}`; if (seen.has(pair)) continue; seen.add(pair); put(x.down, b.parent, b); put(x.up, b.child, b); }
  indexes.set(births, x); return x;
}
export class Kin {
  file: File; dead: Person; at: number; version: Version; people: Map<Id, Person>; dates?: Dates;
  used = new Set<Fact>(); notes: Note[] = [];
  /** Set for the second try, when the five-day rule would leave the land to the state. */
  noWait = false;
  /** Why a child does or does not count, for the words of this death, and where that is written. */
  why = new Set<string>(); cites = new Set<SourceId>();
  constructor(file: File, dead: Person, at: number, version: Version, people: Map<Id, Person>, dates?: Dates) { this.file = file; this.dead = dead; this.at = at; this.version = version; this.people = people; this.dates = dates; }
  name = (id: Id) => this.people.get(id)?.name ?? "someone";
  /** `seen`: what the point rests on. A mark stops counting when it changes. Names are left out, so a corrected name changes nothing. */
  note(kind: string, about: Id, text: string, get: string, seen: string, other?: Id) { const n: Note = { kind, about, other, text, get, seen }, key = noteKey(n); if (!this.notes.some((x) => noteKey(x) === key)) this.notes.push(n); }

  /** Did this person outlive the one who died, in the way the law of that day asks? */
  alive(id: Id): boolean {
    const p = this.people.get(id)!;
    if (p.life !== "dead") { if (p.life === "unknown") this.note("alive", id, `Nobody has said whether ${p.name} is alive. We count them as living.`, `Ask the family, or look for a death record for ${p.name}.`, ""); return true; }
    this.used.add(`death:${id}`);
    if (!p.died) throw new Stuck(`We don't know when ${p.name} died, so we can't tell whether ${p.name} outlived ${this.dead.name}.`, `Add the date ${p.name} died. A year is enough to start.`);
    const gap = dayOf(p, this.dates)! - this.at, wait = this.noWait ? 0 : outlive(this.version.state, this.at);
    const sure = exact(p.died) && exact(this.dead.died);
    if (gap === 0 && (!sure || !wait)) throw new Stuck(`${p.name} and ${this.dead.name} both died ${on(sure ? p.died : p.died.length > this.dead.died.length ? this.dead.died : p.died)}, so we can't tell who died first.`, `Add fuller dates, or record an attorney's answer for ${this.dead.name}.`);
    if (sure && wait && gap >= 0 && gap <= wait) {
      if (gap < wait) { this.note("hours", id, `${p.name} died ${gap === 0 ? "the same day as" : `${gap} day${gap === 1 ? "" : "s"} after`} ${this.dead.name}. The law asks an heir to outlive by 120 hours, so ${p.name} is counted as having died first.`, "Get both death certificates, with the times.", `${p.died} ${this.dead.died}`, this.dead.id); return false; }
      this.note("hours", id, `${p.name} died 5 days after ${this.dead.name}. The law asks for 120 hours, so the time of day decides. We count ${p.name} as having outlived.`, "Get both death certificates, with the times.", `${p.died} ${this.dead.died}`, this.dead.id);
    }
    return gap > 0;
  }

  /** Does the law of that day treat this as a parent and child? */
  counts(b: Birth): boolean {
    const sc = this.version.state === "SC", child = this.name(b.child), parent = this.people.get(b.parent)!;
    const own = indexOf(this.file.births).all.get(b.child) ?? [], away = own.filter((x) => x.how === "adopted" && x.parent !== b.parent);
    if (b.how === "adopted") {
      if (iso(this.at) < (sc ? "1987-07-01" : "1942-07-01")) this.note("adoption", b.child, `${child} was adopted, and the law on the day ${this.dead.name} died had its own rule for adopted children. We count ${child} as a child of ${parent.name}.`, "Get the adoption decree, and have an attorney check the rule for its date.", `${this.version.state} ${this.dead.died} ${own.filter((x) => x.how === "adopted").map((x) => x.parent).sort().join(" ")}`, this.dead.id);
      return true;
    }
    if (away.length && !own.some((x) => x.parent === b.parent && x.how === "adopted") && !away.some((x) => this.wed(b.parent, x.parent).length) && !this.keeps(b, own, away)) return false;
    if (b.how === "unmarried" && parent.sex !== "f") {
      const last = sc ? "1977-04-26" : "1978-06-30";
      if (iso(this.at) <= last) { this.note("paternity", b.id, `${child}'s parents were not married. For deaths up to ${long(last)}, ${sc ? "South Carolina" : "Virginia"} let such a child inherit through the mother only.`, `Check whether ${parent.name} and ${child}'s mother ever married, even after the birth.`, `${this.version.state} law`); return false; }
      if (b.paternity !== "proved") { if (b.paternity === "unknown") this.note("paternity", b.id, `${child}'s parents were not married, and nothing yet proves ${parent.name} is the father. ${child} is left out until it is proved.`, sc ? "Look for a marriage ceremony, even a void one, or a court finding of paternity begun in time." : "Look for a marriage ceremony, even a void one, or clear and convincing proof of paternity. Virginia also asks for an affidavit and a court case within one year of the father's death, unless there is a birth record he gave the facts for, his own sworn statement or an earlier judgment.", `${this.version.state} proof`); return false; }
      if (parent.life === "dead" && (!parent.died || dayOf(parent, this.dates)! <= this.at) && (!sc || iso(this.at) >= "1987-07-01")) this.note("claim", b.child, sc
        ? `${child}'s parents were not married, and ${parent.name} is marked as proved to be the father. South Carolina asks that the court case to prove it began before ${parent.name} died or soon after. Today that is within eight months, or within six months after the court named someone to settle the estate.`
        : `${child}'s parents were not married, and ${parent.name} is marked as proved to be the father. Virginia asks for an affidavit at the court clerk and a court case, both within one year of ${parent.name}'s death.`,
        sc ? "Check the date the case began. The limit does not matter if the parents went through a marriage ceremony, even a void one. If the case began late, ask an attorney."
          : `Check both dates. The limit does not apply if ${parent.name} gave the facts for the birth record, admitted it in court or in writing under oath, or a court had already decided it. If the year had passed, ask an attorney.`, `${this.version.state} ${parent.died}`, b.parent);
    }
    return true;
  }
  private wed = (a: Id, b: Id) => this.file.marriages.filter((m) => m.end !== "annulled" && ((m.a === a && m.b === b) || (m.a === b && m.b === a)));
  /** A child adopted by someone else: is the tie to this parent of birth still there? */
  private keeps(b: Birth, own: Birth[], away: Birth[]): boolean {
    const sc = this.version.state === "SC", child = this.name(b.child), parent = this.name(b.parent), others = own.filter((x) => x.how !== "adopted" && x.parent !== b.parent), by = joined(away.map((x) => this.name(x.parent)));
    // One who married the other parent of birth, such as a stepfather.
    const step = away.flatMap((x) => others.flatMap((o) => this.wed(o.parent, x.parent).map((m) => ({ m, of: o.parent })))), seen = `${this.version.state} ${away.map((x) => x.parent).sort().join(" ")} ${step.map((x) => `${x.of} ${x.m.from}`).sort().join(" ")}`.trim();
    const order = `Get the final adoption order and check its date. If ${this.dead.name} died before that date, ${child} may still count: ask an attorney and record the answer.`;
    if (step.length && step.every((x) => x.m.from && range(x.m.from).lo > this.at)) {
      this.why.add(`${child} was adopted by ${by}, but only after ${this.dead.name} died, so ${child} still counts as ${parent}'s child here.`);
      this.note("adopted", b.child, `${child} was adopted by ${by}. ${this.name(step[0].of)} married ${by} after ${this.dead.name} died, so we take it that the adoption came later and count ${child} as ${parent}'s child.`, "Get the final adoption order and check its date.", `${seen} later`, b.parent);
      return true;
    }
    if (sc && iso(this.at) < "1987-07-01") throw new Stuck(`${child} was adopted by ${by}. We have not found South Carolina's rule for this date on what an adopted child takes from the family of birth.`, `Record an attorney's answer for ${this.dead.name}.`);
    if (!sc && step.length) {
      if (iso(this.at) < firstDay.adoptedVA) throw new Stuck(`${child} was adopted by ${by}, who married ${child}'s other parent. We have not read Virginia's rule for a death before ${long(firstDay.adoptedVA)} on what such a child takes from ${parent}.`, `Record an attorney's answer for ${this.dead.name}.`);
      this.why.add(`${child} was adopted by ${by}, the husband or wife of ${child}'s other parent. In Virginia that leaves the tie to ${parent} as it was, so ${child} still counts.`); this.cites.add("va102").add("va1994");
      return true;
    }
    if (!sc && away.length === 1 && !others.length) throw new Stuck(`${child} was adopted by ${by}. If ${by} was the husband or wife of ${child}'s other parent, ${child} still takes through ${parent} in Virginia. If not, ${child} does not.`, `Add ${child}'s other parent, and the marriage to ${by} if there was one.`);
    this.why.add(`${child} was adopted by ${by}, so in ${sc ? "South Carolina" : "Virginia"} ${child} no longer counts as ${parent}'s child.`); if (!sc) this.cites.add("va102");
    this.note("adopted", b.child, `${child} was adopted by ${by}. In ${sc ? "South Carolina" : "Virginia"} that ends the tie to ${parent}, so ${child} takes nothing through ${parent}.${sc ? "" : ` It would stay if ${by} had married ${child}'s other parent, and no such marriage is entered.`}`, order, seen, b.parent);
    return false;
  }
  births = (parent: Id) => indexOf(this.file.births).down.get(parent) ?? [];
  /** Born too late to count. A child already on the way counts when born within ten months. */
  late(id: Id, issue: boolean) {
    const born = this.people.get(id)!.born; if (!born) return false;
    const b = exact(born) ? day(born) : middle(born);
    if (b <= this.at) return false;
    if (b > this.at + 304) return true;
    const ok = issue || this.version.state === "VA";
    this.note("afterborn", id, `${this.name(id)} was born after ${this.dead.name} died. ${ok ? "We count a child who was already on the way." : "Only the dead person's own descendants may be born later, so they are left out."}`, "Get the birth certificate.", `${born} ${this.dead.died} ${ok ? "in" : "out"}`, this.dead.id);
    return !ok;
  }
  children(parent: Id, path: Fact[], weight = 1, issue = true): Stock[] {
    this.used.add(`family:${parent}`);
    return this.births(parent).filter((b) => b.child !== this.dead.id && !this.late(b.child, issue) && this.counts(b)).map((b) => ({ id: b.child, weight, path: [...path, `birth:${b.id}`] }));
  }
  parents(child: Id, path: Fact[] = []): Stock[] {
    return (indexOf(this.file.births).up.get(child) ?? []).filter((b) => this.counts(b)).map((b) => {
      if (b.how === "unmarried" && this.people.get(b.parent)!.sex !== "f") this.note("father", b.id, `${this.name(b.parent)} was not married to ${this.name(child)}'s mother. The father's side takes only if he openly treated ${this.name(child)} as his child and did not refuse support.`, "Get a statement from someone who knew them.", b.how);
      return { id: b.parent, weight: 1, path: [...path, `birth:${b.id}`] };
    });
  }
  /** Is anyone alive in this branch? `deep` stops after that many generations. */
  live(s: Stock, issue = true, deep = 99): boolean { return this.alive(s.id) || (deep > 0 && this.children(s.id, s.path, 1, issue).some((c) => this.live(c, issue, deep - 1))); }

  /** Divides a share among branches. */
  divide(stocks: Stock[], share: Frac, mode: Mode, { issue = true, deep = 99 }: { issue?: boolean; deep?: number } = {}): Taker[] {
    let level = stocks.filter((s) => this.live(s, issue, deep));
    if (!level.length) return [];
    if (mode !== "stirpes") while (!level.some((s) => this.alive(s.id))) level = level.flatMap((s) => this.children(s.id, [...s.path, `death:${s.id}`], s.weight, issue)).filter((s) => this.live(s, issue, deep));
    const total = level.reduce((n, s) => n + s.weight, 0);
    return level.flatMap((s): Taker[] => {
      const part = mul(share, frac(s.weight, total));
      return this.alive(s.id) ? [{ person: s.id, share: part, as: "", path: s.path }] : this.divide(this.children(s.id, [...s.path, `death:${s.id}`], 1, issue), part, mode === "first" ? "stirpes" : mode, { issue, deep: deep - 1 });
    });
  }

  spouse(): { id: Id; marriage: Marriage } | null {
    const all = this.file.marriages.filter((m) => m.a === this.dead.id || m.b === this.dead.id).flatMap((m) => {
      const id = m.a === this.dead.id ? m.b : m.a;
      if (m.end === "annulled" || (m.from && middle(m.from) > this.at)) return [];
      if (m.end === "divorce") {
        if (!m.to) throw new Stuck(`${this.dead.name} and ${this.name(id)} divorced, but we don't know when.`, "Add the date of the divorce. A year is enough to start.");
        if (middle(m.to) <= this.at) { this.used.add(`divorce:${m.id}`); return []; }
      }
      return this.alive(id) ? [{ id, marriage: m }] : [];
    });
    if (all.length > 1) throw new Stuck(`${this.dead.name} seems to have been married to ${all.map((x) => this.name(x.id)).join(" and ")} at the same time.`, "Add the date that ended the earlier marriage.");
    return all[0] ?? null;
  }
  /** Whole blood, half blood, or not known because a parent was not entered. */
  blood(a: Id, b: Id): "whole" | "half" {
    const pa = this.parents(a).map((x) => x.id), pb = this.parents(b).map((x) => x.id), both = pa.filter((x) => pb.includes(x)).length;
    if (both >= 2) return "whole";
    if (pa.length >= 2 && pb.length >= 2) return "half";
    this.note("blood", b, `Only one parent is entered for ${pa.length < 2 ? this.name(a) : this.name(b)}, so we can't tell a half brother or sister from a whole one. We count ${this.name(b)} as a whole brother or sister of ${this.name(a)}.`, "Add the other parent.", [[a, pa], [b, pb]].map(([x, l]) => `${x}:${[...l].sort()}`).sort().join(" "), a);
    return "whole";
  }
  siblings(of: Id, path: Fact[] = []): (Stock & { blood: "whole" | "half" })[] {
    const out: (Stock & { blood: "whole" | "half" })[] = [];
    for (const p of this.parents(of, path)) for (const c of this.children(p.id, p.path, 1, false)) if (c.id !== of && !out.some((x) => x.id === c.id)) out.push({ ...c, blood: this.blood(of, c.id) });
    return out;
  }
}
/** Someone reached by two lines of the family needs a person to decide. */
export function merge(takers: Taker[], name: (id: Id) => string): Taker[] {
  const seen = new Map<Id, Taker>();
  for (const t of takers) { if (seen.has(t.person)) throw new Stuck(`${name(t.person)} is related in two ways.`, "Record an attorney's answer for this death."); seen.set(t.person, t); }
  return [...seen.values()].filter((t) => add(t.share, zero).n > 0n);
}
