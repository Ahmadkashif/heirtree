import { describe, expect, test } from "vitest";
import { type File, frac, gaps, noteKey, one, same, settle, show, sum, versions } from "@/engine";
import { Family } from "@/site/family";

/** "wife 1/3, son 2/3", stopped shares as "?name". Every answer must account for the whole. */
export const shares = (file: File) => {
  const s = settle(file);
  expect(same(sum([...s.owners, ...s.open].map((x) => x.share)), sum(file.owners.map((o) => { const [n, d = "1"] = o.share.split("/"); return frac(+n, +d); })))).toBe(true);
  return [...s.owners.map((o) => `${o.person} ${show(o.share)}`).sort(), ...s.open.map((o) => `?${o.person} ${show(o.share)}`)].join(", ");
};
const parents = (f: Family, mum = "1930", dad = "1931") => f.p("mum", mum, { sex: "f" }).p("dad", dad, { sex: "m" }).wed("mum", "dad");

/** The ordinary families, for a death under every version of the law. The answers were worked out by hand from the texts named in rules.ts. */
const inside: Record<string, string> = { sc1945: "1960-05-05", sc1987: "1989-05-05", sc1990: "2015-05-05", va1923: "1950-05-05", va1956: "1970-08-05", va1977: "1980-05-05", va1982: "1985-05-05", va1991: "2015-05-05" };
const table: Record<string, Record<string, string>> = {
  "spouse and three children of both": { sc1945: "a 2/9, b 2/9, c 2/9, wife 1/3", sc1987: "a 1/6, b 1/6, c 1/6, wife 1/2", sc1990: "a 1/6, b 1/6, c 1/6, wife 1/2", va1923: "a 1/3, b 1/3, c 1/3", va1956: "a 1/3, b 1/3, c 1/3", va1977: "a 2/9, b 2/9, c 2/9, wife 1/3", va1982: "wife all", va1991: "wife all" },
  "spouse and one child of both": { sc1945: "a 1/2, wife 1/2", sc1987: "a 1/2, wife 1/2", sc1990: "a 1/2, wife 1/2", va1923: "a all", va1956: "a all", va1977: "a 2/3, wife 1/3", va1982: "wife all", va1991: "wife all" },
  "spouse, a child of both and a child from before": { sc1945: "a 1/3, old 1/3, wife 1/3", sc1987: "a 1/4, old 1/4, wife 1/2", sc1990: "a 1/4, old 1/4, wife 1/2", va1923: "a 1/2, old 1/2", va1956: "a 1/2, old 1/2", va1977: "a 1/3, old 1/3, wife 1/3", va1982: "a 1/3, old 1/3, wife 1/3", va1991: "a 1/3, old 1/3, wife 1/3" },
  "two children, and two grandchildren of a dead one": { sc1945: "a 1/3, b 1/3, g1 1/6, g2 1/6", sc1987: "a 1/3, b 1/3, g1 1/6, g2 1/6", sc1990: "a 1/3, b 1/3, g1 1/6, g2 1/6", va1923: "a 1/3, b 1/3, g1 1/6, g2 1/6", va1956: "a 1/3, b 1/3, g1 1/6, g2 1/6", va1977: "a 1/3, b 1/3, g1 1/6, g2 1/6", va1982: "a 1/3, b 1/3, g1 1/6, g2 1/6", va1991: "a 1/3, b 1/3, g1 1/6, g2 1/6" },
  "only grandchildren, one from one child and three from another": { sc1945: "g1 1/2, h1 1/6, h2 1/6, h3 1/6", sc1987: "g1 1/4, h1 1/4, h2 1/4, h3 1/4", sc1990: "g1 1/4, h1 1/4, h2 1/4, h3 1/4", va1923: "g1 1/4, h1 1/4, h2 1/4, h3 1/4", va1956: "g1 1/4, h1 1/4, h2 1/4, h3 1/4", va1977: "g1 1/4, h1 1/4, h2 1/4, h3 1/4", va1982: "g1 1/4, h1 1/4, h2 1/4, h3 1/4", va1991: "g1 1/4, h1 1/4, h2 1/4, h3 1/4" },
  "spouse only": { sc1945: "wife all", sc1987: "wife all", sc1990: "wife all", va1923: "wife all", va1956: "wife all", va1977: "wife all", va1982: "wife all", va1991: "wife all" },
  "spouse, two parents and a sister": { sc1945: "dad 1/6, mum 1/6, sis 1/6, wife 1/2", sc1987: "wife all", sc1990: "wife all", va1923: "dad 1/2, mum 1/2", va1956: "wife all", va1977: "wife all", va1982: "wife all", va1991: "wife all" },
  "two parents and a sister": { sc1945: "dad 1/3, mum 1/3, sis 1/3", sc1987: "dad 1/2, mum 1/2", sc1990: "dad 1/2, mum 1/2", va1923: "dad 1/2, mum 1/2", va1956: "dad 1/2, mum 1/2", va1977: "dad 1/2, mum 1/2", va1982: "dad 1/2, mum 1/2", va1991: "dad 1/2, mum 1/2" },
  "one parent and nobody else": { sc1945: "?owner all", sc1987: "mum all", sc1990: "mum all", va1923: "mum all", va1956: "mum all", va1977: "mum all", va1982: "mum all", va1991: "mum all" },
  "a sister and two children of a dead brother": { sc1945: "n1 1/4, n2 1/4, sis 1/2", sc1987: "n1 1/4, n2 1/4, sis 1/2", sc1990: "n1 1/4, n2 1/4, sis 1/2", va1923: "n1 1/4, n2 1/4, sis 1/2", va1956: "n1 1/4, n2 1/4, sis 1/2", va1977: "n1 1/4, n2 1/4, sis 1/2", va1982: "n1 1/4, n2 1/4, sis 1/2", va1991: "n1 1/4, n2 1/4, sis 1/2" },
  "a whole sister and a half brother": { sc1945: "sis all", sc1987: "sis all", sc1990: "halfbro 1/2, sis 1/2", va1923: "halfbro 1/3, sis 2/3", va1956: "halfbro 1/3, sis 2/3", va1977: "halfbro 1/3, sis 2/3", va1982: "halfbro 1/3, sis 2/3", va1991: "halfbro 1/3, sis 2/3" },
  "an aunt on each side, and two children of a dead uncle on mum's side": { sc1945: "c1 1/6, c2 1/6, daunt 1/3, maunt 1/3", sc1987: "c1 1/8, c2 1/8, daunt 1/2, maunt 1/4", sc1990: "c1 1/8, c2 1/8, daunt 1/2, maunt 1/4", va1923: "c1 1/8, c2 1/8, daunt 1/2, maunt 1/4", va1956: "c1 1/8, c2 1/8, daunt 1/2, maunt 1/4", va1977: "c1 1/8, c2 1/8, daunt 1/2, maunt 1/4", va1982: "c1 1/8, c2 1/8, daunt 1/2, maunt 1/4", va1991: "c1 1/8, c2 1/8, daunt 1/2, maunt 1/4" },
  "nobody at all": Object.fromEntries(versions.map((v) => [v.id, "?owner all"])),
};
const build: Record<string, (f: Family) => Family> = {
  "spouse and three children of both": (f) => f.p("wife", "", { sex: "f" }).wed("owner", "wife").kids(["owner", "wife"], ["a", "b", "c"]),
  "spouse and one child of both": (f) => f.p("wife", "", { sex: "f" }).wed("owner", "wife").kids(["owner", "wife"], ["a"]),
  "spouse, a child of both and a child from before": (f) => f.p("wife", "", { sex: "f" }).p("first", "1940", { sex: "f" }).wed("owner", "first").wed("owner", "wife").kids(["owner", "wife"], ["a"]).kids(["owner", "first"], ["old"]),
  "two children, and two grandchildren of a dead one": (f) => f.kids(["owner"], ["a", "b"]).p("dead", "1941").kids(["owner"], ["dead"]).kids(["dead"], ["g1", "g2"]),
  "only grandchildren, one from one child and three from another": (f) => f.p("x", "1941").p("y", "1942").kids(["owner"], ["x", "y"]).kids(["x"], ["g1"]).kids(["y"], ["h1", "h2", "h3"]),
  "spouse only": (f) => f.p("wife", "", { sex: "f" }).wed("owner", "wife"),
  "spouse, two parents and a sister": (f) => f.p("wife", "", { sex: "f" }).wed("owner", "wife").p("mum", "", { sex: "f" }).p("dad", "", { sex: "m" }).kids(["mum", "dad"], ["owner", "sis"]),
  "two parents and a sister": (f) => f.p("mum", "", { sex: "f" }).p("dad", "", { sex: "m" }).kids(["mum", "dad"], ["owner", "sis"]),
  "one parent and nobody else": (f) => f.p("mum", "", { sex: "f" }).p("dad", "1931", { sex: "m" }).kids(["mum", "dad"], ["owner"]),
  "a sister and two children of a dead brother": (f) => parents(f).p("bro", "1941").kids(["mum", "dad"], ["owner", "sis", "bro"]).kids(["bro"], ["n1", "n2"]),
  "a whole sister and a half brother": (f) => parents(f).p("other", "1920", { sex: "f" }).kids(["mum", "dad"], ["owner", "sis"]).kids(["other", "dad"], ["halfbro"]),
  "an aunt on each side, and two children of a dead uncle on mum's side": (f) => parents(f).p("mg", "1901", { sex: "f" }).p("mgf", "1902", { sex: "m" }).p("dg", "1901", { sex: "f" }).p("dgf", "1902", { sex: "m" }).p("unc", "1940").kids(["mum", "dad"], ["owner"]).kids(["mg", "mgf"], ["mum", "maunt", "unc"]).kids(["dg", "dgf"], ["dad", "daunt"]).kids(["unc"], ["c1", "c2"]),
  "nobody at all": (f) => f,
};
describe.each(versions)("$name ($from)", (v) => {
  test.each(Object.keys(table))("%s", (family) => {
    const f = build[family](new Family(v.state).p("owner", inside[v.id], { sex: "m", born: "1900" }));
    expect(shares(f.file)).toBe(table[family][v.id]);
    if (family !== "nobody at all" && !table[family][v.id].startsWith("?")) expect(settle(f.file).steps[0].rule).toBe(v.id);
  });
  test("begins and ends on the right day", () => {
    const at = (died: string) => settle(new Family(v.state).p("owner", died).p("wife").wed("owner", "wife").file).steps[0].rule;
    expect(at(v.from)).toBe(v.id);
    if (v.to) expect(at(v.to)).toBe(v.id);
  });
});

describe("life use in Virginia", () => {
  test("1/3 with children until 1977, all without children before July 1956", () => {
    const life = (died: string, kids: boolean) => { const f = new Family("VA").p("owner", died, { sex: "m" }).p("wife", "", { sex: "f" }).wed("owner", "wife").p("mum", "", { sex: "f" }).p("dad", "1901", { sex: "m" }).kids(["mum", "dad"], ["owner"]); if (kids) f.kids(["owner", "wife"], ["a"]); return settle(f.file).life.map((l) => `${l.holder} ${show(l.share)}`).join(); };
    expect([life("1950-01-01", true), life("1950-01-01", false), life("1970-01-01", true), life("1970-01-01", false), life("1978-01-01", true)]).toEqual(["wife 1/3", "wife all", "wife 1/3", "", ""]);
  });
  test("it ends when the holder dies", () => {
    const f = new Family("VA").p("owner", "1950-01-01").p("wife", "1960-01-01").wed("owner", "wife").kids(["owner", "wife"], ["a", "b"]);
    expect(settle(f.file).life).toEqual([]);
    expect(shares(f.file)).toBe("a 1/2, b 1/2");
  });
});

describe("hard cases", () => {
  const sc = (died = "2015-05-05") => new Family("SC").p("owner", died, { sex: "m" });
  test("three deaths, each under the law of its own day", () => {
    const f = sc("1962-04-02").p("rosa", "1988-09-10", { sex: "f" }).p("joe", "2004-01-20").p("ann", "", { sex: "f" }).wed("owner", "rosa").wed("joe", "ann").kids(["owner", "rosa"], ["joe", "mae", "sam"]).kids(["joe", "ann"], ["marie", "paul"]);
    // Rosa 1/3 and 2/9 each; Rosa's 1/3 to three children: 1/3 each; Joe's 1/3: Ann 1/6, children 1/12.
    expect(shares(f.file)).toBe("ann 1/6, mae 1/3, marie 1/12, paul 1/12, sam 1/3");
  });
  test("a death within five days counts as dying first, and outside it does not", () => {
    const f = (d: string) => shares(sc("2015-05-05").p("son", d).p("w").wed("son", "w").kids(["owner"], ["son", "girl"]).file);
    expect(f("2015-05-07")).toBe("girl all");
    expect(f("2015-05-20")).toBe("girl 1/2, w 1/2");
  });
  test("the five days are not asked before the law had them", () => {
    expect(shares(sc("1980-05-05").p("son", "1980-05-07").p("w").wed("son", "w").kids(["owner"], ["son", "girl"]).file)).toBe("girl 3/4, w 1/4"); // the son's half: 1/2 to his wife, 1/2 to his sister
    expect(shares(sc("1980-05-05").p("son", "1980-05-05").kids(["owner"], ["son", "girl"]).file)).toBe("?owner all");
  });
  test("the five days give way when the state would take the land", () => {
    expect(shares(sc().p("son", "2015-05-07").p("w").wed("son", "w").kids(["owner"], ["son"]).file)).toBe("w all");
  });
  test("a year is enough, and the day is asked for only when it matters", async () => {
    const { dateMatters } = await import("@/engine");
    const f = (died: string) => sc(died).p("wife").wed("owner", "wife").kids(["owner", "wife"], ["a", "b"]).file;
    expect(dateMatters(f("1974"), settle(f("1974")))).toEqual([]);
    expect(dateMatters(f("1987"), settle(f("1987"))).map((x) => show(x.share))).toEqual(["1/6"]);
  });
  test("two deaths known only by the same year stop and ask", () => { expect(shares(sc("1974").p("son", "1974").kids(["owner"], ["son", "girl"]).file)).toBe("?owner all"); });
  test("a child with no known death date stops only when the owner's death needs it", () => {
    expect(shares(sc().p("son", "", { life: "dead" }).kids(["owner"], ["son", "girl"]).file)).toBe("?owner all");
  });
  test("divorce, by its date", () => {
    const f = (to: string) => shares(sc().p("wife").wed("owner", "wife", { end: "divorce", to }).kids(["owner", "wife"], ["a"]).file);
    expect([f("2001"), f("2016"), f("")]).toEqual(["a all", "a 1/2, wife 1/2", "?owner all"]);
  });
  test("an annulled marriage gives nothing", () => { expect(shares(sc().p("wife").wed("owner", "wife", { end: "annulled" }).kids(["owner", "wife"], ["a"]).file)).toBe("a all"); });
  test("two open marriages stop and ask", () => { expect(shares(sc().p("w1").p("w2").wed("owner", "w1").wed("owner", "w2").file)).toBe("?owner all"); });
  test("children of unmarried parents", () => {
    const via = (sex: "f" | "m", died: string, paternity: "proved" | "unknown" | "no", state: "SC" | "VA" = "SC") => shares(new Family(state).p("owner", died, { sex }).kids(["owner"], ["a"]).kids(["owner"], ["b"], { how: "unmarried", paternity }).file);
    expect(via("f", "1960", "unknown")).toBe("a 1/2, b 1/2");
    expect(via("m", "1974-01-01", "proved")).toBe("a all");
    expect(via("m", "1977-04-26", "proved")).toBe("a all");
    expect(via("m", "1977-04-27", "proved")).toBe("a 1/2, b 1/2");
    expect(via("m", "1978-06-30", "proved", "VA")).toBe("a all");
    expect(via("m", "1978-07-01", "proved", "VA")).toBe("a 1/2, b 1/2");
    expect(via("m", "2010", "unknown")).toBe("a all");
    expect(via("m", "2010", "no")).toBe("a all");
  });
  test("an adopted child leaves the family of birth, unless a stepparent adopted", () => {
    const f = (wed: boolean) => { const x = sc().p("step").kids(["owner"], ["a", "b"]).kids(["step"], ["b"], { how: "adopted" }); if (wed) x.p("wife2"); if (wed) x.wed("owner", "step"); return x; };
    expect(shares(f(false).file)).toBe("a all");
    expect(shares(f(true).file)).toBe("a 1/4, b 1/4, step 1/2");
    expect(shares(sc().kids(["owner"], ["a"]).kids(["owner"], ["b"], { how: "adopted" }).file)).toBe("a 1/2, b 1/2");
  });
  test("a child on the way counts, a later one does not", () => {
    const f = (born: string) => shares(sc().kids(["owner"], ["a"]).p("late", "", { born }).kids(["owner"], ["late"]).file);
    expect([f("2015-11-01"), f("2017-01-01")]).toEqual(["a 1/2, late 1/2", "a all"]);
  });
  test("a will stops the rules until someone records who takes", () => {
    const f = new Family("SC").p("owner", "1999-01-01", { will: "will" }).kids(["owner"], ["a", "b"]).p("friend");
    expect(shares(f.file)).toBe("?owner all");
    f.file.rulings.push({ id: "r", death: "owner", shares: [{ person: "a", share: "1/4" }, { person: "friend", share: "3/4" }], reason: "Will, probate file 99-12", by: "J. Hart" });
    expect(shares(f.file)).toBe("a 1/4, friend 3/4");
    f.file.rulings[0].shares.pop();
    expect(shares(f.file)).toBe("?owner all");
  });
  test("a death before the law we read stops, and a recorded answer carries on", () => {
    const f = new Family("VA").p("owner", "1910").p("son", "1950").kids(["owner"], ["son"]).kids(["son"], ["x", "y"]);
    expect(shares(f.file)).toBe("?owner all");
    f.file.rulings.push({ id: "r", death: "owner", shares: [{ person: "son", share: "1" }], reason: "Only child", by: "J. Hart" });
    expect(shares(f.file)).toBe("x 1/2, y 1/2");
  });
  test("deeds move what was held on that day", () => {
    const f = sc("1995-01-01").kids(["owner"], ["a", "b"]).p("buyer");
    f.file.deeds.push({ id: "d1", date: "1990", from: "a", to: "buyer", part: "all", note: "" }, { id: "d2", date: "1999", from: "a", to: "buyer", part: "1/2", note: "" });
    expect(shares(f.file)).toBe("a 1/4, b 1/2, buyer 1/4");
    expect(settle(f.file).notes.map((n) => n.kind)).toContain("deed");
  });
  describe("deeds with the same written date", () => {
    type D = [from: string, to: string, part?: string, date?: string];
    /** Ann and Bo each got half in 1980. Cy, Di and Ed hold nothing until a deed. */
    const on = (...l: D[]) => { const f = sc("1980-01-01").kids(["owner"], ["ann", "bo"]).p("cy").p("di").p("ed"); f.file.deeds.push(...l.map(([from, to, part = "all", date = "1990-03-12"], i) => ({ id: `d${i + 1}`, date, from, to, part, note: "" }))); return f.file; };
    const key = (f: File) => { const n = settle(f).notes.find((x) => /^(order|first)$/.test(x.kind))!; return { [noteKey(n)]: { by: "Lee", reason: "Read the index", seen: n.seen } }; }, points = (f: File, accepted: ReturnType<typeof key>) => gaps(f, settle(f), { papers: {}, accepted }).filter((g) => /^note:(order|first):/.test(g.key)), state = (f: File, k: ReturnType<typeof key>) => points(f, k).map((g) => g.state);
    const notes = (file: File) => settle(file).notes.filter((n) => /^(order|first)$/.test(n.kind)).map((n) => `${n.kind} ${n.about}`);
    test("a person gives after receiving, whatever was typed first", () => {
      for (const l of [[["di", "ed"], ["cy", "di"], ["ann", "cy"]], [["cy", "di"], ["di", "ed"], ["ann", "cy"]], [["di", "ed"], ["ann", "cy"], ["cy", "di"]]] as D[][]) { expect(shares(on(...l))).toBe("bo 1/2, ed 1/2"); expect(notes(on(...l))).toEqual(["first d3"]); }
      const s = settle(on(["cy", "di"], ["ann", "cy"])), n = s.notes.find((x) => x.kind.startsWith("first"))!;
      expect(n.text).toBe("We follow the 2 deeds dated March 12, 1990 so that each person receives before giving: ann to cy, then cy to di. That gives: di 1/2, cy nothing. In the order they were typed it would be: di nothing, cy 1/2.");
      expect(s.steps.filter((x) => x.kind === "deed").map((x) => x.person)).toEqual(["ann", "cy"]);
      // Typed in that order already: nothing changes, so there is nothing to say.
      expect(notes(on(["ann", "cy"], ["cy", "di"], ["di", "ed"]))).toEqual([]);
      // Two people give to one before that one gives. Either of them can be first.
      expect(shares(on(["cy", "di"], ["ann", "cy"], ["bo", "cy"]))).toBe("di all");
    });
    test("several results, or none: as typed, with a note", () => {
      expect(shares(on(["ann", "cy", "1/2"], ["ann", "di"]))).toBe("bo 1/2, cy 1/4, di 1/4"); expect(shares(on(["ann", "di"], ["ann", "cy", "1/2"]))).toBe("bo 1/2, di 1/2");
      const both = on(["ann", "cy", "1/2"], ["ann", "di"]); expect(notes(both)).toEqual(["order d2"]);
      expect(settle(both).notes[0].text).toBe("The order of the 2 deeds dated March 12, 1990 decides the shares. We follow them as they were typed: ann to cy, then ann to di.");
      // A circle has no order in which each receives first.
      expect(shares(on(["ann", "bo"], ["bo", "ann"]))).toBe("ann all"); expect(shares(on(["bo", "ann"], ["ann", "bo"]))).toBe("bo all"); expect(notes(on(["ann", "bo"], ["bo", "ann"]))).toEqual(["order d2"]);
    });
    test("both results are the final ones, also after a later death", () => {
      const f = on(["cy", "di"], ["ann", "cy"]); f.people.push({ ...f.people.find((p) => p.id === "cy")!, id: "kid", name: "kid" }); f.births.push({ id: "k", child: "kid", parent: "di", how: "married", paternity: "unknown" }); Object.assign(f.people.find((p) => p.id === "di")!, { life: "dead", died: "1999-01-01", sex: "f" });
      expect(settle(f).notes.find((n) => n.kind.startsWith("first"))!.text).toContain("That gives: kid 1/2, cy nothing. In the order they were typed it would be: kid nothing, cy 1/2.");
    });
    test("a mark stops counting when the deeds, their order or the shares change", () => {
      for (const l of [[["cy", "di"], ["ann", "cy"]], [["ann", "cy", "1/2"], ["ann", "di"]]] as D[][]) {
        const f = on(...l), k = key(f); expect(state(f, k)).toEqual(["accepted"]);
        // A new name or another person's death changes nothing here.
        expect(state({ ...f, people: f.people.map((p) => (p.id === "ann" ? { ...p, name: "Anna" } : p.id === "bo" ? { ...p, life: "dead", died: "1999" } : p)) }, k)).toEqual(["accepted"]);
        const one = f.deeds[0], two = f.deeds[1];
        for (const deeds of [[{ ...one, part: "1/3" }, two], [one, { ...two, from: "bo", to: one.from }], [...f.deeds, { ...two, id: "d9", from: "di", to: "ed" }], [{ ...one, date: "1990-04-01" }, { ...two, date: "1990-04-01" }]]) expect(state({ ...f, deeds }, k), JSON.stringify(deeds)).toEqual(["check"]);
        if (l[0][0] === "ann") expect(state({ ...f, deeds: [two, one] }, k)).toEqual(["check"]);
        // Ann held more that day: a third child of the owner is taken out.
        expect(state({ ...f, births: f.births.filter((b) => b.child !== "bo") }, k)).toEqual(["check"]);
      }
    });
    test("a mark that no longer counts is named on the point that took its place, whichever deed is added or removed", () => {
      const f = on(["cy", "di"], ["ann", "cy"]), k = key(f), [one, two] = f.deeds, old = { by: "Lee" };
      for (const deeds of [[one, two, { ...two, id: "d9", from: "di", to: "ed" }], [one, { ...two, id: "d9", part: "1/2" }], [{ ...one, id: "d9", part: "1/2" }, two]]) expect(points({ ...f, deeds }, k), JSON.stringify(deeds)).toMatchObject([{ state: "check", before: old }]);
      expect(points({ ...f, deeds: [{ ...one, id: "d8" }, { ...two, id: "d9" }] }, k)).toMatchObject([{ state: "check", before: null }]);
    });
    test("sixty such days are worked out at once", () => {
      const l: D[] = Array.from({ length: 60 }, (_, i) => `19${30 + i}-03-12`).flatMap((date, i) => (i % 2 ? [["ann", "cy", "1/2", date], ["di", "ann", "1/2", date]] : [["cy", "di", "1/2", date], ["ann", "cy", "1/2", date]]) as D[]), f = on(...l);
      f.people.find((p) => p.id === "owner")!.died = "1929-11-01"; f.state = "VA";
      const at = performance.now(); expect(notes(f).length).toBeGreaterThan(50); gaps(f, settle(f), { papers: {}, accepted: {} }); expect(performance.now() - at).toBeLessThan(5000);
    });
    test("no note when the order can't matter", () => {
      for (const l of [[["ann", "cy"], ["bo", "di"]], [["ann", "cy"], ["bo", "cy"]], [["ann", "cy", "1/2"], ["ann", "cy", "1/3"]], [["cy", "di"], ["cy", "ed"]], [["cy", "di"], ["di", "cy"]]] as D[][]) expect(notes(on(...l)), JSON.stringify(l)).toEqual([]);
      expect(notes(on(["cy", "di", "all", "1990-03-13"], ["ann", "cy"]))).toEqual([]);
    });
    test("only a year or a month: never put in another order, but the note is there", () => {
      for (const date of ["1990", "1990-03"]) {
        const back = on(["cy", "di", "all", date], ["ann", "cy", "all", date]);
        expect(shares(back)).toBe("bo 1/2, cy 1/2"); expect(notes(back)).toEqual(["order d2"]);
        expect(notes(on(["ann", "cy", "all", date], ["cy", "di", "all", date]))).toEqual(["order d2"]);
        expect(notes(on(["ann", "cy", "all", date], ["bo", "di", "all", date]))).toEqual([]);
      }
    });
    test("deeds that have nothing to do with each other are judged apart", () => {
      const l = on(["cy", "di"], ["bo", "ed", "1/2"], ["ann", "cy"], ["bo", "owner", "1/2"]);
      expect(notes(l).sort()).toEqual(["first d3", "order d4"]); expect(shares(l)).toContain("di 1/2"); expect(shares(l)).toContain("ed 1/4");
    });
    test("somebody who held a share before: both orders are possible, so as typed, with both results", () => {
      const back = on(["bo", "di"], ["ann", "bo"]), right = on(["ann", "bo"], ["bo", "di"]);
      expect(shares(back)).toBe("bo 1/2, di 1/2"); expect(notes(back)).toEqual(["order d2"]);
      expect(settle(back).notes[0].text).toBe("The order of the 2 deeds dated March 12, 1990 decides the shares. We follow them as they were typed: bo to di, then ann to bo. That gives: bo 1/2, di 1/2. If each person received before giving, it would be: bo nothing, di all.");
      // Typing them the other way round is all it takes to correct the order, and the point stays.
      expect(shares(right)).toBe("di all"); expect(notes(right)).toEqual(["order d2"]); expect(settle(right).notes[0].text).toMatch(/ann to bo, then bo to di\.$/);
      // One group with both kinds of people: Cy held nothing, Bo did.
      const mixed = on(["cy", "di"], ["bo", "cy"], ["ann", "bo"]); expect(shares(mixed)).toBe("bo 1/2, cy 1/2"); expect(notes(mixed)).toEqual(["order d3"]);
      // Held a share once, but sold it all before that day.
      const sold = on(["bo", "ed", "all", "1985-01-01"], ["bo", "di"], ["ann", "bo"]); expect(shares(sold)).toBe("di 1/2, ed 1/2"); expect(notes(sold)).toEqual(["first d3"]);
    });
    test("random days: no order that changes the shares goes without a note", () => {
      let seed = 7; const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n, who = ["ann", "bo", "cy", "di", "ed"];
      const orders = <T,>(l: T[]): T[][] => (l.length < 2 ? [l] : l.flatMap((x, i) => orders(l.filter((_, k) => k !== i)).map((r) => [x, ...r])));
      const plain = (l: D[]) => shares(on(...l.map(([a, b, p], i) => [a, b, p, `1990-03-${10 + i}`] as D)));
      const joined = (l: D[]) => { const in1 = [l[0]]; for (const x of in1) for (const y of l) if (!in1.includes(y) && (x[0] === y[0] || x[1] === y[0] || x[0] === y[1])) in1.push(y); return in1.length === l.length; };
      const count = { first: 0, typed: 0, none: 0 };
      for (let k = 0; k < 1000; k++) {
        const date = rnd(4) ? "1990-03-12" : "1990", l: D[] = Array.from({ length: 2 + rnd(3) }, () => { const a = rnd(5); return [who[a], who[(a + 1 + rnd(4)) % 5], rnd(2) ? "all" : "1/2", date]; });
        if (!joined(l)) continue;
        // Ann and Bo held a share before that day. If one of them also receives on it, every order is possible.
        const held = l.some((x) => ["ann", "bo"].includes(x[0]) && l.some((y) => y[1] === x[0])), fits = orders(l).filter((o) => o.every((x, i) => o.slice(i + 1).every((y) => y[1] !== x[0])));
        const free = date === "1990" || held || !fits.length, results = new Set((free ? orders(l) : fits).map(plain)), file = on(...l), got = shares(file), told = notes(file), at = JSON.stringify(l);
        if (results.size > 1) { expect(told.map((n) => n.split(" ")[0]), at).toEqual(["order"]); expect(got, at).toBe(plain(l)); count.typed++; continue; }
        if (free) expect(got, at).toBe(plain(l)); else if (!told.some((n) => n.startsWith("order"))) expect(got, at).toBe([...results][0]);
        if (got !== plain(l)) { expect(told.map((n) => n.split(" ")[0]), at).toEqual(["first"]); count.first++; } else if (!told.length) count.none++;
      }
      for (const n of Object.values(count)) expect(n).toBeGreaterThan(20);
    });
  });
  describe("a deed known only by its year or month", () => {
    type D = [from: string, to: string, date: string, part?: string];
    /** Ann and Bo each got half in 1980. Kim is Bo's child. Cy and Di hold nothing until a deed. */
    const with1 = (deeds: D[], died: Record<string, string> = {}) => { const f = sc("1980-01-01").kids(["owner"], ["ann", "bo"]).kids(["bo"], ["kim"]).p("cy").p("di"); for (const [id, on] of Object.entries(died)) Object.assign(f.file.people.find((p) => p.id === id)!, { life: "dead", died: on }); f.file.deeds.push(...deeds.map(([from, to, date, part = "all"], i) => ({ id: `d${i + 1}`, date, from, to, part, note: "" }))); return f.file; };
    const points = (f: File) => gaps(f, settle(f), { papers: {}, accepted: {} }).filter((g) => /^date:d\d/.test(g.key)).map((g) => `${g.title}. ${g.get} ${show(g.share)}`);
    test("a death or another deed on the other side of it", () => {
      // Kim sold in 1990, and Bo, whose share Kim inherits, died in the fall of that year.
      const f = with1([["kim", "cy", "1990"]], { bo: "1990-10-01" });
      expect(points(f)).toEqual(["The exact day of kim's deed to cy changes the shares. We only have 1990. Get the recorded deed, then remove this one and add it again with the full date. 1/2"]);
      expect(shares(f)).toBe("ann 1/2, kim 1/2"); // nothing is put in another order
      expect(points(with1([["kim", "cy", "1990"]], { bo: "1991-01-01" }))).toEqual([]); expect(points(with1([["kim", "cy", "1990-09"]], { bo: "1990-10-01" }))).toEqual([]); expect(points(with1([["kim", "cy", "1990-10"]], { bo: "1990-10-12" }))).toHaveLength(1);
      // Cy passes on what Ann gave. One of the two dates is only a year.
      expect(points(with1([["ann", "cy", "1990"], ["cy", "di", "1990-09-01"]]))).toHaveLength(1); expect(points(with1([["ann", "cy", "1990-02-01"], ["cy", "di", "1990"]]))).toHaveLength(1);
      expect(points(with1([["ann", "cy", "1989-12-31"], ["cy", "di", "1990"]]))).toEqual([]); expect(points(with1([["ann", "cy", "1990"], ["bo", "di", "1990-09-01"]]))).toEqual([]);
    });
    test("nobody signs or gets a deed after they died", () => {
      expect(points(with1([["bo", "cy", "1990"]], { bo: "1990-10-01" }))).toEqual([]); expect(points(with1([["bo", "cy", "1990"]], { bo: "1990" }))).toEqual([]);
      // The middle of the year falls after Bo's death, so the deed moves nothing. It must have come first.
      expect(points(with1([["bo", "cy", "1990"]], { bo: "1990-03-01" }))).toHaveLength(1); expect(points(with1([["bo", "cy", "1990"]], { bo: "1989-03-01" }))).toEqual([]);
    });
    test("deeds of one year that touch each other have one point for their order, and one more only when something else falls between", () => {
      expect(points(with1([["ann", "cy", "1990"], ["cy", "di", "1990"]]))).toEqual([]);
      expect(points(with1([["kim", "cy", "1990"], ["cy", "di", "1990"]], { bo: "1990-10-01" }))).toEqual(["The exact days of 2 deeds change the shares: kim to cy, cy to di. We only have 1990. Get the recorded deeds, then remove these and add them again with the full date. 1/2"]);
    });
    test("random years: the point is there exactly when some day of that year gives other shares", () => {
      let seed = 11; const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n, who = ["ann", "bo", "kim", "cy", "di"], date = () => new Date(Date.UTC(1990, 0, 1 + rnd(365))).toISOString().slice(0, 10), count = [0, 0];
      for (let k = 0; k < 150; k++) {
        const some = (on: string): D => { const a = rnd(5); return [who[a], who[(a + 1 + rnd(4)) % 5], on, rnd(2) ? "all" : "1/2"]; }, rest = Array.from({ length: 1 + rnd(2) }, () => some(date())), died: Record<string, string> = rnd(2) ? { bo: date() } : {};
        const d = some("1990"), f = with1([d, ...rest], died), base = shares(f), at = JSON.stringify([d, rest, died]); let other = false;
        for (let i = 0; i < 365 && !other; i++) { const on = new Date(Date.UTC(1990, 0, 1 + i)).toISOString().slice(0, 10); if (rest.some((x) => x[2] === on) || [d[0], d[1]].some((p) => died[p] && on > died[p])) continue; other = shares(with1([[d[0], d[1], on, d[3]], ...rest], died)) !== base; }
        expect(points(f).length, at).toBe(other ? 1 : 0); count[+other]++;
      }
      for (const n of count) expect(n).toBeGreaterThan(20);
    });
  });
  test("two record owners, in common and with survivorship", () => {
    const f = () => { const x = new Family("SC").p("owner", "2001-01-01").p("wife", "2010-01-01").wed("owner", "wife").kids(["owner", "wife"], ["a"]).kids(["owner"], ["b"]); x.file.owners = [{ person: "owner", share: "1/2" }, { person: "wife", share: "1/2" }]; return x.file; };
    expect(shares(f())).toBe("a 7/8, b 1/8");
    expect(shares({ ...f(), held: "survivorship" })).toBe("a all");
  });
  test("South Carolina's old rule stops at a brother's or sister's children", () => {
    const f = (died: string) => shares(parents(sc(died)).p("bro", "1941").p("neph", "1950").kids(["mum", "dad"], ["owner", "bro", "sis"]).kids(["bro"], ["neph"]).kids(["neph"], ["grand"]).file);
    expect(f("1960-05-05")).toBe("sis all");
    expect(f("2015-05-05")).toBe("grand 1/2, sis 1/2");
  });
  test("South Carolina divides again at the next living generation, Virginia keeps to the branches", () => {
    // One child alive; the other left two dead children with one and three of their own.
    const f = (s: "SC" | "VA") => shares(new Family(s).p("owner", "2015-05-05").p("x", "1990").p("x1", "1991").p("x2", "1992").kids(["owner"], ["a", "x"]).kids(["x"], ["x1", "x2"]).kids(["x1"], ["p"]).kids(["x2"], ["q", "r", "s"]).file);
    expect(f("SC")).toBe("a 1/2, p 1/8, q 1/8, r 1/8, s 1/8");
    expect(f("VA")).toBe("a 1/2, p 1/4, q 1/12, r 1/12, s 1/12");
  });
  test("a Virginian under 21 with land from a parent stops before July 1970", () => {
    const f = (d: string) => shares(new Family("VA").p("owner", "1950-01-01").p("kid", d, { born: "1945" }).p("mum").wed("owner", "mum").kids(["owner", "mum"], ["kid", "sis"]).file);
    expect(f("1960-01-01")).toBe("sis 1/2, ?kid 1/2");
    expect(f("1980-01-01")).toBe("mum 1/2, sis 1/2");
  });
  test("a grandparent takes before aunts, except where we have not found the old words", () => {
    const f = (v: "SC" | "VA", d: string) => shares(parents(new Family(v).p("owner", d)).p("gran", "", { sex: "f" }).p("gramps", "1902", { sex: "m" }).kids(["mum", "dad"], ["owner"]).kids(["gran", "gramps"], ["mum", "aunt"]).file);
    expect([f("SC", "2015-05-05"), f("VA", "2015-05-05"), f("SC", "1960-05-05")]).toEqual(["gran all", "gran all", "?owner all"]);
  });
  test("a loop in the family does not hang", () => { const f = sc().p("x", "1990"); f.kids(["owner"], ["x"]).kids(["x"], ["owner"]); expect(() => settle(f.file)).not.toThrow(); });
  test("the whole is one", () => { expect(show(one)).toBe("all"); });
});
