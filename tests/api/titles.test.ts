import { expect, test } from "vitest";
import { ends, helds, hows, lives, paternities, sexes, stateNames, wills } from "@/product/words";
import { product } from "@config";
import { join, pdf, signUp, upload } from "./helpers";
import { lot } from "./isolation-cases";

const start = async () => { const p = await signUp(), { title } = await p.ok("POST", "/api/titles", lot); return { p, title, url: `/api/titles/${title.id}` }; };

test("a change is saved, named in the history, and undone one step at a time", async () => {
  const { p, title, url } = await start();
  const two = (await p.ok("PUT", url, { version: 1, doc: { ...title.doc, county: "First" } })).title;
  const three = (await p.ok("PUT", url, { version: two.version, doc: { ...two.doc, county: "Second" } })).title;
  const { changes } = await p.ok("GET", `${url}/changes`);
  expect(changes[0]).toMatchObject({ user_name: p.email.split("@")[0], what: 'County changed from "First" to "Second"' });
  const back = (await p.ok("POST", `${url}/undo`, { version: three.version })).title;
  expect(back.doc.county).toBe("First");
  const first = (await p.ok("POST", `${url}/undo`, { version: back.version })).title;
  expect(first.doc).toEqual(title.doc);
  expect((await p.post(`${url}/undo`, { version: first.version })).status).toBe(400);
});

test("two people changing one file can't overwrite each other", async () => {
  const { p, title, url } = await start(), other = await join(p);
  await other.ok("PUT", url, { version: 1, doc: { ...title.doc, county: "Theirs" } });
  const res = await p.call("PUT", url, { version: 1, doc: { ...title.doc, county: "Mine" } });
  expect([res.status, (await res.json()).code]).toEqual([409, "stale"]);
});

test("every choice on every list is accepted, saved and named in the history", async () => {
  const { p, title, url } = await start();
  let v = 1; const base = { ...title.doc, people: [...title.doc.people, { id: "b", name: "B" }, { id: "c", name: "C" }] };
  const save = async (doc: object) => { const t = (await p.ok("PUT", url, { version: v, doc })).title; v = t.version; return t.doc; };
  for (const [s] of stateNames) expect((await save({ ...base, state: s })).state).toBe(s);
  for (const [s] of helds) expect((await save({ ...base, held: s })).held).toBe(s);
  for (const [k, l] of [["life", lives], ["will", wills], ["sex", sexes]] as const) for (const [s] of l) expect((await save({ ...base, people: base.people.map((x: { id: string }) => (x.id === "b" ? { ...x, [k]: s } : x)) })).people.find((x: { id: string }) => x.id === "b")[k]).toBe(s);
  for (const [s] of ends) expect((await save({ ...base, marriages: [{ id: "m", a: "b", b: "owner", end: s }] })).marriages[0].end).toBe(s);
  for (const [how] of hows) for (const [paternity] of paternities) expect((await save({ ...base, births: [{ id: "x", child: "c", parent: "owner", how, paternity }] })).births[0]).toMatchObject({ how, paternity });
  for (const bad of [{ state: "GA" }, { held: "x" }, { deeds: [{ id: "d", date: "1974-13", from: "b", to: "c", part: "all" }] }, { people: [{ id: "../x", name: "A" }] }, { people: [{ id: "a", name: " " }] }]) expect((await p.call("PUT", url, { version: v, doc: { ...base, ...bad } })).status, JSON.stringify(bad)).toBe(400);
});

test("only this workspace's scans can be attached, and they go with the file", async () => {
  const { p, title, url } = await start(), other = await signUp();
  const mine = (await p.ok("POST", "/api/files", upload("dc.pdf", pdf))).file.id, theirs = (await other.ok("POST", "/api/files", upload("x.pdf", pdf))).file.id;
  const paper = (file: string) => ({ version: 1, doc: { ...title.doc, papers: [{ id: "p", name: "Death certificate", file, facts: ["death:owner", "death:nobody"] }] } });
  expect((await p.call("PUT", url, paper(theirs))).status).toBe(400);
  expect((await p.ok("PUT", url, paper(mine))).title.doc.papers[0].facts).toEqual(["death:owner"]);
  await p.ok("DELETE", url);
  expect([(await p.get(url)).status, (await p.get(`/api/files/${mine}`)).status, (await other.get(`/api/files/${theirs}`)).status]).toEqual([404, 404, 200]);
});

test("a closed file keeps everything, makes room, and can't be reopened past the limit", async () => {
  const { p, title, url } = await start();
  await p.ok("PATCH", url, { closed: true });
  expect((await p.ok("GET", url)).title).toMatchObject({ closed: true, doc: title.doc });
  for (let i = 0; i < 10; i++) await p.ok("POST", "/api/titles", lot);
  expect((await p.call("PATCH", url, { closed: false })).status).toBe(402);
});

test("every paper downloads", async () => {
  const { p, url } = await start();
  for (const what of ["affidavit", "shares", "missing", "tree", "facts", "sheet"]) {
    const res = await p.post(`${url}/print`, { what }), body = Buffer.from(await res.arrayBuffer());
    expect([res.status, res.headers.get("content-type")]).toEqual([200, what === "sheet" ? "text/csv; charset=utf-8" : "application/pdf"]);
    if (what !== "sheet") expect(body.subarray(0, 5).toString()).toBe("%PDF-");
  }
  expect((await p.post(`${url}/print`, { what: "../x" })).status).toBe(400);
});

test("every kind of scan we say we take is taken, kept and given back, and other kinds are refused", async () => {
  const { p, title, url } = await start(), raw = (s: string) => Buffer.from(s, "base64");
  const kinds: Record<string, [string, string | Buffer<ArrayBuffer>]> = {
    "application/pdf": ["scan.pdf", pdf], "text/plain": ["note.txt", "From the family Bible"],
    "image/png": ["scan.png", raw("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGN89+4dAwMDEwMDAwMDAwAhogLOinJPCQAAAABJRU5ErkJggg==")],
    "image/webp": ["scan.webp", raw("UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoCAAIAAUAmJaQAA3AA/vv2AAA=")],
    "image/jpeg": ["scan.jpg", raw("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAACAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD26iiigD//2Q==")],
  };
  expect(Object.keys(kinds).sort()).toEqual([...product.uploads.types].sort());
  let version = 1;
  for (const [type, [name, data]] of Object.entries(kinds)) {
    const file = (await p.ok("POST", "/api/files", upload(name, data))).file, papers = [{ id: "p", name, file: file.id, facts: ["death:owner"] }];
    const saved = (await p.ok("PUT", url, { version, doc: { ...title.doc, papers } })).title; version = saved.version;
    expect([file.type, saved.doc.papers[0].file, (await p.get(`/api/files/${file.id}`)).status], type).toEqual([type, file.id, 200]);
  }
  for (const [name, data] of [["page.html", "<!doctype html><script>1</script>"], ["scan.pdf", "MZ\0\0"], ["empty.txt", ""]]) expect((await p.post("/api/files", upload(name, data))).status, name).toBeGreaterThanOrEqual(400);
});
