import type { Doc } from "@/product/doc";
import { flat, tree } from "@/product/tree";

/** Each child of the last deed's owner starts a branch, and a branch keeps one colour, as on an old hand-coloured plat. */
export function branches(d: Doc): Map<string, number> {
  const out = new Map<string, number>(), owners = new Set(d.owners.map((o) => o.person)); let n = 0;
  for (const root of tree(d)) {
    const start = flat([root]).find((x) => owners.has(x.node.person.id))?.node ?? root;
    for (const { node } of flat([root])) out.set(node.person.id, 0);
    for (const kid of start.kids) { const tint = Math.min(++n, 7); for (const { node } of flat([kid])) out.set(node.person.id, tint); }
  }
  return out;
}
