/**
 * Measures the engine against courts, and against two simpler ways to split land: today's law for every death, and equal shares.
 * Run with `npm run bench`. Writes docs/BENCHMARK.md. The website works out the same numbers from the same file.
 */
import { writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { answer } from "@/product/answer";
import { readDoc } from "@/product/doc";
import { courts } from "@/site/courts";
import { score, totalsOf } from "@/site/score";

/** A made-up family: one owner, seven children each, two generations dead. Only for speed. */
function big(size: number) {
  const people: object[] = [{ id: "r", name: "Root", life: "dead", died: "1950-01-01", will: "none", sex: "m" }], births: object[] = [];
  for (let g = 0, up = ["r"]; people.length < size; g++) { const next: string[] = []; for (const p of up) for (let i = 0; i < 7 && people.length < size; i++) { const id = `${p}${i}`; people.push({ id, name: id, will: "none", ...(g < 2 ? { life: "dead", died: `${1970 + g * 20 + i}-01-0${i + 1}` } : { life: "living" }) }); births.push({ id: `b${id}`, child: id, parent: p }); next.push(id); } up = next; }
  return readDoc({ name: "Big", state: "SC", owners: [{ person: "r", share: "1" }], people, births });
}
test("benchmark", { timeout: 60_000 }, () => {
  const t = totalsOf(), mark = (ok: boolean) => (ok ? "right" : "**wrong**"), quick = [50, 150, 380].map((n) => { const d = big(n); answer(d); const from = performance.now(); answer(d); return [n, performance.now() - from] as const; });
  writeFileSync("docs/BENCHMARK.md", `# Benchmark

Run it with \`npm run bench\`. Last run ${new Date().toISOString().slice(0, 10)}.

## Families whose shares a court worked out

We looked for published South Carolina and Virginia opinions that say who inherited a dead person's land without a will, and how much. We entered each family and compared every share.

Two simpler ways: **today's law** uses the state's current rule for every death, as an online calculator with one set of rules would. **Equal split** gives each living heir the same, as families often assume.

| Case | Family | Court's answer | Heirtree | Today's law | Equal split |
|---|---|---|---|---|---|
${courts.map((c) => { const s = score(c); return `| [${c.name}](${c.url}), ${c.cite}${c.rule ? " *" : ""} | ${c.what}${c.filled ? ` We filled in: ${c.filled[0].toLowerCase()}${c.filled.slice(1)}` : ""} | ${s.want}${c.life ? `. For life: ${c.life}` : ""} | ${mark(s.right)} | ${mark(s.today)} | ${mark(s.equal)} |`; }).join("\n")}
| **Right, of ${t.cases}** | | | **${t.right}** | **${t.today}** | **${t.equal}** |

\\* We also read part of the rule itself from this opinion, so it is not an independent check. Without those, Heirtree got ${t.independentRight} of ${t.independent}.

**What this shows.** The rules and the arithmetic match what judges did, and the law in force on the day of each death matters: today's law got ${t.cases - t.today} of ${t.cases} wrong.

**What it doesn't show.** ${t.cases} cases is a small number, and families that reach an appeal are not average. Where an opinion left out a detail that doesn't change the shares, we filled it in and say so. It does not show that a family tree is complete, or that a title company will accept the affidavit.

## Speed

Made-up families, on the computer that ran this. Working out the shares and checking what hangs on every fact:

| People in the tree | Time |
|---:|---:|
${quick.map(([n, ms]) => `| ${n} | ${ms < 100 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`} |`).join("\n")}
`);
  expect(t.right).toBe(t.cases);
});
