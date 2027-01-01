import { expect, test } from "vitest";
import { answer, since } from "@/product/answer";
import { type Doc, readDoc } from "@/product/doc";
import { db } from "@/server/db";
import made from "../fixtures/file-from-before-marks-lapsed.json";
import { signUp } from "./helpers";

/** Puts a file that the version of January 1, 2027 saved into a new office, history included. That version kept no record of what a mark was given for. */
async function old() {
  const p = await signUp(), { title } = await p.ok("POST", "/api/titles", { name: "x", state: "SC", owner: "x" }), url = `/api/titles/${title.id}`;
  db().prepare("update title set name = ?, doc = ?, version = ? where id = ?").run(made.doc.name, JSON.stringify(made.doc), made.version, title.id);
  for (const b of made.before) db().prepare("insert into title_before (id, workspace_id, title_id, number, doc, what, user_name) values (?, ?, ?, ?, ?, ?, 'Lee')").run(`${title.id}-${b.number}`, p.ws, title.id, b.number, JSON.stringify(b.doc), b.what);
  return { p, url, title: (await p.ok("GET", url)).title as { version: number; doc: Doc } };
}
const states = (d: unknown) => Object.fromEntries(answer(readDoc(d), "2027-01-01").gaps.map((g) => [g.key, g.state]));
const born = (d: Doc, id: string, x: object) => ({ ...d, people: d.people.map((q) => (q.id === id ? { ...q, ...x } : q)) });
const raw = made.doc as unknown as Doc;

test("marks and papers from before the update keep counting for what the file says now", async () => {
  const { title } = await old(), s = states(title.doc);
  expect(s).toMatchObject({ "death:owner": "accepted", "death:h2": "backed", "note:paternity:k-h": "accepted", "note:order:s2": "accepted", "note:dower:w:owner": "accepted", "note:dower:w:h2": "check" });
  // Its point was gone at the update, so nobody can say what it was for.
  expect(title.doc.accepted["note:hours:a2"].seen).toBe("?");
  for (const died of ["1990-01-03", "1990-01-02"]) expect(states(born(title.doc, "a2", { died }))["note:hours:a2:a"]).toBe("check");
});

test("the very first change after the update is the marked date: the mark lapses, also from a page that was open before it, and Undo brings it back", async () => {
  // `title.doc` is what a new page holds. `raw` is what a page from before the update still holds.
  for (const from of ["new", "old"]) {
    const { p, url, title } = await old(), doc = from === "new" ? title.doc : raw;
    const now = (await p.ok("PUT", url, { version: title.version, doc: born(born(doc, "owner", { died: "1956-03-01" }), "h2", { died: "1976-06-01" }) })).title;
    expect(states(now.doc), from).toMatchObject({ "death:owner": "missing", "death:h2": "check", "note:dower:w:owner": "check", "note:dower:w:h2": "check", "note:paternity:k-h": "accepted" });
    const gap = answer(now.doc, "2027-01-01").gaps.find((g) => g.key === "death:owner")!;
    expect(since(gap)).toBe("Lee Sample accepted this without a paper on December 30, 2026. The file has changed since, so it has to be checked again.");
    expect(JSON.parse((db().prepare("select doc from title where id = ?").get(url.split("/").at(-1)) as { doc: string }).doc).accepted["death:owner"].seen).toBe("1955-03-01");
    // Reading and saving it again must not renew the mark.
    const later = (await p.ok("PUT", url, { version: now.version, doc: { ...now.doc, county: "Pine" } })).title;
    expect(states(later.doc)["death:owner"]).toBe("missing");
    const one = (await p.ok("POST", `${url}/undo`, { version: later.version })).title, back = (await p.ok("POST", `${url}/undo`, { version: one.version })).title;
    expect(states(back.doc)).toEqual(states(title.doc)); expect(back.doc.people.find((x: { id: string }) => x.id === "owner").died).toBe("1955-03-01");
    // Further back are versions that were saved before the update. Their marks count for what they say themselves.
    const before = (await p.ok("POST", `${url}/undo`, { version: back.version })).title;
    expect(states(before.doc)).toMatchObject({ "death:owner": "accepted", "note:hours:a2:a": "accepted", "note:dower:w:owner": "accepted", "note:dower:w:h2": "check" });
  }
});

test("another first change keeps every mark, and an old page changes nothing by itself", async () => {
  const { p, url, title } = await old();
  expect((await p.ok("PUT", url, { version: title.version, doc: raw })).title.version).toBe(title.version);
  const now = (await p.ok("PUT", url, { version: title.version, doc: { ...born(raw, "owner", { name: "Abel B. Dunn" }), county: "Pine" } })).title;
  expect(states(now.doc)).toEqual(states(title.doc));
  const { changes } = await p.ok("GET", `${url}/changes`); expect(changes[0].what).not.toMatch(/accepted|Took back|Confirmed/);
});

test("a paper is confirmed for a new date: saved, named in the history, and undone", async () => {
  const { p, url, title } = await old();
  const now = (await p.ok("PUT", url, { version: title.version, doc: born(title.doc, "h2", { died: "1975-06-02" }) })).title, gap = answer(now.doc, "2027-01-01").gaps.find((g) => g.key === "death:h2")!;
  expect(now.doc.papers[0].facts).toEqual(["death:h2"]); expect(since(gap)).toBe("Death certificate, Cole Dunn backed this before the file changed. Check that it shows what is entered now.");
  const sure = (await p.ok("PUT", url, { version: now.version, doc: { ...now.doc, papers: now.doc.papers.map((x: object) => ({ ...x, seen: { "death:h2": gap.seen } })) } })).title;
  expect(states(sure.doc)["death:h2"]).toBe("backed");
  expect((await p.ok("GET", `${url}/changes`)).changes[0].what).toBe('Confirmed that "Death certificate, Cole Dunn" shows 1 fact as entered now');
  expect(states((await p.ok("POST", `${url}/undo`, { version: sure.version })).title.doc)["death:h2"]).toBe("check");
});
