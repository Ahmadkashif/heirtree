import { describe, expect, test } from "vitest";
import { type File, settle, show } from "@/engine";
import { answer, needs } from "@/product/answer";
import { readDoc } from "@/product/doc";
import { print } from "@/product/print";
import { Family } from "@/site/family";
import { words } from "../pdf-text";

const TODAY = "2027-01-02";
/** "ann 1/2, ?bo 1/2": a question mark for a share that stopped. */
const shares = (f: File) => { const s = settle(f, { on: TODAY }); return [...s.owners.map((o) => `${o.person} ${show(o.share)}`).sort(), ...s.open.map((o) => `?${o.person} ${show(o.share)}`)].join(", "); };
const doc = (f: File) => { const own = <T extends { id: string }>(l: T[]) => l.map((x) => ({ ...x, id: x.id.replace(/[+<]/g, "-") })); return readDoc({ name: "Lot 1", ...f, marriages: own(f.marriages), births: own(f.births) }); };
const at = (f: File) => answer(doc(f), TODAY);
const said = (f: File) => { const s = settle(f, { on: TODAY }); return [...s.notes.map((n) => `${n.text} ${n.get}`), ...s.open.map((o) => `${o.why} ${o.need}`)].join("\n"); };

describe("a child adopted by a stepparent", () => {
  /** Ward and Beth had Ann and Cole and divorced. Beth married Dan, who adopted Cole. */
  const ward = (state: "SC" | "VA", died: string, dan: { from?: string } = {}) => new Family(state).p("ward", died, { sex: "m" }).p("beth", "", { sex: "f" }).p("dan", "", { sex: "m" }).wed("ward", "beth", { end: "divorce", to: "1985-05-01" }).kids(["ward", "beth"], ["ann", "cole"]).wed("beth", "dan", dan).kids(["dan"], ["cole"], { how: "adopted" }).file;
  const own = (f: File): File => ({ ...f, owners: [{ person: "ward", share: "1" }] });
  test.each(["1989-07-01", "2005-03-10", "2026-09-01"])("Virginia keeps the tie to the father of birth, death on %s", (died) => {
    const f = own(ward("VA", died)); expect(shares(f)).toBe("ann 1/2, cole 1/2");
    const s = settle(f, { on: TODAY }).steps[0]; expect(s.words.join(" ")).toContain("adopted by dan"); expect(s.cites).toContain("va102");
  });
  test("for a Virginia death before the text we read, it stops and asks", () => { expect(shares(own(ward("VA", "1989-06-30")))).toBe("?ward all"); expect(said(own(ward("VA", "1980")))).toContain("attorney"); });
  test("South Carolina ends the tie, and the file says so on Shares, on Proof and on paper", async () => {
    const f = own(ward("SC", "2005-03-10")), a = at(f); expect(shares(f)).toBe("ann all");
    expect(a.s.steps[0].words.join(" ")).toContain("cole was adopted by dan");
    expect(a.missing.some((g) => g.key === "note:adopted:cole:ward" && g.state === "check")).toBe(true); expect(needs(a)).not.toBe("Every link is backed or accepted");
    const d = doc(f);
    for (const what of ["affidavit", "shares", "missing"] as const) expect((await words((await print(what, d, TODAY, "Office")).data as Uint8Array)).replace(/\s+/g, " "), what).toContain("adopted by dan");
  });
  test("the stepparent's own land goes to the child in both states", () => { for (const st of ["SC", "VA"] as const) { const f = ward(st, "", {}); f.people.find((p) => p.id === "dan")!.life = "dead"; f.people.find((p) => p.id === "dan")!.died = "2010-01-01"; f.people.find((p) => p.id === "beth")!.life = "dead"; f.people.find((p) => p.id === "beth")!.died = "2001"; expect(shares({ ...f, owners: [{ person: "dan", share: "1" }] }), st).toBe("cole all"); } });
  test("a mother who married the stepfather after the father's death: the child had already taken", () => {
    const f = new Family("SC").p("ward", "1995-02-02", { sex: "m" }).p("beth", "1996-01-01", { sex: "f" }).p("dan").wed("ward", "beth").kids(["ward", "beth"], ["ann", "cole"]).wed("beth", "dan", { from: "1995-12-01" }).kids(["dan"], ["cole"], { how: "adopted" }).file;
    const s = settle({ ...f, owners: [{ person: "ward", share: "1" }] }, { on: TODAY }); expect(s.steps[0].takers.map((t) => `${t.person} ${show(t.share)}`).sort()).toEqual(["ann 1/4", "beth 1/2", "cole 1/4"]); expect(s.notes.map((n) => n.kind)).toContain("adopted");
  });
  test("adopted by strangers ends the tie in both states, with a point to check", () => {
    for (const st of ["SC", "VA"] as const) { const f = new Family(st).p("owner", "2015-05-05").p("mum").p("x").p("y").kids(["owner", "mum"], ["a", "b"]).wed("x", "y").kids(["x", "y"], ["b"], { how: "adopted" }).file; expect(shares(f), st).toBe("a all"); expect(said(f)).toContain("b was adopted by x and y"); }
  });
  test("Virginia, when nobody says who the other parent is: it can't be told, so it stops", () => { const f = new Family("VA").p("owner", "2015-05-05").p("x").kids(["owner"], ["a", "b"]).kids(["x"], ["b"], { how: "adopted" }).file; expect(shares(f)).toBe("?owner all"); expect(said(f)).toContain("other parent"); });
});

describe("right of survivorship", () => {
  type Deed = [from: string, to: string, date: string, part?: string];
  const held = (state: "SC" | "VA", owners: string[], deeds: Deed[] = []) => { const f = new Family(state); f.file.owners = owners.map((person) => ({ person, share: `1/${owners.length}` })); f.file.held = "survivorship"; f.file.deeds = deeds.map(([from, to, date, part = "all"], i) => ({ id: `d${i}`, from, to, date, part, note: "" })); return f; };
  const couple = (state: "SC" | "VA", to: string, died = "2012-08-09", end: "divorce" | "annulled" = "divorce") => held(state, ["hugh", "wilma"]).p("hugh", died).p("wilma").wed("hugh", "wilma", { end, to }).kids(["hugh", "wilma"], ["kim"]).file;
  test("without a divorce the other owner still takes all", () => { for (const s of ["SC", "VA"] as const) expect(shares(held(s, ["hugh", "wilma"]).p("hugh", "2012-08-09").p("wilma").wed("hugh", "wilma").kids(["hugh", "wilma"], ["kim"]).file), s).toBe("wilma all"); });
  test.each([["VA", "1990-04-02", "2000-08-09"], ["SC", "2005-04-02", "2012-08-09"], ["SC", "2000-08-17", "2012-08-09"], ["VA", "1949", "1995"]] as const)("%s, divorced %s: each keeps a half", (state, to, died) => {
    const f = couple(state, to, died); expect(shares(f)).toBe("kim 1/2, wilma 1/2");
    expect(said(f)).toContain("divorce order"); expect(at(f).s.used).toContain("divorce:hugh-wilma"); expect(settle(f).steps.at(-1)!.words.join(" ")).toContain("divorce");
  });
  test.each([["SC", "2000-08-16"], ["SC", "2000"], ["SC", "1990"], ["VA", "1940"], ["SC", ""], ["VA", ""], ["VA", "2012"], ["SC", "2012-08-09"]] as const)("%s, divorced %j, where the law or the order of events is not known: it stops", (state, to) => { const f = couple(state, to); expect(shares(f)).toBe("wilma 1/2, ?hugh 1/2"); expect(said(f)).toMatch(/attorney|date/); });
  test("a divorce after the death changes nothing", () => expect(shares(couple("SC", "2015-01-01"))).toBe("wilma all"));
  test("annulled: it stops and asks for an attorney", () => { for (const s of ["SC", "VA"] as const) expect(shares(couple(s, "2005", "2012-08-09", "annulled")), s).toBe("wilma 1/2, ?hugh 1/2"); });
  test("a divorced couple with a third owner: it stops", () => { for (const s of ["SC", "VA"] as const) expect(shares(held(s, ["hugh", "wilma", "sis"]).p("hugh", "2012-08-09").p("wilma").p("sis").wed("hugh", "wilma", { end: "divorce", to: "2005" }).file), s).toBe("sis 1/3, wilma 1/3, ?hugh 1/3"); });
  test("an attorney's recorded answer is used where it stopped", () => { const f = couple("SC", "1990"); f.rulings = [{ id: "r", death: "hugh", shares: [{ person: "kim", share: "1" }], by: "J. Hart", reason: "Divorce order, item 4" }]; expect(shares(f)).toBe("kim 1/2, wilma 1/2"); });

  const pair = (state: "SC" | "VA", deeds: Deed[]) => held(state, ["bo", "al"], deeds).p("bo", "2012-06-01").p("al").p("ned").kids(["bo"], ["cy"]).file;
  test("South Carolina: one of two deeds all to the other, whose own child then takes all", () => { const f = pair("SC", [["al", "bo", "2005-05-05"]]); expect(shares(f)).toBe("cy all"); expect(settle(f).steps.at(-1)!.cites).toContain("sc2740"); });
  test("the same in Virginia, and in South Carolina before the law we read, with a point for an attorney", () => { for (const f of [pair("VA", [["al", "bo", "2005-05-05"]]), pair("SC", [["al", "bo", "1999-05-05"]])]) { expect(shares(f)).toBe("cy all"); expect(said(f)).toContain("attorney"); } });
  test("a sale to someone outside: the law is not clear, so it never shows a settled share", () => {
    for (const s of ["SC", "VA"] as const) { const f = pair(s, [["al", "ned", "2005-05-05"]]); expect(shares(f), s).toBe("ned 1/2, ?bo 1/2"); expect(said(f)).toContain("attorney"); }
    const early = pair("VA", [["al", "ned", "2005-05-05"]]); early.people.find((p) => p.id === "bo")!.life = "living"; early.people.find((p) => p.id === "bo")!.died = ""; expect(at(early).missing.some((g) => g.key === "note:joint:al:ned")).toBe(true);
  });
  test("only a part to the other owner: it stops", () => { for (const s of ["SC", "VA"] as const) expect(shares(pair(s, [["al", "bo", "2005-05-05", "1/2"]])), s).toBe("al 1/4, ?bo 3/4"); });
  test("a part and then the rest is the whole", () => expect(shares(pair("SC", [["al", "bo", "2005-05-05", "1/2"], ["al", "bo", "2006-05-05"]]))).toBe("cy all"));
  const three = (state: "SC" | "VA", deeds: Deed[]) => held(state, ["al", "bo", "cal"], deeds).p("al").p("bo", "2012-06-01").p("cal").kids(["bo"], ["cy"]).file;
  test("South Carolina: one of three deeds to the others equally, who go on together", () => { expect(shares(three("SC", [["al", "bo", "2005-05-05", "1/2"], ["al", "cal", "2005-05-05"]]))).toBe("cal all"); });
  test("one of three deeds to only one other, or unequally, or in Virginia: it stops", () => {
    expect(shares(three("SC", [["al", "bo", "2005-05-05"]]))).toBe("cal 1/3, ?bo 2/3"); expect(shares(three("SC", [["al", "bo", "2005-05-05", "1/4"], ["al", "cal", "2005-05-06"]]))).toMatch(/\?bo/); expect(shares(three("VA", [["al", "bo", "2005-05-05", "1/2"], ["al", "cal", "2005-05-05"]]))).toBe("cal 1/2, ?bo 1/2");
  });
  test("a deed after the other owner died moves what the survivor got", () => expect(shares(pair("SC", [["al", "ned", "2015-05-05"]]))).toBe("ned all"));
});

describe("a father proved after the fact", () => {
  const vic = (state: "SC" | "VA", x = {}) => new Family(state).p("roy", "2015-01-05", { sex: "m" }).kids(["roy"], ["ann"]).kids(["roy"], ["vic"], { how: "unmarried", paternity: "proved", ...x }).file;
  const own = (f: File): File => ({ ...f, owners: [{ person: "roy", share: "1" }] });
  test("Virginia: the shares stay, and the one-year limit is a point to check", () => { const f = own(vic("VA")); expect(shares(f)).toBe("ann 1/2, vic 1/2"); expect(said(f)).toContain("one year"); expect(said(f)).toContain("birth record"); expect(at(f).missing.some((g) => g.key === "note:claim:vic:roy")).toBe(true); });
  test("South Carolina has a limit too", () => { const f = own(vic("SC")); expect(shares(f)).toBe("ann 1/2, vic 1/2"); expect(said(f)).toContain("eight months"); });
  test("not proved yet: Virginia's hint names the time as well", () => expect(said(own(vic("VA", { paternity: "unknown" })))).toContain("one year"));
  test("no point while the father is alive, or for a mother", () => { const f = own(vic("VA")); f.people[0].life = "living"; f.people[0].died = ""; expect(said(f)).not.toContain("one year"); const g = own(vic("VA")); g.people[0].sex = "f"; expect(said(g)).not.toContain("one year"); });
});

describe("entries no real family has", () => {
  const sc = (died: string, x = {}) => new Family("SC").p("owner", died, x);
  const kinds = (f: File) => settle(f, { on: TODAY }).notes.map((n) => n.kind);
  test("a death that has not come yet stops", () => { for (const d of ["2061-05-05", "2028", "2027-01-03"]) { const f = sc(d).kids(["owner"], ["a"]).file; expect(shares(f), d).toBe("?owner all"); expect(said(f)).toContain("has not come yet"); } for (const d of ["2027-01-02", "2027", "2027-01"]) expect(shares(sc(d).kids(["owner"], ["a"]).file), d).toBe("a all"); });
  test("a living person too old to be true is a question, just under and at the limit", () => {
    const f = (born: string) => kinds(sc("2000-05-05").p("a", "", { born }).kids(["owner"], ["a"]).file).includes("odd");
    expect([f("1850"), f("1912-01-02"), f("1912-01-03"), f("1930")]).toEqual([true, true, false, false]);
  });
  test("other dates that can't be right are questions", () => {
    const odd = (f: Family) => expect(kinds(f.file)).toContain("odd"), fine = (f: Family) => expect(kinds(f.file)).not.toContain("odd");
    odd(sc("1990", { born: "1995" }).kids(["owner"], ["a"])); odd(sc("1990", { born: "1850" }).kids(["owner"], ["a"])); odd(sc("1990").p("a", "", { born: "2030" }).kids(["owner"], ["a"]));
    odd(sc("1990", { born: "1950" }).p("a", "", { born: "1955" }).kids(["owner"], ["a"])); fine(sc("1990", { born: "1950" }).p("a", "", { born: "1970" }).kids(["owner"], ["a"]));
    odd(sc("1990", { sex: "f" }).p("a", "", { born: "1992" }).kids(["owner"], ["a"])); fine(sc("1990-06-01", { sex: "m" }).p("a", "", { born: "1990-12-01" }).kids(["owner"], ["a"]));
    odd(sc("1990").p("w").wed("owner", "w", { from: "1980", end: "divorce", to: "1975" })); odd(sc("1990").p("w").wed("owner", "w", { from: "1995" }));
    const d = sc("1990").kids(["owner"], ["a"]).p("buyer"); d.file.deeds.push({ id: "d", date: "2040", from: "a", to: "buyer", part: "all", note: "" }); odd(d);
  });
  test("the same child entered twice is a question with the land on it, and marking it settles it", () => {
    const f = sc("2000-05-05").kids(["owner"], ["a", "b", "c"]).p("a2").kids(["owner"], ["a2"]).file; f.people.find((p) => p.id === "a")!.name = "Ann  Ward"; f.people.find((p) => p.id === "a2")!.name = "ann ward.";
    const g = at(f).missing.find((x) => x.key.startsWith("note:twice:"))!; expect(g.title).toContain("twice"); expect(show(g.share)).toBe("1/4");
    const born = (x: string, y: string) => { const h = structuredClone(f); h.people.find((p) => p.id === "a")!.born = x; h.people.find((p) => p.id === "a2")!.born = y; return kinds(h).includes("twice"); };
    expect([born("1950", "1950-03-03"), born("1950", "1957")]).toEqual([true, false]);
  });
});

describe("the three families of the films stay as they are", () => {
  const notes = (f: File) => settle(f, { on: TODAY }).notes.map((n) => n.kind).filter((k) => ["adopted", "claim", "joint", "odd", "twice", "severed"].includes(k));
  test("Bell", () => {
    const f = new Family("SC", "amos").p("amos", "1991-03-03", { sex: "m" }).p("etta", "1998", { sex: "f" }).p("roy", "2004", { sex: "m" }).p("pearl", "2011", { sex: "f" }).p("lee", "", { sex: "m" }).wed("amos", "etta").kids(["amos", "etta"], ["louise", "roy", "pearl"]).kids(["roy"], ["r1", "r2", "r3", "r4"]).wed("pearl", "lee").kids(["pearl", "lee"], ["p1", "p2"]).file;
    expect(shares(f)).toBe("lee 1/6, louise 1/3, p1 1/12, p2 1/12, r1 1/12, r2 1/12, r3 1/12, r4 1/12"); expect(notes(f)).toEqual([]);
  });
  test("Crane", () => {
    const f = (d: string) => new Family("SC", "silas").p("silas", d, { sex: "m" }).p("della", "", { sex: "f" }).wed("silas", "della").kids(["silas", "della"], ["x", "y"]).file;
    expect([shares(f("1987-06-30")), shares(f("1987"))]).toEqual(["della 1/3, x 1/3, y 1/3", "della 1/2, x 1/4, y 1/4"]); expect(show(at(f("1987")).missing.find((g) => g.key === "date:silas")!.share)).toBe("1/6"); expect(notes(f("1987"))).toEqual([]);
  });
  test("Dunn", () => {
    const f = new Family("SC", "walt").p("walt", "1990", { sex: "m" }).p("nell", "1999", { sex: "f" }).kids(["walt"], ["otis", "jean", "nell"]).kids(["nell"], ["son"]).file;
    expect(shares(f)).toBe("jean 1/3, otis 1/3, son 1/3"); expect(show(at(f).missing.find((g) => g.key === "death:nell")!.share)).toBe("1/3"); expect(notes(f)).toEqual([]);
  });
});
