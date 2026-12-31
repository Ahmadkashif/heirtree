import { expect, test } from "vitest";
import { show } from "@/engine";
import { answer, headline, needs, trail } from "@/product/answer";
import { fromGedcom, fromList, join, toWhen } from "@/product/bring";
import { describe as changes } from "@/product/describe";
import { readDoc, tidy } from "@/product/doc";
import { farm, first, lot14 } from "@/product/seed";
import { flat, tree } from "@/product/tree";

test("Lot 14 has 23 heirs, Marie J. holds 1/36, and two links lack proof", () => {
  const d = lot14(), a = answer(d);
  expect(headline(d, a)).toBe("Lot 14: 23 heirs");
  expect(show(a.s.owners.find((o) => o.person === "marie")!.share)).toBe("1/36");
  expect(show(a.held)).toBe("all");
  expect(a.missing.map((g) => [g.title, show(g.share)])).toEqual([["Lettie Pell died in 1974", "1/3"], ["Samuel Pell and Opal Pell were married", "1/12"]]);
  expect(needs(a)).toBe("2 things still to prove or check");
  expect(trail(d, a.s, "marie").map((t) => t.text)).toEqual(["1/36 as a child on Samuel Pell's death, November 2, 1983"]);
  expect(trail(d, a.s, "una").map((t) => t.text)).toEqual(["1/96 as a grandchild or later on Isaac Pell's death, January 31, 2008"]);
});
test("the farm stops at a will and says what to do", () => {
  const a = answer(farm());
  expect(a.s.open.map((o) => [o.person, show(o.share), o.need])).toEqual([["b", "1/3", "Read the will and record who takes Bryce Rudd's share."]]);
  expect(a.s.owners.map((o) => `${o.person} ${show(o.share)}`)).toEqual(["c 1/3", "h 1/3"]);
});
test("a file on its first day already has an answer", () => { const a = answer(first()); expect(a.s.owners.map((o) => [o.person, show(o.share)])).toEqual([["k", "all"]]); expect(a.missing.length).toBeGreaterThan(3); });

test("the tree shows every person once, children under a parent", () => {
  for (const d of [lot14(), farm(), first()]) { const all = flat(tree(d)); expect(all.map((x) => x.node.person.id).sort()).toEqual(d.people.map((p) => p.id).sort()); }
  const all = flat(tree(lot14())); expect(all.find((x) => x.node.person.id === "una")!.depth).toBe(3);
});
test("a link that would make someone their own ancestor is left out", () => {
  const d = readDoc({ name: "x", state: "VA", people: [{ id: "a", name: "A" }, { id: "b", name: "B" }], births: [{ id: "1", child: "b", parent: "a" }, { id: "2", child: "a", parent: "b" }, { id: "3", child: "a", parent: "zz" }, { id: "4", child: "b", parent: "a" }] });
  expect(d.births.map((b) => b.id)).toEqual(["1"]);
});
test("removing a person removes everything that pointed at them", () => {
  const d = lot14(), out = tidy({ ...d, people: d.people.filter((p) => p.id !== "opal") });
  expect([out.marriages.length, out.papers.flatMap((p) => p.facts).filter((f) => f.includes("opal")).length]).toEqual([5, 0]);
  expect(changes(d, out)).toEqual(expect.arrayContaining(["Removed Opal Pell", "Removed the marriage of Samuel Pell and Opal Pell"]));
});

test.each([["12 MAR 1974", "1974-03-12"], ["March 12, 1974", "1974-03-12"], ["3/12/1974", "1974-03-12"], ["Mar 1974", "1974-03"], ["ABT 1974", "1974"], ["1974-03-12", "1974-03-12"], ["1974-3-2", "1974-03-02"], ["31 FEB 1974", ""], ["BET 1970 AND 1974", ""], ["soon", ""]])("reads the date %s", (a, b) => expect(toWhen(a)).toBe(b));

const ged = `0 HEAD\n1 GEDC\n2 VERS 5.5.1\n0 @I1@ INDI\n1 NAME Ezra /Pell/\n1 SEX M\n1 BIRT\n2 DATE 11 FEB 1898\n1 DEAT\n2 DATE 12 MAR 1961\n0 @I2@ INDI\n1 NAME Lettie /Pell/\n1 SEX F\n1 DEAT Y\n0 @I3@ INDI\n1 NAME Dora /Pell/\n1 BIRT\n2 DATE BET 1930 AND 1935\n0 @F1@ FAM\n1 HUSB @I1@\n1 WIFE @I2@\n1 CHIL @I3@\n1 MARR\n2 DATE 1920\n1 DIV\n2 DATE JUN 1950\n0 TRLR`;
test("reads a GEDCOM file and says what it could not read", () => {
  const b = fromGedcom(ged.replace(/\n/g, "\r\n"));
  expect(b.people.map((p) => [p.name, p.sex, p.born, p.life, p.died])).toEqual([["Ezra Pell", "m", "1898-02-11", "dead", "1961-03-12"], ["Lettie Pell", "f", "", "dead", ""], ["Dora Pell", "", "", "unknown", ""]]);
  expect(b.marriages).toMatchObject([{ from: "1920", end: "divorce", to: "1950-06" }]);
  expect(b.births.length).toBe(2);
  expect(b.left).toEqual(['Dora Pell: the date "BET 1930 AND 1935"']);
});
test("reads a typed list and joins it to someone already in the file", () => {
  const b = fromList("Ezra Pell, born 1898, died March 12, 1961, wife Lettie Pell 1920\n  - Samuel Pell, b. 1922, d. 1983\n\tDora Pell, living, moved away\n      Kit Finch");
  expect(b.people.map((p) => p.name)).toEqual(["Ezra Pell", "Lettie Pell", "Samuel Pell", "Dora Pell", "Kit Finch"]);
  expect(b.people[0]).toMatchObject({ died: "1961-03-12", sex: "m" }); expect(b.people[3].life).toBe("living");
  expect(b.births.map((x) => `${x.child}<${x.parent}`)).toEqual(["l3<l1", "l3<l2", "l4<l3", "l5<l4"]);
  expect(b.left).toEqual(['Dora Pell: "moved away"']);
  const d = join(first(), b, "x", { person: "o", same: "l1" });
  expect(d.people.map((p) => p.name)).toEqual(["Maude Ellery", "Thomas Ellery", "Lettie Pell", "Samuel Pell", "Dora Pell", "Kit Finch"]);
  expect(readDoc(d).births.length).toBe(5);
});
