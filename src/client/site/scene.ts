/** The two scenes on the website as plain functions, so a test can try every position a visitor can. */
import { type File, type State, states } from "@/engine";
import type { Doc } from "@/product/doc";

export type Lite = Pick<Doc, "state" | "owners" | "held" | "people" | "marriages" | "births" | "rulings" | "deeds">;
/** The three deaths a visitor can move. The years keep each child born before the parent's death, and nobody over 101. */
export const moves = [{ id: "ezra", from: 1946, to: 1999 }, { id: "samuel", from: 1962, to: 2023 }, { id: "ruth", from: 1965, to: 2025 }] as const;
/** The sample family with other years of death. A marriage planned after a death never happened. */
export function dated(d: Lite, years: Record<string, number>): Lite {
  const people = d.people.map((p) => (years[p.id] ? { ...p, died: `${years[p.id]}${p.died.slice(4)}` } : p)), gone = (id: string) => people.find((p) => p.id === id)!.died || "9999";
  return { ...d, people, marriages: d.marriages.filter((m) => m.from < gone(m.a) && m.from < gone(m.b)) };
}
export type Ask = { year: number; wife: boolean; kids: number; /** The children are from an earlier marriage. */ other: boolean; kin: boolean };
export const kidChoices = [0, 1, 2, 3, 4, 5, 6];
export const firstYear = (state: State) => +states[state].first.slice(0, 4) + 1;
/** One man who died on September 1, with the family a visitor picks. */
export function oneDeath(state: State, { year, wife, kids, other, kin }: Ask): File {
  const p = (pid: string, name: string, x: Partial<File["people"][number]> = {}) => ({ id: pid, name, sex: "" as const, born: "1900" as const, life: "living" as const, died: "" as const, will: "none" as const, ...x }), birth = (child: string, parent: string) => ({ id: `${child}${parent}`, child, parent, how: "married" as const, paternity: "proved" as const });
  const children = Array.from({ length: kids }, (_, i) => `c${i + 1}`);
  return { state, owners: [{ person: "o", share: "1" }], held: "common", rulings: [], deeds: [],
    people: [p("o", "this man", { sex: "m", life: "dead", died: `${year}-09-01` }), ...(wife ? [p("w", "wife", { sex: "f" })] : []), ...(wife && other && kids ? [p("x", "his first wife", { sex: "f", life: "dead", died: "1915" })] : []), ...children.map((c, i) => p(c, `child ${i + 1}`)), ...(kin ? [p("m", "mother", { sex: "f" }), p("s", "sister", { sex: "f" })] : [])],
    marriages: wife ? [{ id: "m", a: "o", b: "w", from: "1920", end: "none", to: "" }] : [],
    births: [...children.flatMap((c) => [birth(c, "o"), ...(wife ? [birth(c, other ? "x" : "w")] : [])]), ...(kin ? [birth("o", "m"), birth("s", "m")] : [])] };
}
/** The engine names people. Here the wife has no name, so "the wife, wife" is said once. */
export const plain = (words: string[]) => words.map((w) => w.replace(/\bwife, wife, (?=has)/g, "wife ").replace(/\bwife, wife\b/g, "wife").replace(/\bof wife\b/g, "of the wife").replace(/^./, (c) => c.toUpperCase())).join(" ");
