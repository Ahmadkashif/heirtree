import type { Scoped } from "../server/scoped.ts";
import { type Doc, readDoc } from "./doc.ts";
import { addTitle } from "./titles.ts";

type P = [id: string, name: string, sex: "f" | "m", born: string, died?: string];
const people = (l: P[]) => l.map(([id, name, sex, born, died]) => ({ id, name, sex, born, life: died ? "dead" : "living", died: died ?? "", will: died ? "none" : "unknown" }));
const kids = (parents: string[], l: string[]) => l.flatMap((c) => parents.map((p) => ({ id: `${c}-${p}`, child: c, parent: p })));

/** Lot 14. A made-up family: 23 heirs after six deaths, with two links that no paper backs. */
export function lot14(): Doc {
  const d = {
    name: "Lot 14, Sample Mill Road", state: "SC", county: "Sample County", parcel: "000-14-00-001", ref: "SAMPLE-14",
    legal: "All that piece, parcel or lot of land shown as Lot 14 on a made-up plat of the Pell lands, containing 12 acres, more or less. This is sample text, not a real description.",
    owners: [{ person: "ezra", share: "1" }],
    people: people([
      ["ezra", "Ezra Pell", "m", "1898-02-11", "1961-03-12"], ["lettie", "Lettie Pell", "f", "1902", "1974"],
      ["samuel", "Samuel Pell", "m", "1922-07-04", "1983-11-02"], ["nell", "Nell Pell", "f", "1925", "1978-05-19"], ["opal", "Opal Pell", "f", "1931-09-30"],
      ["marie", "Marie J. Pell", "f", "1947-04-08"], ["curtis", "Curtis Pell", "m", "1949-01-22"], ["ada", "Ada Pell Boone", "f", "1951-12-01"], ["silas", "Silas Pell", "m", "1953-06-17"], ["ivy", "Ivy Pell Marsh", "f", "1956-08-25"], ["joel", "Joel Pell", "m", "1960-10-03"],
      ["ruth", "Ruth Pell Hadley", "f", "1925-03-15", "1995-02-20"], ["amos", "Amos Hadley", "m", "1921", "1988-09-09"],
      ["frank", "Frank Hadley", "m", "1948-05-05"], ["glenda", "Glenda Hadley Orr", "f", "1950-02-14"], ["harris", "Harris Hadley", "m", "1952-11-11"], ["inez", "Inez Hadley", "f", "1955-07-29"], ["june", "June Hadley Teal", "f", "1958-06-06"],
      ["leon", "Leon Hadley", "m", "1961-04-30", "2012-08-14"], ["carol", "Carol Hadley", "f", "1964-01-19"], ["nathan", "Nathan Hadley", "m", "1988-03-03"], ["olive", "Olive Hadley", "f", "1991-10-21"],
      ["isaac", "Isaac Pell", "m", "1929-12-24", "2008-01-31"], ["vera", "Vera Pell", "f", "1934-05-27"],
      ["paul", "Paul Pell", "m", "1957-09-13"], ["queenie", "Queenie Pell Ross", "f", "1959-02-02"], ["ray", "Ray Pell", "m", "1962-07-18"], ["tess", "Tess Pell", "f", "1965-01-07", "2001-06-15"],
      ["una", "Una Pell Webb", "f", "1986-08-08"], ["victor", "Victor Pell", "m", "1989-04-16"], ["willa", "Willa Pell", "f", "1993-12-12"],
      ["dora", "Dora Pell Finch", "f", "1934-10-10"],
    ]),
    marriages: [
      { id: "m1", a: "ezra", b: "lettie", from: "1920-06-01" }, { id: "m2", a: "samuel", b: "nell", from: "1946-02-09" }, { id: "m3", a: "samuel", b: "opal", from: "1981" },
      { id: "m4", a: "ruth", b: "amos", from: "1947" }, { id: "m5", a: "leon", b: "carol", from: "1986-05-10" }, { id: "m6", a: "isaac", b: "vera", from: "1956-08-18" },
    ],
    births: [
      ...kids(["ezra", "lettie"], ["samuel", "ruth", "isaac", "dora"]), ...kids(["samuel", "nell"], ["marie", "curtis", "ada", "silas", "ivy", "joel"]),
      ...kids(["ruth", "amos"], ["frank", "glenda", "harris", "inez", "june", "leon"]), ...kids(["leon", "carol"], ["nathan", "olive"]), ...kids(["isaac", "vera"], ["paul", "queenie", "ray", "tess"]), ...kids(["tess"], ["una", "victor", "willa"]),
    ],
    affiant: { name: "Hattie Sample", place: "12 Chapel Lane, Sampleton, SC", years: "61", how: "Neighbor and church clerk. She takes nothing from the land." },
  };
  const dead = d.people.filter((p) => p.life === "dead").map((p) => p.id), births = (of: string[]) => d.births.filter((b) => of.includes(b.parent)).map((b) => `birth:${b.id}`);
  const all = (kind: string, l = dead) => l.map((x) => `${kind}:${x}`);
  return readDoc({ ...d, papers: [
    { id: "p1", name: "Death certificate, Ezra Pell", where: "Certificate SAMPLE-61", facts: ["death:ezra"] },
    { id: "p2", name: "Death certificates: Samuel, Nell, Ruth, Amos, Isaac, Leon and Tess", where: "Folder 2", facts: all("death", dead.filter((x) => x !== "ezra" && x !== "lettie")) },
    { id: "p3", name: "Probate index search, no wills and no estates", where: "Sample County, searched 1961 to 2012", facts: all("will") },
    { id: "p4", name: "Statement of Hattie Sample on the family", where: "Signed copy in folder 3", facts: all("family", d.people.map((p) => p.id)) },
    { id: "p5", name: "Pell family Bible, births page", where: "Photographs from Dora Finch", facts: births(["ezra", "lettie", "samuel", "nell"]) },
    { id: "p6", name: "Birth certificates and obituaries naming children", where: "Folder 4", facts: births(["ruth", "amos", "leon", "carol", "isaac", "vera", "tess"]) },
    { id: "p7", name: "Marriage records", where: "Sample County marriage books", facts: ["marriage:m1", "marriage:m2", "marriage:m4", "marriage:m5", "marriage:m6"] },
  ], accepted: { "note:dower:opal:samuel": { by: "Lee Sample, attorney (made up)", reason: "Read the 1983 estate file. Opal Pell never asked for dower.", on: "2026-11-20" } } });
}
/** A made-up Virginia farm where one share stops at a will, and a widow had the use of a third for life. */
export const farm = (): Doc => readDoc({
  name: "Tract B, Sample Hollow Farm", state: "VA", county: "Sample County", parcel: "00-A-22", ref: "SAMPLE-22", owners: [{ person: "o", share: "1" }],
  people: people([["o", "Clement Rudd", "m", "1889", "1958-10-02"], ["w", "Bess Rudd", "f", "1895", "1969-01-15"], ["a", "Alma Rudd Cole", "f", "1919-04-04", "1984-06-20"], ["h", "Howard Cole", "m", "1915"], ["b", "Bryce Rudd", "m", "1922-08-12", "1980-03-03"], ["c", "Celia Rudd", "f", "1927-01-30"], ["x", "Dana Cole", "f", "1949-02-17"], ["y", "Evan Cole", "m", "1952-09-09"]]).map((p) => (p.id === "b" ? { ...p, will: "will" } : p.id === "h" ? { ...p, life: "unknown" } : p)),
  marriages: [{ id: "m1", a: "o", b: "w", from: "1917" }, { id: "m2", a: "a", b: "h", from: "1946-06-15" }], births: [...kids(["o", "w"], ["a", "b", "c"]), ...kids(["a", "h"], ["x", "y"])],
  papers: [{ id: "p1", name: "Deed to Clement Rudd", where: "Deed Book 000, page 00", facts: ["birth:c-o"] }, { id: "p2", name: "Will of Bryce Rudd", where: "Will Book 000, page 00", facts: ["death:b", "birth:b-o"] }],
});
/** A file on its first day. */
export const first = (): Doc => readDoc({
  name: "Lot 3, Sample Ferry Lane", state: "SC", county: "Sample County", owners: [{ person: "o", share: "1" }], people: [...people([["o", "Maude Ellery", "f", "", "1996"]]), { id: "k", name: "Thomas Ellery" }], births: kids(["o"], ["k"]),
});

/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. Every name is made up. */
export function seedSample({ data }: { id: string; data: Scoped }) { for (const d of [first(), farm(), lot14()]) addTitle(data, d); }
