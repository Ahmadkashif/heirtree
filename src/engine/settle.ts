/** Follows one piece of land through every death and deed, in the order they happened. */
import { day, exact, iso, long, middle, on as on_, range } from "./dates.ts";
import { add, cmp, type Frac, mul, one, read, same, show, sub, sum, zero } from "./fraction.ts";
import { descend, scale } from "./descend.ts";
import { Joint } from "./joint.ts";
import { type Dates, dayOf, Kin, noteKey, Stuck } from "./kin.ts";
import { odd } from "./odd.ts";
import { groups, inOrder, partOf, type Point, stamp } from "./order.ts";
import { spanOf, states, versionFor, versions } from "./rules.ts";
import type { Deed, Fact, File, Id, LifeEstate, Note, Open, Settled, Step } from "./types.ts";

const deedDay = (d: Deed) => (exact(d.date) ? day(d.date) : middle(d.date));
/** `law: "today"` uses the newest rule for every death. That is wrong, and is here to measure how wrong. */
/** `swap` takes the other order for the deeds of one point to check. */
/** `on` is the day it is for the reader, such as "2027-01-14". It only matters for who may still be a child. */
export function settle(given: File, { dates, without, law, on, swap, deedDays }: { dates?: Dates; without?: Fact; law?: "today"; on?: string; swap?: Id; /** Another day for a deed known only by its month or year. */ deedDays?: ReadonlyMap<Id, number> } = {}): Settled {
  const file: File = without ? { ...given, marriages: given.marriages.filter((m) => `marriage:${m.id}` !== without), births: given.births.filter((b) => `birth:${b.id}` !== without) } : given;
  const people = new Map(file.people.map((p) => [p.id, p])), name = (id: Id) => people.get(id)?.name ?? "someone";
  const holds = new Map<Id, Frac>(), fromParent = new Set<Id>(), used = new Set<Fact>(), notes: Note[] = [], open: Open[] = [], life: LifeEstate[] = [], steps: Step[] = [], trouble: string[] = [], points: Point[] = [];
  const give = (id: Id, f: Frac) => holds.set(id, add(holds.get(id) ?? zero, f));
  const owners = file.owners.filter((o) => people.has(o.person) && read(o.share));
  for (const o of owners) give(o.person, read(o.share)!);
  const start = sum([...holds.values()]);
  if (cmp(start, one) > 0) trouble.push(`The record owners' shares add up to ${show(start)}. They can't come to more than the whole.`);
  const joint = new Joint(file, people, holds, file.held === "survivorship" && owners.length > 1 ? owners.map((o) => o.person) : []);
  const today = day(on ?? new Date().toISOString().slice(0, 10));

  const events = [
    ...joint.couples().filter((m) => m.end === "divorce" && m.to).map((m) => ({ at: middle(m.to), deed: null, dead: null, split: m, order: -1 })),
    ...file.deeds.map((d) => ({ at: deedDays?.get(d.id) ?? deedDay(d), deed: d, dead: null, split: null, order: 0 })),
    ...file.people.filter((p) => p.life === "dead" && p.died).map((p) => ({ at: dayOf(p, dates)!, deed: null, dead: p, split: null, order: 1 })),
  ].sort((a, b) => a.at - b.at || a.order - b.order);

  for (const [i, e] of events.entries()) {
    if (e.split) { joint.divorce(e.split); continue; }
    if (e.deed) {
      // The first deed of a day: put those with the same written date in order.
      if (!events[i - 1]?.deed || events[i - 1].at !== e.at) {
        const day = events.slice(i).filter((x) => x.deed && x.at === e.at);
        for (const date of new Set(day.map((x) => x.deed!.date))) {
          const these = day.filter((x) => x.deed!.date === date), put = these.length > 1 ? inOrder(these.map((x) => x.deed!), holds, name, swap) : null;
          if (put) { these.forEach((x, k) => { x.deed = put.deeds[k]; }); points.push(...put.points); }
        }
      }
      const d = e.deed, had = holds.get(d.from) ?? zero, part = partOf(d);
      if (!part || cmp(had, zero) === 0 || !people.has(d.to)) { notes.push({ kind: "deed", about: d.id, text: `${name(d.from)} signed a deed dated ${long(d.date)}, but held no share on that day.`, get: "Check the date of the deed, and whether an earlier death or deed is missing.", seen: "" }); continue; }
      const moved = mul(had, part), others = joint.others(d.from);
      holds.set(d.from, sub(had, moved)); give(d.to, moved); joint.deed(d, moved, others); used.add(`deed:${d.id}`);
      steps.push({ kind: "deed", person: d.from, date: d.date, day: e.at, held: moved, takers: [{ person: d.to, share: moved, as: "buyer", path: [`deed:${d.id}`] }], life: null, rule: null, words: [`${name(d.from)} deeded ${d.part === "all" ? "the whole share" : `${d.part} of the share`} to ${name(d.to)}.`], cites: [] });
      continue;
    }
    const p = e.dead!, held = holds.get(p.id) ?? zero;
    for (let i = life.length - 1; i >= 0; i--) if (life[i].holder === p.id) { used.add(`death:${p.id}`); life.splice(i, 1); }
    if (cmp(held, zero) === 0) continue;
    used.add(`death:${p.id}`); holds.delete(p.id);
    const stop = (why: string, need: string) => { open.push({ person: p.id, share: held, why, need }); steps.push({ kind: "death", person: p.id, date: p.died, day: e.at, held, takers: [], life: null, rule: null, words: [why], cites: [] }); };

    if (range(p.died).lo > today) { joint.members.delete(p.id); stop(`The death of ${p.name} is entered ${on_(p.died)}, which has not come yet.`, "Correct the date, or mark the person as living."); continue; }
    const left = joint.others(p.id), ruling = file.rulings.find((r) => r.death === p.id), was = joint.members.has(p.id), doubt = was ? joint.doubt : undefined, ended = joint.ended.get(p.id);
    joint.members.delete(p.id);
    if (doubt && !ruling) { stop(doubt.why, doubt.need); continue; }
    if (was && left.length && !doubt) {
      const twin = left.find((id) => { const q = people.get(id)!; return q.life === "dead" && (!q.died || dayOf(q, dates) === e.at); });
      if (twin) { stop(`${p.name} and ${name(twin)} held the land with right of survivorship, and we can't tell who died first.`, `Add fuller dates for ${p.name} and ${name(twin)}.`); continue; }
      const each = mul(held, { n: 1n, d: BigInt(left.length) });
      for (const id of left) give(id, each);
      steps.push({ kind: "survivor", person: p.id, date: p.died, day: e.at, held, takers: left.map((id) => ({ person: id, share: each, as: "surviving owner", path: [] })), life: null, rule: null, words: ["The deed gave a right of survivorship, so the share passed to the owner still alive, not to heirs."], cites: [] });
      continue;
    }
    if (ruling) {
      const takers = ruling.shares.flatMap((s) => { const f = read(s.share); return f && people.has(s.person) ? [{ person: s.person, share: mul(held, f), as: "by decision", path: [] }] : []; });
      if (!same(sum(takers.map((t) => t.share)), held)) { stop(`The shares ${ruling.by || "someone"} recorded for ${p.name}'s death don't add up to the whole.`, "Correct the recorded shares."); continue; }
      for (const t of takers) { give(t.person, t.share); fromParent.delete(t.person); }
      steps.push({ kind: "death", person: p.id, date: p.died, day: e.at, held, takers, life: null, rule: null, words: [`Decided by ${ruling.by}: ${ruling.reason}`], cites: [], ruling });
      continue;
    }
    if (p.will === "will") { stop(`${p.name} left a will, so the rules for people without one don't apply.`, `Read the will and record who takes ${p.name}'s share.`); continue; }
    used.add(`will:${p.id}`);
    const version = law ? versions.findLast((v) => v.state === file.state) : versionFor(file.state, e.at), s = states[file.state];
    if (!version) { stop(`${p.name} died before ${long(s.first)}. We have not read ${s.name}'s law for that date.`, `Record an attorney's answer for ${p.name}.`); continue; }
    if (file.state === "VA" && iso(e.at) < "1970-07-01" && fromParent.has(p.id) && p.born && e.at < middle(p.born) + 21 * 365.25) { stop(`${p.name} died under 21, holding land that came from a parent. Virginia had a special rule for that until June 30, 1970.`, `Record an attorney's answer for ${p.name}.`); continue; }
    const kin = new Kin(file, p, e.at, version, people, dates);
    try {
      const out = descend(kin), takers = scale(out.takers, held);
      for (const t of takers) { give(t.person, t.share); if (t.as === "child") fromParent.add(t.person); }
      const burden = out.life ? { holder: out.life.holder, from: p.id, share: mul(out.life.part, held), over: takers.map((t) => t.person) } : null;
      if (burden) { life.push(burden); used.add(`marriage:${kin.spouse()!.marriage.id}`); }
      for (const t of takers) for (const f of t.path) used.add(f);
      for (const f of kin.used) used.add(f);
      steps.push({ kind: "death", person: p.id, date: p.died, day: e.at, held, takers, life: burden, rule: version.id, words: [`${version.name}, ${spanOf(version)}.`, ...(ended ? [ended.text] : []), ...kin.why, ...out.words], cites: [...new Set([...version.cites, ...(ended?.cites ?? []), ...kin.cites])] });
      if (ended?.fact) used.add(ended.fact);
    } catch (err) {
      if (!(err instanceof Stuck)) throw err;
      for (const f of kin.used) used.add(f);
      stop(err.message, err.need);
    }
    for (const n of kin.notes) {
      // One father, and two reasons to leave a child out: one point that gives both.
      const had = notes.find((x) => noteKey(x) === noteKey(n));
      if (!had) notes.push(n);
      else if (n.kind === "paternity" && !had.text.includes(n.text)) Object.assign(had, { text: `${had.text} ${n.text}`, get: `${had.get} ${n.get}`, seen: `${had.seen},${n.seen}` });
    }
  }

  // A try-out only needs the shares.
  if (!(without || dates || swap || deedDays)) notes.push(...joint.flags(), ...odd(file, today));
  const last: { person: Id; share: Frac }[] = [], told = new Set<string>();
  for (const [id, share] of holds) {
    if (cmp(share, zero) === 0) continue;
    const p = people.get(id)!;
    if (p.life === "dead") open.push({ person: id, share, why: `${p.name} has died, but we don't know when.`, need: `Add the date ${p.name} died. A year is enough to start.` });
    else {
      last.push({ person: id, share });
      if (p.life === "unknown") notes.push({ kind: "alive", about: id, text: `Nobody has said whether ${p.name} is alive. We count them as living.`, get: `Ask the family, or look for a death record for ${p.name}.`, seen: "" });
      if (p.born && range(p.born).hi > today - 18 * 365.25) notes.push({ kind: "minor", about: id, text: `${p.name} may be under 18. A child can't sign a deed.`, get: "Ask the court about a guardian or conservator before closing.", seen: p.born });
    }
  }
  last.sort((a, b) => cmp(b.share, a.share) || (name(a.person) < name(b.person) ? -1 : 1));
  const now = totals({ owners: last, open });
  // A try-out only needs the shares, so it does not start more try-outs.
  for (const { kind, about, deeds, text, get, seen, other } of without || dates || swap || deedDays ? [] : points) {
    // Both results, so that somebody with an older paper sees which one it shows. Only the people whose share differs.
    const was = other ? totals(settle(given, { law, on, swap: about })) : now, ids = [...new Set([...now.keys(), ...was.keys()])].filter((k) => !same(now.get(k) ?? zero, was.get(k) ?? zero));
    const tell = (m: Map<string, Frac>) => ids.map((k) => { const f = m.get(k), stopped = k.startsWith("open:"); return `${stopped ? `${name(k.slice(5))}, not settled,` : name(k)} ${f ? show(f) : "nothing"}`; }).join(", ");
    const more = kind === "first" ? (ids.length ? ` That gives: ${tell(now)}. In the order they were typed it would be: ${tell(was)}.` : " The shares today are the same in the order they were typed, but the deeds would move other amounts.")
      : ids.length && ids.length <= 6 ? ` That gives: ${tell(now)}. If each person received before giving, it would be: ${tell(was)}.` : "";
    notes.push({ kind, about, text: text + more, get, seen: `${stamp(seen + ids.map((k) => `${k} ${show(now.get(k) ?? zero)} ${show(was.get(k) ?? zero)}`).join())} ${deeds.join(" ")}` });
  }
  return { owners: last, open, life, steps, used: [...used], notes: notes.filter((n) => { const k = noteKey(n); return !told.has(k) && !!told.add(k); }), trouble };
}
/** Everyone's share after the last step, with stopped shares under the person whose death stopped them. */
export const totals = (s: Pick<Settled, "owners" | "open">) => new Map<string, Frac>([...s.owners.map((o) => [o.person, o.share] as const), ...s.open.map((o) => [`open:${o.person}`, o.share] as const)]);
/** How much of the land changes hands between two answers. */
export function moved(a: Settled, b: Settled): Frac {
  const x = totals(a), y = totals(b);
  let up = zero;
  for (const k of new Set([...x.keys(), ...y.keys()])) { const d = sub(x.get(k) ?? zero, y.get(k) ?? zero); if (cmp(d, zero) > 0) up = add(up, d); }
  return up;
}
/** Deaths known only by month or year where the exact day would change somebody's share. */
export function dateMatters(file: File, base: Settled): { person: Id; share: Frac }[] {
  const out: { person: Id; share: Frac }[] = [];
  for (const p of file.people) if (p.life === "dead" && p.died && !exact(p.died)) {
    const r = range(p.died), swings = [r.lo, r.hi].map((d) => moved(base, settle(file, { dates: new Map([[p.id, d]]) }))), most = cmp(swings[0], swings[1]) > 0 ? swings[0] : swings[1];
    if (cmp(most, zero) > 0) out.push({ person: p.id, share: most });
  }
  return out;
}
/** Deeds known only by month or year where another deed or a death could fall on the other side and change somebody's share. Deeds of one date that touch each other move together: their own order has its own point. */
export function deedDateMatters(file: File, base: Settled): { deeds: Deed[]; share: Frac }[] {
  const out: { deeds: Deed[]; share: Frac }[] = [], vague = file.deeds.filter((d) => !exact(d.date) && partOf(d));
  if (!vague.length) return out;
  const died = new Map(file.people.filter((p) => p.life === "dead" && p.died).map((p) => [p.id, dayOf(p)!])), others = [...died.values(), ...file.deeds.map(deedDay)];
  for (const date of new Set(vague.map((d) => d.date))) for (const deeds of groups(vague.filter((d) => d.date === date))) {
    // Nobody signs a deed, or gets one, after they died.
    const r = range(date), last = Math.min(r.hi, ...deeds.flatMap((d) => [died.get(d.from) ?? r.hi, died.get(d.to) ?? r.hi]));
    const days = new Set([r.lo, last, ...others.flatMap((t) => [t - 1, t, t + 1])].filter((t) => t >= r.lo && t <= last));
    let most = zero;
    for (const t of days) { const m = moved(base, settle(file, { deedDays: new Map(deeds.map((d) => [d.id, t])) })); if (cmp(m, most) > 0) most = m; }
    if (cmp(most, zero) > 0) out.push({ deeds, share: most });
  }
  return out;
}
