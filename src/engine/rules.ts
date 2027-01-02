/** Which law governs a death, by its date. Each version says where it was read. The sources were opened on December 30 and 31, 2026, and those in `since` on January 2, 2027. */
import { day, iso, long } from "./dates.ts";
import type { State } from "./types.ts";

export type Source = { name: string; url: string };
export const sources = {
  sc: { name: "S.C. Code 62-2-101 to 62-2-114", url: "https://www.scstatehouse.gov/code/t62c002.php" },
  sc1990: { name: "S.C. Act 521 of 1990, sections 10 to 15", url: "https://www.scstatehouse.gov/sess108_1989-1990/bills/1403.htm" },
  sc1986: { name: "S.C. Act 539 of 1986, sections 2-101 to 2-114", url: "https://www.scstatehouse.gov/sess106_1985-1986/bills/2792.htm" },
  scStart: { name: "S.C. Code 62-1-100, on which law governs which death", url: "https://www.scstatehouse.gov/code/t62c001.php" },
  pitts: { name: "Pitts v. Hamrick, 228 F.2d 486 (4th Cir. 1955), quoting S.C. Code 1952 section 19-52", url: "https://static.case.law/f2d/228/" },
  bynum: { name: "Bynum v. Bynum, 236 S.C. 185 (1960), quoting clause 3", url: "https://static.case.law/sc/236/" },
  mcneal: { name: "National Union Bank v. McNeal, 148 S.C. 30 (1928), quoting clause 2", url: "https://static.case.law/sc/148/" },
  scarborough: { name: "Scarborough v. Hodge, 258 S.C. 229 (1972), quoting clause 4", url: "https://static.case.law/sc/258/" },
  mccollum: { name: "McCollum v. Snipes, 213 S.C. 254 (1948), quoting clause 6 as changed on May 14, 1945", url: "https://static.case.law/sc/213/" },
  gibson: { name: "Gibson v. Rikard, 143 S.C. 402, on descendants taking their parent's share", url: "https://static.case.law/sc/143/" },
  boan: { name: "Boan v. Watson, 281 S.C. 516 (May 22, 1984), ending dower", url: "https://static.case.law/sc/281/" },
  wilson: { name: "Wilson v. Jones, 281 S.C. 230 (1984), on children of unmarried fathers", url: "https://static.case.law/sc/281/" },
  va: { name: "Va. Code 64.2-200", url: "https://law.lis.virginia.gov/vacode/title64.2/chapter2/section64.2-200/" },
  va202: { name: "Va. Code 64.2-202, on dividing shares and half blood", url: "https://law.lis.virginia.gov/vacode/title64.2/chapter2/section64.2-202/" },
  va2201: { name: "Va. Code 64.2-2201, the 120 hours", url: "https://law.lis.virginia.gov/vacode/title64.2/chapter22/section64.2-2201/" },
  carter: { name: "Carter v. King, 233 Va. 60 (1987), quoting Va. Code 64.1-1 and 64.1-19", url: "https://static.case.law/va/233/" },
  vaHd5: { name: "Virginia House Document 5 (1968), with the text of Title 64.1", url: "https://rga.lis.virginia.gov/Published/1968/HD5/PDF" },
  mcfadden: { name: "McFadden v. McNorton, 193 Va. 455 (1952), quoting Va. Code 1950 section 64-1", url: "https://static.case.law/va/193/" },
  newton: { name: "Newton v. Newton, 199 Va. 785 (1958), on Va. Code 1950 section 64-27", url: "https://static.case.law/va/199/" },
  shannon: { name: "Shannon v. Hall, 235 Va. 360 (1988), on a 1976 death", url: "https://static.case.law/va/235/" },
  va102: { name: "Va. Code 64.2-102, on adopted children and children of unmarried parents", url: "https://law.lis.virginia.gov/vacode/title64.2/chapter1/section64.2-102/" },
  va1994: { name: "Va. Acts 1994, chapter 919, with the older text of the same section", url: "https://lis.virginia.gov/cgi-bin/legp604.exe?941+ful+CHAP0919" },
  va111: { name: "Va. Code 20-111, on divorce and the right of survivorship", url: "https://law.lis.virginia.gov/vacode/title20/chapter6/section20-111/" },
  sc2740: { name: "S.C. Code 27-7-40, on the right of survivorship", url: "https://www.scstatehouse.gov/code/t27c007.php" },
  sc2000: { name: "S.C. Act 398 of 2000, in force from August 17, 2000", url: "https://www.scstatehouse.gov/sess113_1999-2000/bills/1291.htm" },
} satisfies Record<string, Source>;
export type SourceId = keyof typeof sources;
/** Sources for one family or one deed, not for every death under a version. Read on January 2, 2027. */
export const since: SourceId[] = ["va102", "va1994", "va111", "sc2740", "sc2000"];
/** The first day of each special rule whose words we have read. Virginia's 1994 act prints the text of 1989. The words of Va. Code 20-111 last changed in 1948. */
export const firstDay = { adoptedVA: "1989-07-01", divorce: { SC: "2000-08-17", VA: "1949-01-01" }, deed: "2000-08-17" };

export type Version = { id: string; state: State; from: string; to: string | null; name: string; cites: SourceId[]; short: string };
export const versions: Version[] = [
  { id: "sc1945", state: "SC", from: "1945-05-14", to: "1987-06-30", name: "South Carolina's old rule", cites: ["pitts", "gibson", "mcneal", "bynum", "scarborough", "mccollum"],
    short: "Husband or wife takes 1/3 with two or more children, 1/2 with one child. The children share the rest, and a dead child's children take that child's share." },
  { id: "sc1987", state: "SC", from: "1987-07-01", to: "1990-06-04", name: "South Carolina's Probate Code, first version", cites: ["sc1986", "scStart"],
    short: "Husband or wife takes 1/2 and the children share 1/2. Half brothers and sisters take nothing if a whole one is alive." },
  { id: "sc1990", state: "SC", from: "1990-06-05", to: null, name: "South Carolina's Probate Code", cites: ["sc", "sc1990", "scStart"],
    short: "Husband or wife takes 1/2 and the children share 1/2. With no children, husband or wife takes all. Half brothers and sisters count the same as whole ones." },
  { id: "va1923", state: "VA", from: "1923-03-29", to: "1956-06-30", name: "Virginia's rule before July 1956", cites: ["mcfadden", "newton"],
    short: "The children take all. A husband or wife has only the use of 1/3 for life, and inherits the land itself only when there are no children, parents, brothers or sisters." },
  { id: "va1956", state: "VA", from: "1956-07-01", to: "1977-06-30", name: "Virginia's rule from July 1956", cites: ["vaHd5", "shannon"],
    short: "The children take all, and a husband or wife has the use of 1/3 for life. With no children, the husband or wife takes all." },
  { id: "va1977", state: "VA", from: "1977-07-01", to: "1982-06-30", name: "Virginia's rule from July 1977", cites: ["carter", "vaHd5"],
    short: "Husband or wife takes 1/3 outright and the children share 2/3. With no children, the husband or wife takes all." },
  { id: "va1982", state: "VA", from: "1982-07-01", to: "1990-12-31", name: "Virginia's rule from July 1982", cites: ["carter"],
    short: "Husband or wife takes all, unless there is a child from someone else. Then 1/3 to the husband or wife as dower or curtesy, and 2/3 to the children." },
  { id: "va1991", state: "VA", from: "1991-01-01", to: null, name: "Virginia's rule today", cites: ["va", "va202"],
    short: "Husband or wife takes all, unless there is a child from someone else. Then 1/3 to the husband or wife and 2/3 to the children." },
];
export const states: Record<State, { name: string; first: string }> = { SC: { name: "South Carolina", first: "1945-05-14" }, VA: { name: "Virginia", first: "1923-03-29" } };
export const versionFor = (state: State, d: number) => versions.find((v) => v.state === state && day(v.from) <= d && (!v.to || d <= day(v.to)));
export const spanOf = (v: Version) => (v.to ? `deaths from ${long(v.from)} to ${long(v.to)}` : `deaths from ${long(v.from)} on`);
/** The days a person must outlive the owner by, 0 when the law of that date asked for no set time. */
export const outlive = (state: State, d: number) => (iso(d) >= (state === "SC" ? "1987-07-01" : "1994-07-01") ? 5 : 0);
