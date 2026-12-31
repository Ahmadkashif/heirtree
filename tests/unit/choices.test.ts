import { expect, test } from "vitest";
import { type File, one, same, show, sum, versions } from "@/engine";
import { answer } from "@/product/answer";
import { readDoc } from "@/product/doc";
import { ends, helds, hows, lives, paternities, sexes, stateNames, wills } from "@/product/words";

const add = (d: string, n: number) => new Date(Date.parse(d) + n * 86400_000).toISOString().slice(0, 10);
/** A father with a wife, a former wife, two children and a brother, with one thing changed at a time. */
const make = (state: File["state"], died: string, x: { sex?: string; will?: string; how?: string; paternity?: string; end?: string; to?: string; childLife?: string } = {}) => readDoc({
  name: "Test lot", state, owners: [{ person: "o", share: "1" }],
  people: [{ id: "o", name: "O", sex: x.sex ?? "m", life: "dead", died, will: x.will ?? "none" }, { id: "w", name: "W", life: "living" }, { id: "a", name: "A", life: x.childLife ?? "living", died: x.childLife === "dead" ? "1900" : "" }, { id: "b", name: "B", life: "living" }],
  marriages: [{ id: "m", a: "o", b: "w", from: "1920", end: x.end ?? "none", to: x.to ?? "" }],
  births: [{ id: "ao", child: "a", parent: "o", how: x.how ?? "married", paternity: x.paternity ?? "unknown" }, { id: "aw", child: "a", parent: "w" }, { id: "bo", child: "b", parent: "o" }, { id: "bw", child: "b", parent: "w" }],
});
const whole = (d: ReturnType<typeof make>, about: string) => { const a = answer(d); expect(a.s.trouble, about).toEqual([]); expect(same(sum([a.held, a.open]), one), `${about}: ${show(a.held)} and ${show(a.open)}`).toBe(true); return a; };

for (const v of versions) test(`${v.name}: every choice keeps the land whole on the first day, an ordinary day and the last day`, () => {
  for (const died of [v.from, add(v.from, 200), v.to ?? "2026-06-01"]) {
    const plain = whole(make(v.state, died), v.id); expect(plain.s.steps[0].rule).toBe(v.id); expect(plain.s.open).toEqual([]);
    for (const [sex] of sexes) whole(make(v.state, died, { sex }), sex);
    for (const [life] of lives) whole(make(v.state, died, { childLife: life }), life);
    for (const [will] of wills) expect(whole(make(v.state, died, { will }), will).s.open.length, will).toBe(will === "will" ? 1 : 0);
    for (const [end] of ends) { const got = whole(make(v.state, died, { end, to: end === "none" ? "" : "1922" }), end).s; expect([...got.owners.map((o) => o.person), ...got.life.map((l) => l.holder)].includes("w"), `${v.id} ${end}`).toBe(end === "none"); }
    for (const [how] of hows) for (const [paternity] of paternities) { const a = whole(make(v.state, died, { how, paternity }), `${how} ${paternity}`); if (how === "married" || paternity === "no" && how === "unmarried") expect(a.s.open).toEqual([]); if (how === "unmarried" && paternity === "no" && !["va1982", "va1991"].includes(v.id)) expect(a.s.owners.some((o) => o.person === "a")).toBe(false); }
  }
});
test("a day before the first version we could read, the file stops and says so", () => {
  for (const [s] of stateNames) { const v = versions.find((x) => x.state === s)!, a = whole(make(s, add(v.from, -1)), s); expect(a.s.owners).toEqual([]); expect(a.s.open[0].need.length).toBeGreaterThan(10); }
});
test("both ways of holding a deed together", () => {
  for (const [s] of stateNames) for (const [held] of helds) {
    const d = readDoc({ ...make(s, "2000-05-05"), held, owners: [{ person: "o", share: "1/2" }, { person: "w", share: "1/2" }] });
    expect(whole(d, held).s.owners.find((o) => o.person === "w")!.share.d === 1n, held).toBe(held === "survivorship" || s === "VA");
  }
});
test("a very large family is worked out in reasonable time", () => {
  const people = [{ id: "r", name: "Root", life: "dead" as const, died: "1950-01-01", will: "none" as const, sex: "m" as const, born: "" }], births: object[] = [];
  for (let g = 0, up = ["r"]; people.length < 380; g++) { const next: string[] = []; for (const p of up) for (let i = 0; i < 7 && people.length < 380; i++) { const id = `${p}${i}`; people.push({ ...people[0], id, name: id, life: (g < 2 ? "dead" : "living") as "dead", died: g < 2 ? `${1970 + g * 20 + i}-01-0${i + 1}` : "" }); births.push({ id: `b${id}`, child: id, parent: p }); next.push(id); } up = next; }
  const t = performance.now(), a = whole(readDoc({ name: "Big", state: "SC", owners: [{ person: "r", share: "1" }], people, births }), "big"), ms = performance.now() - t;
  expect(a.s.owners.length).toBeGreaterThan(300); expect(ms).toBeLessThan(4000);
  if (ms > 300) process.stdout.write(`large family: ${Math.round(ms)} ms\n`);
});
