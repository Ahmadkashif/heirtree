import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { readDoc } from "@/product/doc";
import { print, prints } from "@/product/print";
import { letters } from "@/product/print/paper";
import { farm, first, lot14 } from "@/product/seed";
import { words } from "../pdf-text";

const get = async (what: (typeof prints)[number], d = lot14()) => { const out = await print(what, d, "2026-12-31", "Sample Title Office"); return typeof out.data === "string" ? out.data : words(out.data); };

test("the affidavit tells the family's story and flags what has no paper", async () => {
  const t = await get("affidavit");
  for (const s of ["Draft for attorney review", "Hattie Sample", "61 years", "Ezra Pell", "March 12, 1961", "None known to me", "1974 [no paper yet]", "Opal Pell, married in 1981 [no paper yet]", "Marie J. Pell", "1/36", "First witness", "Second witness", "Notary public", "South Carolina, County or City of"]) expect(t).toContain(s);
});
test("the table of shares names every heir, every step and the law", async () => {
  const t = await get("shares");
  for (const o of lot14().people.filter((p) => p.life === "living")) expect(t).toContain(o.name.split(" ")[0]);
  for (const s of ["Lot 14: 23 heirs", "1/36", "2.78%", "South Carolina's old rule", "These shares add up to all", "Lee Sample, attorney"]) expect(t).toContain(s);
});
test("missing proofs come largest first", async () => { const t = await get("missing"); expect(t.indexOf("Lettie Pell died in 1974")).toBeGreaterThan(0); expect(t.indexOf("Samuel Pell and Opal Pell were married")).toBeGreaterThan(t.indexOf("Lettie Pell died in 1974")); expect(t).toContain("1/3 of the land"); expect(t).toContain("Marriage certificate"); });
test("the tree has everyone", async () => { const t = await get("tree"); for (const p of lot14().people) expect(t).toContain(p.name); expect(t).toContain("[proof missing]"); });
test("Virginia's facts leave addresses blank and say when a share is not settled", async () => {
  const t = await get("facts", farm()); for (const s of ["Clement Rudd, died October 2, 1958", "Last known address", "Died without a will", "1/3 of the land"]) expect(t).toContain(s);
  expect(await get("shares", farm())).toContain("Read the will and record who takes Bryce Rudd's share.");
  expect(await get("facts")).toContain("Virginia only");
});
test("the spreadsheet can't run a formula", async () => { const d = first(); d.people[1].name = "=HYPERLINK(1)"; const t = await get("sheet", d); expect(t).toContain(`"'=HYPERLINK(1)","1/1","100%"`); });
test("names from many languages print, and nothing turns into a question mark by accident", async () => {
  expect(letters("Zoë Núñez, Łukasz Đặng’s “Lot”")).toBe("Zoë Núñez, Lukasz Dang’s “Lot”");
  const d = first(); d.people[1].name = "Zoë Núñez-Łuk"; expect(await get("shares", d)).toContain("Zoë Núñez-Luk");
});
test("every paper prints for every file, even an empty one or a very long one", async () => {
  const big = first(); big.legal = "Beginning at an iron pin ".repeat(150); big.people.push(...Array.from({ length: 150 }, (_, i) => ({ ...big.people[1], id: `c${i}`, name: `Child number ${i}` }))); big.births.push(...Array.from({ length: 150 }, (_, i) => ({ ...big.births[0], id: `b${i}`, child: `c${i}` })));
  for (const d of [lot14(), farm(), first(), big, readDoc({ name: "Empty", state: "VA" })]) for (const what of prints) {
    const t = await get(what, d); expect(t.length, what).toBeGreaterThan(20); expect(t).not.toMatch(/undefined|NaN|\[object/);
  }
});
test("a real PDF reader finds the same words", async () => {
  try { execFileSync("pdftotext", ["-v"], { stdio: "ignore" }); } catch { return; } // only where the tool is installed
  const f = join(mkdtempSync(join(tmpdir(), "print-")), "a.pdf"); writeFileSync(f, (await print("shares", lot14(), "2026-12-31", "Office")).data);
  expect(execFileSync("pdftotext", ["-layout", f, "-"]).toString()).toMatch(/Marie J\. Pell\s+1\/36\s+2\.78%/);
});
