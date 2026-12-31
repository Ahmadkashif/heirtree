import { expect, test } from "vitest";
import { one, same, settle, show, sum } from "@/engine";
import { dated, firstYear, kidChoices, moves, oneDeath, plain } from "@/client/site/scene";
import { stateNames } from "@/product/words";
import { lite } from "@/site/data";

const real = Object.fromEntries(moves.map((m) => [m.id, +lite.people.find((p) => p.id === m.id)!.died.slice(0, 4)]));
const ok = (years: Record<string, number>) => { const s = settle(dated(lite, years)), about = JSON.stringify(years); expect(s.open, about).toEqual([]); expect(s.trouble, about).toEqual([]); expect(same(sum(s.owners.map((o) => o.share)), one), about).toBe(true); return s; };
test("the lot on the home page works at every year of every slider, and across a grid of all three", () => {
  for (const m of moves) for (let y = m.from; y <= m.to; y++) ok({ ...real, [m.id]: y });
  for (let a = moves[0].from; a <= moves[0].to; a += 6) for (let b = moves[1].from; b <= moves[1].to; b += 5) for (let c = moves[2].from; c <= moves[2].to; c += 5) ok({ ezra: a, samuel: b, ruth: c });
  expect(show(ok({ ...real, samuel: 1995 }).owners.find((o) => o.person === "opal")!.share)).toBe("1/8");
});
test("the rule picker answers every year and family it offers, in both states", () => {
  for (const [state] of stateNames) for (let year = firstYear(state); year <= 2026; year++) for (const wife of [true, false]) for (const other of [true, false]) for (const kin of [true, false]) for (const kids of kidChoices) {
    const s = settle(oneDeath(state, { year, wife, kids, other, kin })), about = `${state} ${year} ${wife} ${other} ${kin} ${kids}`;
    if (!wife && !kids && !kin) { expect(s.open.length, about).toBe(1); continue; } // nobody left: it asks for the family
    expect(s.open, about).toEqual([]); expect(same(sum(s.owners.map((o) => o.share)), one), about).toBe(true);
    expect(plain(s.steps[0].words), about).not.toMatch(/wife,? wife|\bof wife|\. [a-z]/);
  }
});
