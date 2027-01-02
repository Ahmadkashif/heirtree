/** Land held with right of survivorship: what a divorce or a deed by one owner does to that right. Where we have not read the rule, the share stops for an attorney. */
import { long, on, range } from "./dates.ts";
import { cmp, type Frac, sub, zero } from "./fraction.ts";
import { joined } from "./kin.ts";
import { firstDay, type SourceId, states } from "./rules.ts";
import type { Deed, File, Id, Marriage, Note, Person } from "./types.ts";

type Doubt = { why: string; need: string; about: Id; other: Id; seen: string; /** Shown as a point to check even before anyone dies. */ flag: boolean };
export class Joint {
  members: Set<Id>; doubts = new Map<string, Doubt>(); notes: Note[] = [];
  /** How the right ended, for the words of a later death. */
  ended = new Map<Id, { text: string; cites: SourceId[]; fact?: string }>();
  file: File; people: Map<Id, Person>; holds: Map<Id, Frac>;
  private gifts = new Map<Id, Map<Id, Frac>>();
  constructor(file: File, people: Map<Id, Person>, holds: Map<Id, Frac>, members: Id[]) {
    this.file = file; this.people = people; this.holds = holds; this.members = new Set(members);
    for (const m of this.couples()) if (m.end === "annulled") this.unsure(m, `The marriage of ${this.pair(m)} was annulled. We have not found ${this.state}'s rule on what that does to a right of survivorship.`, this.ask(m));
      else if (!m.to) this.unsure(m, `${this.pair(m)} held the land with right of survivorship and divorced, but we don't know when.`, "Add the date of the divorce.");
  }
  private get state() { return states[this.file.state].name; }
  private name = (id: Id) => this.people.get(id)?.name ?? "someone";
  private pair = (m: Marriage) => `${this.name(m.a)} and ${this.name(m.b)}`;
  private has = (id: Id) => cmp(this.holds.get(id) ?? zero, zero) > 0;
  private ask = (m: Marriage) => `Ask an attorney who takes, and record the answer for the one of ${this.pair(m)} who died.`;
  /** The others who still hold a share with this right. */
  others = (id: Id) => [...this.members].filter((x) => x !== id && this.has(x));
  couples = () => this.file.marriages.filter((m) => m.end !== "none" && this.members.has(m.a) && this.members.has(m.b));
  private unsure(m: Marriage, why: string, need: string) { this.doubts.set(`marriage:${m.id}`, { why, need, about: m.a, other: m.b, seen: `${m.end} ${m.to}`, flag: false }); }
  private end(text: string, cites: SourceId[], fact?: string) { for (const id of this.members) this.ended.set(id, { text, cites, fact }); this.members.clear(); this.doubts.clear(); }

  divorce(m: Marriage) {
    if (!this.members.has(m.a) || !this.members.has(m.b) || !this.has(m.a) || !this.has(m.b)) return;
    const r = range(m.to), from = firstDay.divorce[this.file.state], first = range(from).lo, both = this.pair(m), sc = this.file.state === "SC";
    const close = [m.a, m.b].map((id) => this.people.get(id)!).find((p) => p.life === "dead" && p.died && range(p.died).lo <= r.hi && r.lo <= range(p.died).hi);
    if (close) return this.unsure(m, `${both} divorced ${on(m.to)} and ${close.name} died ${on(close.died)}, so we can't tell which came first. The divorce may have ended their right of survivorship.`, "Add the full date of the divorce and of the death. If both are right, ask an attorney and record the answer.");
    if (this.members.size > 2) return this.unsure(m, `${both} divorced ${on(m.to)}, and a third person held the land with them. We have not found ${this.state}'s rule on what is left of the right of survivorship then.`, this.ask(m));
    if (r.lo < first) return this.unsure(m, `${both} divorced ${on(m.to)}. We have only read ${this.state}'s rule on divorce and the right of survivorship for divorces from ${long(from)} on.`, this.ask(m));
    this.notes.push({ kind: "severed", about: m.a, other: m.b, seen: `${this.file.state} ${m.to}`, text: `${both} held the land with right of survivorship and divorced ${on(m.to)}. In ${this.state} the divorce ends that right, so each has a separate share${sc ? ", unless the court's order says otherwise" : ""}.`, get: "Read the divorce order, and any settlement in it, for what it says about this land. If the deed to both is newer than the divorce, ask an attorney." });
    this.end(`${both} had held with right of survivorship until their divorce ${on(m.to)}, so the share passes to heirs.`, sc ? ["sc2740", "sc2000"] : ["va111"], `divorce:${m.id}`);
  }
  /** Called after the shares have moved. `others`: who held with the giver before that. */
  deed(d: Deed, moved: Frac, others: Id[]) {
    if (!this.members.has(d.from) || !others.length) return;
    const sc = this.file.state === "SC", key = `from:${d.from}`, from = this.name(d.from), to = this.name(d.to), all = !this.has(d.from), known = sc && range(d.date).lo >= range(firstDay.deed).lo;
    const doubt = (k: string, what: string) => this.doubts.set(k, { why: `${what} We have not found ${this.state}'s rule on what is left of the right of survivorship after that.`, need: `Ask an attorney who holds the shares of ${joined([...new Set([d.from, d.to, ...others])].map(this.name))}, and record the answer for the one who died.`, about: d.from, other: d.to, seen: `${this.file.state} ${d.date} ${d.part}`, flag: true });
    if (!others.includes(d.to)) { doubt(`deed:${d.id}`, `${from} held the land with right of survivorship and deeded ${all ? "the whole share" : `${d.part} of the share`} to ${to} on a deed dated ${long(d.date)}.`); return; }
    if (others.length === 1) {
      if (!all) { doubt(key, `${from} deeded only a part of the share to ${to}, the other owner with right of survivorship.`); return; }
      if (this.doubts.size > (this.doubts.has(key) ? 1 : 0)) return;
      if (!known) this.notes.push({ kind: "joint", about: d.from, other: d.to, seen: `${this.file.state} ${d.date}`, text: `${from} deeded the whole share to ${to}, the only other owner with right of survivorship. We take it that ${to} then owned all of it alone${sc ? `. The South Carolina rule we read starts on ${long(firstDay.deed)}` : ", but found no official Virginia page that says so"}.`, get: "Have an attorney confirm this step." });
      this.end(`${from} had deeded the whole share to ${to}, which ended the right of survivorship.`, known ? ["sc2740", "sc2000"] : []);
      return;
    }
    const got = this.gifts.get(d.from) ?? new Map<Id, Frac>(); this.gifts.set(d.from, got.set(d.to, moved));
    const even = known && all && got.size === others.length && others.every((id) => got.has(id) && cmp(sub(got.get(id)!, moved), zero) === 0);
    if (even) { this.doubts.delete(key); this.members.delete(d.from); } else doubt(key, `${from} deeded ${all ? "the whole share" : "a part of the share"} to ${joined([...got.keys()].map(this.name))}, while ${joined(others.map(this.name))} held with the same right of survivorship.`);
  }
  /** The first thing that keeps us from saying who takes at a death. */
  get doubt(): Doubt | undefined { return [...this.doubts.values()][0]; }
  flags = (): Note[] => [...this.notes, ...[...this.doubts.values()].filter((x) => x.flag).map((x): Note => ({ kind: "joint", about: x.about, other: x.other, text: x.why, get: x.need, seen: x.seen }))];
}
