"use client";
import type { Gap, Settled } from "@/engine";
import { num, percent, show } from "@/engine";
import type { Answer } from "@/product/answer";
import { type Doc, nameOf } from "@/product/doc";
import type { Change } from "./save";
export { branches } from "./tints";

export type Part = { d: Doc; a: Answer; /** The day in the workspace. */ today: string; change: Change; pick: (id: string) => void };
export const newId = () => crypto.randomUUID().slice(0, 8);
/** Every share as a strip of the land, in the order of the tree. */
export function Strips({ d, s, tint }: { d: Doc; s: Settled; tint: Map<string, number> }) {
  const order = [...tint.keys()], parts = [...s.owners.map((o) => ({ ...o, open: false })), ...s.open.map((o) => ({ ...o, open: true }))].sort((x, y) => order.indexOf(x.person) - order.indexOf(y.person));
  if (!parts.length) return null;
  return <div className="strips" role="img" aria-label={`The land in ${parts.length} strips, one for each share`}>{parts.map((p) => <span key={`${p.person}${p.open}`} className={p.open ? "stopped" : `t${tint.get(p.person) ?? 0}`} style={{ flexGrow: num(p.share) * 1000 }} title={`${nameOf(d, p.person)}, ${show(p.share)}, ${percent(p.share)}`} />)}</div>;
}
export const stateWord: Record<Gap["state"], string> = { missing: "No paper", check: "To check", accepted: "Accepted", backed: "Has a paper" };
export const Mark = ({ state }: { state: Gap["state"] }) => <span className={`mark ${state}`}>{stateWord[state]}</span>;
/** Adds one fact to a paper that is already there, or makes a new one. */
export const backWith = (d: Doc, { key, seen }: Gap, paper: string) => ({ ...d, papers: d.papers.map((p) => (p.id === paper ? { ...p, facts: [...new Set([...p.facts, key])], seen: { ...p.seen, [key]: seen } } : p)) });
