/** Lays the family out: ancestors first, each person once, with husbands, wives and children under them. */
import type { Doc, Person } from "./doc.ts";

export type Node = { person: Person; /** How this person joins the one above. */ as: "root" | "child" | "spouse"; link: string | null; kids: Node[] };
export function tree(d: Pick<Doc, "people" | "marriages" | "births" | "owners">): Node[] {
  const who = new Map(d.people.map((p) => [p.id, p])), seen = new Set<string>();
  const parents = (id: string) => d.births.filter((b) => b.child === id).map((b) => b.parent);
  const top = (id: string) => { const been = new Set<string>(); let at = id; for (;;) { been.add(at); const up = parents(at).find((p) => !been.has(p)); if (!up) return at; at = up; } };
  const born = (id: string) => who.get(id)?.born || "9999";
  const make = (id: string, as: Node["as"], link: string | null): Node => {
    seen.add(id);
    const node: Node = { person: who.get(id)!, as, link, kids: [] };
    // Hold places first, so a wife's children by this person hang under this person and not under her.
    const kids = d.births.filter((b) => b.parent === id && !seen.has(b.child)).sort((a, b) => born(a.child).localeCompare(born(b.child)) || d.people.findIndex((p) => p.id === a.child) - d.people.findIndex((p) => p.id === b.child));
    for (const b of kids) seen.add(b.child);
    const mates = d.marriages.flatMap((m) => { const o = m.a === id ? m.b : m.b === id ? m.a : null; return o && !seen.has(o) ? [[o, m.id] as const] : []; });
    for (const [o] of mates) seen.add(o);
    for (const [o, m] of mates) node.kids.push(make(o, "spouse", m));
    for (const b of kids) node.kids.push(make(b.child, "child", b.id));
    return node;
  };
  const out: Node[] = [];
  for (const id of [...d.owners.map((o) => o.person), ...d.people.map((p) => p.id)]) { const t = top(id); if (who.has(t) && !seen.has(t)) out.push(make(t, "root", null)); }
  return out;
}
export const flat = (nodes: Node[], depth = 0): { node: Node; depth: number }[] => nodes.flatMap((n) => [{ node: n, depth }, ...flat(n.kids, depth + 1)]);
