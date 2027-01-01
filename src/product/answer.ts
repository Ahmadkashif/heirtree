/** The whole answer for one file, for the screen, the paper and the list. */
import { add, cmp, type Frac, type Gap, gaps, long, settle, type Settled, show, sum, zero } from "../engine/index.ts";
import { backing, type Doc, nameOf } from "./doc.ts";
import { count, list, short } from "./words.ts";

export type Answer = { s: Settled; gaps: Gap[]; missing: Gap[]; held: Frac; open: Frac };
/** `today` is the day in the workspace. Only the made-up files of the website go without it. */
export function answer(d: Doc, today?: string): Answer {
  const s = settle(d, { on: today }), g = s.trouble.length ? [] : gaps(d, s, backing(d));
  return { s, gaps: g, missing: g.filter((x) => x.state === "missing" || x.state === "check"), held: sum(s.owners.map((o) => o.share)), open: sum(s.open.map((o) => o.share)) };
}
/** "Lot 14: 23 heirs." */
export const headline = (d: Doc, a: Answer) => (a.s.trouble.length || !a.s.owners.length ? `${short(d)}: not worked out yet` : `${short(d)}: ${count(a.s.owners.length, d.people.some((p) => p.id === d.owners[0]?.person && p.life === "dead") ? "heir" : "owner")}`);
export const isNote = (g: Pick<Gap, "key">) => g.key.startsWith("note:");
/** Says what stood behind this before the file changed. */
export function since(g: Gap): string {
  const b = g.before; if (!b) return "";
  if ("papers" in b) return `${list(b.papers)} backed this before the file changed. Check that ${b.papers.length > 1 ? "they show" : "it shows"} what is entered now.`;
  return `${b.by} ${isNote(g) ? "checked this" : "accepted this without a paper"}${b.on ? ` on ${long(b.on)}` : ""}. The file has changed since, so it has to be checked again.`;
}
/** A paper we already have, for something that was entered in another way then. */
export const stale = (g: Gap) => g.state === "check" && !!g.before && "papers" in g.before;
/** What to do about one thing that is missing. */
export const todo = (g: Gap) => (stale(g) ? since(g) : [since(g), g.get].filter(Boolean).join(" "));
export const needs = (a: Answer) => (a.missing.length ? `${count(a.missing.length, "thing")} still to prove or check` : "Every link is backed or accepted");
/** How a share came down, newest step last: "1/12 on Ezra Pell's death, March 12, 1961". */
export function trail(d: Doc, s: Settled, id: string): { text: string; share: Frac; step: number }[] {
  const words = (as: string, far: boolean) => (as === "by decision" ? "by an attorney's decision" : as === "surviving owner" ? "as the surviving owner" : far && as === "child" ? "as a grandchild or later" : far && as === "brother or sister" ? "as a niece, nephew or later" : `as ${/^[aeiou]/.test(as) ? "an" : "a"} ${as}`);
  return s.steps.flatMap((st, i) => st.takers.filter((t) => t.person === id).map((t) => ({ step: i, share: t.share, text: st.kind === "deed" ? `${show(t.share)} by deed from ${nameOf(d, st.person)}, ${long(st.date)}` : `${show(t.share)} ${words(t.as, t.path.filter((f) => f.startsWith("birth:")).length > (t.as === "brother or sister" ? 2 : 1))} on ${nameOf(d, st.person)}'s death, ${long(st.date)}` })));
}
/** What each person holds now, and what they passed on. */
export function standing(s: Settled) {
  const now = new Map(s.owners.map((o) => [o.person, o.share])), passed = new Map<string, Frac>(), stopped = new Map(s.open.map((o) => [o.person, o]));
  for (const st of s.steps) passed.set(st.person, add(passed.get(st.person) ?? zero, st.held));
  return { now, passed, stopped };
}
export const biggest = (a: Answer) => [...a.missing].sort((x, y) => cmp(y.share, x.share))[0];
