import { describe, expect, test } from "vitest";
import { type File, frac, one, same, settle, show, sum, versions } from "@/engine";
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
