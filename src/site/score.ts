import { cmp, div, frac, one, read, same, settle, show, sum, zero } from "../engine/index.ts";
import { type Court, courts } from "./courts.ts";

const norm = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `${k} ${show(read(v)!)}`).sort().join(", ");
/** Three ways to answer one court case: ours, today's law for every death, and an equal split among the living heirs. */
export function score(c: Court) {
  const run = (law?: "today") => settle(c.file, { law }), text = (s: ReturnType<typeof run>) => [...s.owners.map((o) => `${o.person} ${show(o.share)}`), ...s.open.map((o) => `?${o.person}`)].sort().join(", ");
  const ours = run(), whole = sum(c.file.owners.map((o) => read(o.share)!)), want = norm(c.want), equal = ours.owners.length ? div(whole, frac(ours.owners.length)) : one;
  const life = ours.life.map((l) => `${l.holder} ${show(l.share)}`).join(", ");
  return { want, ours: text(ours), life, right: text(ours) === want && life === (c.life ?? ""), today: text(run("today")) === want && !c.life, todaySays: text(run("today")), equal: ours.owners.every((o) => same(o.share, equal)) && !c.life && cmp(whole, zero) > 0 };
}
export const totalsOf = (all = courts) => { const s = all.map(score); return { cases: s.length, right: s.filter((x) => x.right).length, today: s.filter((x) => x.today).length, equal: s.filter((x) => x.equal).length, independent: all.filter((c) => !c.rule).length, independentRight: all.filter((c, i) => !c.rule && s[i].right).length }; };
