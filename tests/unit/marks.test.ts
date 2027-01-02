import { expect, test } from "vitest";
import { type File, type Gap, gaps, settle } from "@/engine";
import { answer, since } from "@/product/answer";
import { readDoc } from "@/product/doc";
import { print } from "@/product/print";
import { Family } from "@/site/family";
import { words } from "../pdf-text";

const person = (id: string, x: object) => (f: File): File => ({ ...f, people: f.people.map((p) => (p.id === id ? { ...p, ...x } : p)) });
const birth = (id: string, x: object) => (f: File): File => ({ ...f, births: f.births.map((b) => (b.id === id ? { ...b, ...x } : b)) });
const wed = (id: string, x: object) => (f: File): File => ({ ...f, marriages: f.marriages.map((m) => (m.id === id ? { ...m, ...x } : m)) });
const state = (to: "SC" | "VA") => (f: File): File => ({ ...f, state: to });
const both = (...l: ((f: File) => File)[]) => (f: File) => l.reduce((x, g) => g(x), f);
const all = (f: File, accepted = {}, papers = {}) => gaps(f, settle(f, { on: "2027-01-01" }), { accepted, papers });
const now = (f: File, key: string) => all(f).find((g) => g.key === key)!;
const sc = (died: string, x = {}) => new Family("SC").p("owner", died, { sex: "m", ...x });

const wife = () => sc("1970-05-05").p("w", "", { sex: "f" }).wed("owner", "w", { from: "1950" }).kids(["owner"], ["a"]).file;
const lover = () => sc("1990-05-05").kids(["owner"], ["a"]).kids(["owner"], ["b"], { how: "unmarried" }).file;
const sister = () => sc("1995-05-05").p("mum", "1950", { sex: "f" }).p("dad", "1951", { sex: "m" }).kids(["mum", "dad"], ["owner"]).kids(["mum"], ["sis"]).file;
const cousins = () => sc("1995-05-05").p("mum", "1950", { sex: "f" }).p("dad", "1951").p("gran", "1940").kids(["mum", "dad"], ["owner"]).kids(["gran"], ["mum", "aunt"]).file;
const halves = () => sc("1960-05-05").p("mum", "1950", { sex: "f" }).p("dad", "1951").p("dad2", "1951").kids(["mum", "dad"], ["owner"]).kids(["mum", "dad2"], ["hal"]).file;
const steps = () => sc("2010-05-05").p("w", "", { sex: "f" }).p("dan", "", { sex: "m" }).kids(["owner", "w"], ["a", "b"]).kids(["dan"], ["a"], { how: "adopted" }).file;
const joint = () => ({ ...sc("2012-08-09").p("w", "", { sex: "f" }).wed("owner", "w", { end: "divorce", to: "2005-04-02" }).kids(["owner"], ["a"]).file, owners: [{ person: "owner", share: "1/2" }, { person: "w", share: "1/2" }], held: "survivorship" }) as File;
const twins = () => { const f = sc("1990-05-05").kids(["owner"], ["a", "b"]).file; return { ...f, people: f.people.map((p) => (p.id === "b" ? { ...p, name: "A" } : p)) }; };
type Change = (f: File) => File;
/** Everything a mark can be given for, what makes it lapse, and what must not. A new name must never do it: that is tried for all. */
const cases: [what: string, key: string, file: File, lapses: Record<string, Change>, stays: Record<string, Change>][] = [
  ["dower", "note:dower:w:owner", wife(), { "day of death": person("owner", { died: "1971-05-05" }), "day of the marriage": wed("owner+w", { from: "1951" }) }, { "another child": (f) => ({ ...f, people: [...f.people, { ...f.people[2], id: "c" }], births: [...f.births, { ...f.births[0], id: "c", child: "c" }] }), "the widow's birthday": person("w", { born: "1930" }) }],
  ["curtesy", "note:dower:h:owner", new Family("VA").p("owner", "1985-05-05", { sex: "f" }).p("h", "", { sex: "m" }).p("x", "1950").wed("owner", "h").kids(["owner", "x"], ["a"]).file, { "the widower has died": person("h", { life: "dead", died: "1999" }), "day of death": person("owner", { died: "1985-05-06" }) }, { "a child's birthday": person("a", { born: "1950" }) }],
  ["120 hours", "note:hours:a:owner", sc("2000-05-05").p("a", "2000-05-07").kids(["owner"], ["a", "b"]).file, { "day of death": person("owner", { died: "2000-05-04" }), "the heir's day": person("a", { died: "2000-05-08" }) }, { "a birthday": person("a", { born: "1950" }) }],
  ["born after the death", "note:afterborn:b:owner", sc("2000-05-05").p("b", "", { born: "2000-08-01" }).kids(["owner"], ["a", "b"]).file, { "day of death": person("owner", { died: "2000-05-04" }), "day of birth": person("b", { born: "2000-08-02" }) }, { "the other child's birthday": person("a", { born: "1950" }) }],
  ["adoption", "note:adoption:a:owner", sc("1970-05-05").kids(["owner"], ["a"], { how: "adopted" }).kids(["owner"], ["b"]).p("x").file, { "day of death": person("owner", { died: "1971-05-05" }), "one more who adopted": (f) => ({ ...f, births: [...f.births, { id: "n", child: "a", parent: "x", how: "adopted", paternity: "unknown" }] }) }, { "the other child": birth("b<owner", { how: "unmarried", paternity: "proved" }) }],
  ["paternity", "note:paternity:b<owner", lover(), { "the other reason": person("owner", { died: "1970-05-05" }), "state": state("VA") }, { "a day with the same reason": person("owner", { died: "1991-05-05" }) }],
  ["whole or half blood", "note:blood:owner:sis", sister(), { "another parent of the owner": both((f) => ({ ...f, people: [...f.people, { ...f.people[1], id: "dad9" }] }), birth("owner<dad", { parent: "dad9" })) }, { "day of death": person("owner", { died: "1996" }) }],
  ["one parent", "note:parent:owner", sc("1995-05-05").p("mum").p("aunt").kids(["mum"], ["owner"]).file, { "another person": birth("owner<mum", { parent: "aunt" }) }, { "day of death": person("owner", { died: "1996" }) }],
  ["one side", "note:side:owner", cousins(), { "another parent": both((f) => ({ ...f, people: [...f.people, { ...f.people[2], id: "dad9" }] }), birth("owner<dad", { parent: "dad9" })) }, { "day of death": person("owner", { died: "1996" }) }],
  ["half brothers only", "note:clause4:owner", halves(), {}, { "day of death under the same law": person("owner", { died: "1961-05-05" }) }],
  ["under 18", "note:minor:a", sc("2020-05-05").p("a", "", { born: "2015-01-01" }).kids(["owner"], ["a"]).file, { "day of birth": person("a", { born: "2016-01-01" }) }, { "day of death": person("owner", { died: "2020-05-06" }) }],
  ["adopted by someone else", "note:adopted:a:owner", steps(), { "one more who adopted": (f) => ({ ...f, people: [...f.people, { ...f.people[0], id: "z", life: "living", died: "" }], births: [...f.births, { id: "n", child: "a", parent: "z", how: "adopted", paternity: "unknown" }] }) }, { "day of death": person("owner", { died: "2012-05-05" }) }],
  ["proof of a father", "note:claim:b:owner", birth("b<owner", { paternity: "proved" })(lover()), { "day of death": person("owner", { died: "1991-05-05" }), "state": state("VA") }, { "the other child": person("a", { born: "1980" }) }],
  ["a divorce between two owners", "note:severed:owner:w", joint(), { "day of the order": wed("owner+w", { to: "2006" }) }, { "day of death": person("owner", { died: "2013" }) }],
  ["entered twice", "note:twice:b:a", twins(), { "a day of birth": person("a", { born: "1980" }) }, { "day of death": person("owner", { died: "1991-05-05" }) }],
  ["a date no one has", "note:odd:a", person("a", { born: "1850" })(wife()), { "another such date": person("a", { born: "1851" }) }, { "day of death": person("owner", { died: "1971-05-05" }) }],
  ["day of death", "death:owner", wife(), { "the date": person("owner", { died: "1971" }) }, { "the widow": person("w", { life: "dead", died: "1999" }) }],
  ["children and marriages", "family:owner", wife(), { "one more child": (f) => ({ ...f, people: [...f.people, { ...f.people[2], id: "c" }], births: [...f.births, { ...f.births[0], id: "c", child: "c" }] }), "one marriage less": (f) => ({ ...f, marriages: [] }) }, { "day of death": person("owner", { died: "1971" }), "the same child entered again": (f) => ({ ...f, births: f.births.map((b) => ({ ...b, id: "again" })) }) }],
  ["marriage", "marriage:owner+w", wife(), { "its date": wed("owner+w", { from: "1951" }) }, { "day of death": person("owner", { died: "1971" }) }],
  ["divorce", "divorce:owner+w", wed("owner+w", { end: "divorce", to: "1960" })(wife()), { "its date": wed("owner+w", { to: "1961" }) }, { "day of the marriage": wed("owner+w", { from: "1951" }) }],
  ["parent and child", "birth:a<owner", wife(), { "how": birth("a<owner", { how: "adopted" }) }, { "day of death": person("owner", { died: "1971" }) }],
  ["a proved father", "birth:b<owner", birth("b<owner", { paternity: "proved" })(lover()), { "how": birth("b<owner", { how: "married" }) }, { "the other child": birth("a<owner", { how: "adopted" }) }],
  // These rest on nothing that can be entered in another way.
  ["no will", "will:owner", wife(), {}, { "day of death": person("owner", { died: "1971" }) }],
  ["nobody said whether alive", "note:alive:a", person("a", { life: "unknown" })(wife()), {}, { "day of death": person("owner", { died: "1971" }) }],
];
test.each(cases)("a mark on %s counts for the facts it was given for", (_, key, file, lapses, stays) => {
  const g = now(file, key); expect(g, all(file).map((x) => x.key).join()).toBeTruthy();
  const open = g.key.startsWith("note:") ? "check" : "missing", mark = { [key]: { by: "Lee Sample", reason: "Read it", on: "2026-12-30", seen: g.seen } }, at = (f: File) => all(f, mark).find((x) => x.key === key)!;
  expect(at(file)).toMatchObject({ state: "accepted", before: null });
  for (const [what, change] of Object.entries({ ...stays, "every name": (f: File) => ({ ...f, people: f.people.map((p) => ({ ...p, name: `New ${p.name}` })) }) })) expect(at(change(file)), what).toMatchObject({ state: "accepted" });
  for (const [what, change] of Object.entries(lapses)) { expect(at(change(file)), what).toMatchObject({ state: open, before: { key, by: "Lee Sample", on: "2026-12-30" } }); expect(at(change(file)).seen, what).not.toBe(g.seen); }
  if (open === "check") return;
  // A paper is the same, but when it lapses the office still has it.
  const paper = { [key]: [{ name: "Folder 1", seen: g.seen }] }, held = (f: File) => all(f, {}, paper).find((x) => x.key === key)!;
  expect(held(file).state).toBe("backed");
  for (const [what, change] of Object.entries(lapses)) expect(held(change(file)), what).toMatchObject({ state: "check", before: { papers: ["Folder 1"] } });
});

test("a widow of two husbands who both owned land: two points, on Proof and on paper, and a mark covers one", async () => {
  const f = new Family("SC").p("h1", "1955-01-01", { sex: "m", name: "Abel Dunn" }).p("h2", "1975-01-01", { sex: "m", name: "Cole Dunn" }).p("w", "", { sex: "f", name: "Wilma Dunn" }).kids(["h1"], ["a"]).kids(["h2"], ["b"]).wed("h1", "w").wed("h2", "w").file;
  f.owners = [{ person: "h1", share: "1/2" }, { person: "h2", share: "1/2" }];
  const plain = (l: { id: string }[]) => l.map((x) => ({ ...x, id: x.id.replace(/[<+]/, "-") }));
  const d = readDoc({ ...f, births: plain(f.births), marriages: plain(f.marriages), name: "Lot 9" }), two = (g: Gap[]) => g.filter((x) => x.key.startsWith("note:dower")).map((x) => [x.key, x.state]), flat = async (what: "missing" | "shares", x: typeof d) => words((await print(what, x, "2027-01-01", "Office")).data as Uint8Array).then((t) => t.replace(/\s+/g, " "));
  const says = ["Abel Dunn", "Cole Dunn"].map((n) => `${n} died before May 22, 1984, so Wilma Dunn could ask for dower`);
  expect(two(answer(d).gaps).sort()).toEqual([["note:dower:w:h1", "check"], ["note:dower:w:h2", "check"]]);
  for (const s of says) expect(await flat("missing", d)).toContain(s);
  const one = readDoc({ ...d, accepted: { "note:dower:w:h1": { by: "Lee Sample", reason: "Read the file", on: "2026-12-30" } } });
  expect(two(answer(one).gaps).sort()).toEqual([["note:dower:w:h1", "accepted"], ["note:dower:w:h2", "check"]]);
  const t = await flat("missing", one), open = t.slice(t.indexOf("Points to check"), t.indexOf("Accepted without a paper"));
  expect(open).toContain(says[1]); expect(open).not.toContain(says[0]); expect(await flat("shares", one)).toContain(says[0]);
});

test("the other points about two people also come once for each pair, and a father's two reasons stand in one point", () => {
  const two = (f: File, kind: string) => all(f).filter((g) => g.key.startsWith(`note:${kind}:`)).map((g) => g.title);
  const own = (f: Family) => { f.file.owners = [{ person: "o1", share: "1/2" }, { person: "o2", share: "1/2" }]; return f.file; };
  const pair = (died: [string, string], kid: object, more = {}) => own(new Family("SC").p("o1", died[0], { sex: "m" }).p("o2", died[1], { sex: "f" }).p("k", "", kid).kids(["o1", "o2"], ["k"], more).kids(["o1", "o2"], ["l"]));
  const late = pair(["2000-05-05", "2000-05-30"], { born: "2000-08-01" }); expect(two(late, "afterborn")).toHaveLength(2);
  expect(two(pair(["1970-05-05", "1975-05-05"], {}, { how: "adopted" }), "adoption")).toHaveLength(2);
  expect(two(own(new Family("SC").p("o1", "2000-05-05").p("o2", "2000-05-06").p("k", "2000-05-07").kids(["o1", "o2"], ["k", "l"])), "hours").filter((t) => t.startsWith("k died"))).toHaveLength(2);
  // The father died under the old rule, and his mother after it ended.
  const f = own(new Family("SC").p("o1", "1970-05-05", { sex: "m" }).p("o2", "1990-05-05", { sex: "f" }).kids(["o2"], ["o1", "sis"]).kids(["o1"], ["k"], { how: "unmarried" }).kids(["o1"], ["l"])), told = two(f, "paternity");
  expect(told).toHaveLength(1); expect(told[0]).toMatch(/inherit through the mother only\..*nothing yet proves/);
  // A mark from before the update was given for the first reason only.
  const key = "note:paternity:k<o1", d = readDoc({ ...f, births: f.births.map((b) => ({ ...b, id: b.id.replace("<", "-") })), name: "x", accepted: { [key.replace("<", "-")]: { by: "Lee", reason: "Asked" } } });
  expect(since(answer(d).gaps.find((g) => g.key.startsWith("note:paternity"))!)).toBe("Lee checked this. The file has changed since, so it has to be checked again.");
});

test("papers say that a mark or a paper has to be checked again, and the family is asked only for what nobody has", async () => {
  const f = { ...wife(), marriages: [] }, base = readDoc({ ...f, births: f.births.map((b) => ({ ...b, id: "b1" })), name: "Lot 9", accepted: { "death:owner": { by: "Lee Sample", reason: "Saw the stone", on: "2026-12-30" } }, papers: [{ id: "p", name: "Family Bible", facts: ["birth:b1", "family:owner"] }] });
  const d = birth("b1", { how: "adopted" })(person("owner", { died: "1971-05-05" })(base)) as typeof base, flat = async (what: "missing" | "shares" | "affidavit" | "tree") => (await words((await print(what, d, "2027-01-01", "Office")).data as Uint8Array)).replace(/\s+/g, " ");
  const miss = await flat("missing");
  for (const s of ["Lee Sample accepted this without a paper on December 30, 2026. The file has changed since", "Family Bible backed this before the file changed. Check that it shows what is entered now.", "1 fact changed after a paper was linked to it"]) expect(miss).toContain(s);
  expect(miss.slice(miss.indexOf("Papers we have"))).not.toContain("a is owner's child");
  expect(await flat("shares")).toContain("owner died May 5, 1971. To be checked again. Before the file changed: accepted without a paper by Lee Sample on December 30, 2026. Saw the stone".replace("died May", "died on May"));
  const aff = await flat("affidavit"); expect(aff).toContain("May 5, 1971 [no paper yet]"); expect(aff).toContain("adopted [paper to be checked again]"); expect(await flat("tree")).toContain("[proof to check again]");
  // What the family's page asks for.
  const asked = answer(d).missing.filter((g) => g.state === "missing").map((g) => g.key); expect(asked).toContain("death:owner"); expect(asked).not.toContain("birth:b1");
});
