/** Who takes when one person dies without a will: one function for each family of rules. */
import { iso } from "./dates.ts";
import { type Frac, half, mul, one, show, sub, third } from "./fraction.ts";
import { type Kin, merge, type Mode, type Stock, Stuck } from "./kin.ts";
import type { Id, Taker } from "./types.ts";

export type Descent = { takers: Taker[]; life: { holder: Id; part: Frac } | null; words: string[] };
type Spouse = NonNullable<ReturnType<Kin["spouse"]>>;
const label = (takers: Taker[], as: string) => takers.map((t) => ({ ...t, as: t.as || as }));

export function descend(k: Kin): Descent {
  try { return run(k); } catch (e) {
    // The 120-hour rule does not apply when it would leave the land to the state.
    if (!(e instanceof Stuck) || e.need !== NOBODY) throw e;
    k.noWait = true;
    return run(k);
  }
}
const NOBODY = "Add the family you know of: husband or wife, children, parents, brothers and sisters, aunts and uncles. If there is truly nobody, an attorney must say so.";

function run(k: Kin): Descent {
  const { version, dead } = k, words: string[] = [], sc = version.state === "SC";
  const mode: Mode = version.id === "sc1945" ? "stirpes" : sc ? "nearest" : "first";
  const s = k.spouse(), kids = k.children(dead.id, []).filter((c) => k.live(c));
  k.used.add(`family:${dead.id}`);
  const wed = (share: Frac): Taker[] => [{ person: s!.id, share, as: word(k, s!), path: [`marriage:${s!.marriage.id}`] }];
  const say = (t: string) => void words.push(t);
  const done = (takers: Taker[], life: Descent["life"] = null): Descent => ({ takers: merge(takers, k.name), life, words });
  const rest = (share: Frac, stocks: Stock[], as: string) => label(k.divide(stocks, share, mode), as);
  const lines = `${kids.length} ${kids.length === 1 ? "child" : "children"}`, gone = kids.filter((c) => !k.alive(c.id)).length;
  const kidWords = (share: Frac) => say(`${share.n === share.d ? "All" : show(share)} to ${lines}${gone ? `, with the share of ${gone === 1 ? "a child" : "each child"} who died first going to that child's own children` : ""}.`);

  if (kids.length) {
    if (!s) { say(`No husband or wife was alive.`); kidWords(one); return done(rest(one, kids, "child")); }
    const w = word(k, s);
    if (sc) {
      const part = version.id === "sc1945" && kids.length > 1 ? third : half;
      say(`${show(part)} to the ${w}, ${k.name(s.id)}.`); kidWords(sub(one, part));
      if (version.id === "sc1945" && k.people.get(s.id)!.sex === "f" && k.people.get(s.id)!.life !== "dead" && iso(k.at) < "1984-05-22") k.note("dower", s.id, `${dead.name} died before May 22, 1984, so ${k.name(s.id)} could ask for dower, the use of 1/3 of the share for life, in place of an inheritance.`, `Search the court file on ${dead.name}'s death for a dower claim by ${k.name(s.id)}.`, wedding(k, s), dead.id);
      return done([...wed(part), ...rest(sub(one, part), kids, "child")]);
    }
    if (version.id === "va1923" || version.id === "va1956") { say(`The land goes to the children. The ${w}, ${k.name(s.id)}, has the use of 1/3 for life.`); kidWords(one); return done(rest(one, kids, "child"), { holder: s.id, part: third }); }
    if (version.id !== "va1977") {
      // Everything to the husband or wife, unless one child is from someone else.
      const other = kids.filter((c) => !k.file.births.some((b) => b.child === c.id && b.parent === s.id && k.counts(b)));
      for (const c of other) if (!k.file.births.some((b) => b.child === c.id && b.parent !== dead.id)) throw new Stuck(`We don't know who ${k.name(c.id)}'s other parent is. If it is ${k.name(s.id)}, the ${w} takes everything.`, `Add ${k.name(c.id)}'s other parent.`);
      if (!other.length) { say(`All to the ${w}, ${k.name(s.id)}, because every child is also a child of ${k.name(s.id)}.`); return done(wed(one)); }
      say(`${k.name(other[0].id)} is not a child of the ${w}, ${k.name(s.id)}, so the land is divided.`);
    }
    if (version.id !== "va1991") k.note("dower", s.id, `${k.name(s.id)}'s 1/3 after ${dead.name}'s death was ${k.people.get(s.id)!.sex === "f" ? "dower" : "curtesy"}, which could be given up or barred.`, `Search for a release signed by ${k.name(s.id)}.`, wedding(k, s), dead.id);
    say(`1/3 to the ${w}, ${k.name(s.id)}.`); kidWords(sub(one, third));
    return done([...wed(third), ...rest(sub(one, third), kids, "child")]);
  }

  say("No child or grandchild was alive.");
  if (version.id === "sc1945") return old(k, s, words, done, wed);
  if (s && version.id !== "va1923") { say(`All to the ${word(k, s)}, ${k.name(s.id)}.`); return done(wed(one)); }
  // Only for Virginia before July 1956: blood relatives come before the husband or wife, who has the use of the whole for life.
  const life = s ? { holder: s.id, part: one } : null;
  const lifeWords = () => { if (s) say(`The ${word(k, s)}, ${k.name(s.id)}, has the use of all of it for life.`); };

  const mum = k.parents(dead.id), up = mum.filter((p) => k.alive(p.id));
  if (mum.length === 1) k.note("parent", dead.id, `Only one parent is entered for ${dead.name}.`, "Add the other parent, or the reason there is none.", mum[0].id);
  if (up.length) { say(`All to the ${up.length === 2 ? "parents, equally" : "parent still alive"}.`); lifeWords(); return done(label(k.divide(up, one, mode), "parent"), life); }

  const sibs = k.siblings(dead.id).filter((x) => k.live(x, false));
  if (sibs.length) {
    let use: Stock[] = sibs;
    if (version.id === "sc1987") { const whole = sibs.filter((x) => x.blood === "whole"); if (whole.some((x) => k.alive(x.id))) { use = whole; if (whole.length < sibs.length) say("Half brothers and sisters take nothing while a whole one is alive."); } }
    if (!sc) use = weigh(sibs, say);
    say("All to brothers and sisters. The children of one who died first take that share."); lifeWords();
    return done(label(k.divide(use, one, mode, { issue: false }), "brother or sister"), life);
  }
  if (s) { say(`No parent, brother or sister, niece or nephew was alive, so all goes to the ${word(k, s)}, ${k.name(s.id)}.`); return done(wed(one)); }

  // Further kin: half to each parent's side, and all to one side when the other has nobody.
  const sides = mum.map((p) => ({ p, got: side(k, p, mode, say) })), found = sides.filter((x) => x.got);
  if (!found.length) throw new Stuck(`Nobody is entered who could take from ${dead.name}.`, NOBODY);
  if (found.length < 2) k.note("side", dead.id, `Nobody is entered on ${mum.length === 2 ? `${k.name(sides.find((x) => !x.got)!.p.id)}'s side` : "one side"} of ${dead.name}'s family, so the other side takes everything.`, "Get a statement that nobody on that side was alive, or add them.", `${mum.map((p) => p.id).sort().join(" ")}, none: ${sides.filter((x) => !x.got).map((x) => x.p.id).sort().join(" ")}`);
  else say("Half to each parent's side of the family.");
  return done(found.flatMap((x) => x.got!(found.length === 2 ? half : one)));
}

/** What a dower or curtesy right rests on. */
const wedding = (k: Kin, { id, marriage: m }: Spouse) => `${k.version.state} ${k.dead.died} ${id} ${m.from || "?"} ${m.end} ${m.to || "?"} ${k.people.get(id)!.life === "dead" ? "dead" : "alive"}`;
const word = (k: Kin, s: Spouse) => ({ f: "wife", m: "husband", "": "husband or wife" })[k.people.get(s.id)!.sex];
/** In Virginia a half brother or sister takes half as much as a whole one. */
function weigh(all: (Stock & { blood: "whole" | "half" })[], say: (t: string) => void): Stock[] {
  const mixed = new Set(all.map((x) => x.blood)).size > 1;
  if (mixed) say("Half blood takes half as much as whole blood.");
  return all.map((x) => ({ ...x, weight: mixed && x.blood === "whole" ? 2 : 1 }));
}
/** One parent's side: grandparents, then their descendants, then great-grandparents, then theirs. */
function side(k: Kin, parent: Stock, mode: Mode, say: (t: string) => void): ((share: Frac) => Taker[]) | null {
  const sc = k.version.state === "SC";
  let roots: Stock[] = [parent];
  for (const [folk, kin] of [["grandparent", "aunt, uncle or cousin"], ["great-grandparent", "further cousin"]]) {
    const above = roots.flatMap((r) => k.parents(r.id, r.path)).filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i);
    const alive = above.filter((x) => k.alive(x.id));
    if (alive.length) { say(`On ${k.name(parent.id)}'s side: to the ${folk}${alive.length > 1 ? "s" : ""} still alive.`); return (share) => label(k.divide(alive, share, mode), folk); }
    const below = roots.flatMap((r) => k.siblings(r.id, r.path)).filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i && !roots.some((r) => r.id === x.id)).filter((x) => k.live(x, false));
    if (below.length) { say(`On ${k.name(parent.id)}'s side: to the descendants of the ${folk}s.`); const use = sc ? below : weigh(below, say); return (share) => label(k.divide(use, share, mode, { issue: false }), kin); }
    roots = above;
  }
  return null;
}

/** South Carolina before July 1987, with no child or grandchild alive. The clauses are named after the numbers in the old section. */
function old(k: Kin, s: Spouse | null, words: string[], done: (t: Taker[]) => Descent, wed: (f: Frac) => Taker[]): Descent {
  const { dead } = k, name = dead.name, part = s ? half : one;
  const mum = k.parents(dead.id), up = mum.filter((p) => k.alive(p.id)), sibs = k.siblings(dead.id);
  // Only the children of a brother or sister could stand in their place, not grandchildren.
  const near = (x: Stock) => k.live(x, false, 1), whole = sibs.filter((x) => x.blood === "whole" && near(x)), halves = sibs.filter((x) => x.blood === "half" && k.alive(x.id));
  const split = (stocks: Stock[], as: string) => label(k.divide(stocks, part, "stirpes", { issue: false, deep: 1 }), as);
  if (s) words.push(`1/2 to the ${word(k, s)}, ${k.name(s.id)}.`);
  const start = s ? wed(half) : [];
  if (up.length) {
    if (!whole.length) throw new Stuck(`${name} left a parent, but no child and no whole brother or sister. We have not found the exact words of South Carolina's old rule for that family.`, `Record an attorney's answer for ${name}.`);
    words.push(`${s ? "The other half" : "All"} in equal shares to the ${up.length === 2 ? "parents" : "parent"} and the whole brothers and sisters.`);
    return done([...start, ...split([...up, ...whole], "").map((t) => ({ ...t, as: up.some((u) => u.id === t.person) ? "parent" : "brother or sister" }))]);
  }
  if (whole.some((x) => k.alive(x.id)) || (whole.length && !halves.length)) {
    if (halves.length) words.push("Half brothers and sisters take nothing while a whole one is alive.");
    words.push(`${s ? "The other half" : "All"} to the whole brothers and sisters. The children of one who died first take that share.`);
    return done([...start, ...split(whole, "brother or sister")]);
  }
  if (halves.length) {
    if (!whole.length) k.note("clause4", dead.id, "Only half brothers and sisters were alive. The clause we read speaks of half brothers and sisters together with a whole brother's or sister's children, and we apply it to this family too.", "Have an attorney confirm this step.", k.version.id);
    words.push(`${s ? "The other half" : "All"} in equal shares to the half brothers and sisters${whole.length ? ", and the children of each whole brother or sister together take one such share" : ""}.`);
    return done([...start, ...split([...halves, ...whole], "brother or sister")]);
  }
  const grand = mum.flatMap((p) => k.parents(p.id, p.path)).filter((x) => k.alive(x.id));
  if (grand.length) throw new Stuck(`${name} left a grandparent but nobody nearer${s ? " than the spouse" : ""}. We have not found the exact words of South Carolina's old rule for that family.`, `Record an attorney's answer for ${name}.`);
  if (s) { words.length = 1; words.push(`No parent, brother or sister, niece or nephew was alive, so all goes to the ${word(k, s)}, ${k.name(s.id)}.`); return done(wed(one)); }
  const aunts = mum.flatMap((p) => k.siblings(p.id, p.path)).filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i && !mum.some((p) => p.id === x.id)).filter(near);
  if (aunts.length) { words.push("All in equal shares to aunts and uncles. The children of one who died first take that share."); return done(split(aunts, "aunt, uncle or cousin")); }
  throw new Stuck(`Nobody is entered who could take from ${name}.`, NOBODY);
}
export const scale = (t: Taker[], by: Frac) => t.map((x) => ({ ...x, share: mul(x.share, by) }));
