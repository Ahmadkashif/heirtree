import { readFileSync } from "node:fs";
import { expect, test, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { db } from "@/server/db";
import { join, pdf, type Person, signUp, upload } from "./helpers";
import { lot } from "./isolation-cases";

const two = async () => { const owner = await signUp("Office"), member = await join(owner); return { owner, member }; };
const add = async (p: Person) => (await p.ok("POST", "/api/titles", lot)).title;
const at = (t: { id: string }) => `/api/titles/${t.id}`;
const save = async (p: Person, t: any, change: object) => (await p.ok("PUT", at(t), { version: t.version, doc: { ...t.doc, ...change } })).title;
const close = (p: Person, t: any, closed = true) => p.ok("PATCH", at(t), { closed });
const undo = (p: Person, t: any) => p.post(`${at(t)}/undo`, { version: t.version });
const scan = async (p: Person) => (await p.ok("POST", "/api/files", upload("cert.pdf", pdf))).file.id as string;
const paper = (file: string) => ({ papers: [{ id: "p", name: "Death certificate", file, facts: ["death:owner"] }] });
const nameOf = (p: Person) => p.email.split("@")[0];

test("a member can delete a file that was never closed, and undo in it as before", async () => {
  const { member } = await two(), t = await save(member, await add(member), { county: "First" });
  expect((await undo(member, t)).status).toBe(200);
  expect(db().prepare("select count(*) n from title_undone").get()).toEqual({ n: 0 });
  expect((await member.ok("GET", `${at(t)}/changes`)).changes).toEqual([]);
  expect((await member.call("DELETE", at(t))).status).toBe(200);
});

test("a closed file can only be deleted by an owner, also after it is opened again, and the refusal says who to ask", async () => {
  const { owner, member } = await two(), t = await add(member);
  await close(member, t);
  const no = await member.call("DELETE", at(t));
  expect([no.status, await no.json()]).toEqual([403, expect.objectContaining({ code: "owner_only", error: `This file was closed once. Only an owner can delete it. Ask ${nameOf(owner)}.` })]);
  await close(member, t, false);
  expect((await member.call("DELETE", at(t))).status).toBe(403);
  expect((await owner.call("DELETE", at(t))).status).toBe(200);
});

test("undo is refused while the file is closed", async () => {
  const { owner, member } = await two(), t = await save(member, await add(member), { county: "First" });
  await close(member, t);
  for (const p of [member, owner]) { const no = await undo(p, t); expect([no.status, (await no.json()).error]).toEqual([409, "This file is closed. Open it again first, then undo."]); }
  expect((await member.ok("GET", at(t))).title.doc.county).toBe("First");
  await close(member, t, false);
  expect((await undo(member, t)).status).toBe(200);
});

test("after a file was closed once, undo keeps the version it replaces, with its scan", async () => {
  const { owner, member } = await two(), file = await scan(owner), t = await save(owner, await add(owner), { ...paper(file), county: "As closed" });
  await close(owner, t); await close(member, t, false);
  const back = (await (await undo(member, t)).json()).title;
  expect([back.doc.county, back.doc.papers]).toEqual(["", []]);
  const kept = db().prepare("select * from title_undone where title_id = ?").get(t.id) as { doc: string };
  expect(kept).toMatchObject({ made_by: nameOf(owner), user_name: nameOf(member), number: t.version });
  expect(JSON.parse(kept.doc)).toEqual(t.doc);
  const { changes } = await member.ok("GET", `${at(t)}/changes`);
  expect(changes).toEqual([expect.objectContaining({ made_by: nameOf(owner), user_name: nameOf(member), what: expect.stringContaining("As closed") })]);
  // The scan belongs to the version that was kept.
  expect((await member.call("DELETE", `/api/files/${file}`)).status).toBe(409);
  expect((await owner.get(`/api/files/${file}`)).status).toBe(200);
});

test("an owner can still take a wrong scan out of a version that undo kept", async () => {
  const { owner } = await two(), file = await scan(owner), t = await save(owner, await add(owner), paper(file));
  await close(owner, t); await close(owner, t, false); await undo(owner, t);
  await close(owner, t);
  expect((await owner.call("DELETE", `/api/files/${file}/for-good`)).status).toBe(409);
  await close(owner, t, false);
  await owner.ok("DELETE", `/api/files/${file}/for-good`);
  expect((await owner.get(`/api/files/${file}`)).status).toBe(404);
  const { doc } = db().prepare("select doc from title_undone where title_id = ?").get(t.id) as { doc: string };
  expect(JSON.parse(doc).papers).toEqual([expect.objectContaining({ name: "Death certificate", file: null })]);
});

test("a file that was closed once keeps more than 200 versions", async () => {
  const { member } = await two(); let t = await save(member, await add(member), { county: "As closed" });
  await close(member, t); await close(member, t, false);
  db().prepare("update title set version = 300 where id = ?").run(t.id); t = { ...t, version: 300 };
  t = await save(member, t, { county: "Later" });
  expect(db().prepare("select count(*) n from title_before where title_id = ?").get(t.id)).toEqual({ n: 2 });
});

test("deleting a file takes its kept versions with it", async () => {
  const { owner } = await two(), t = await save(owner, await add(owner), { county: "First" });
  await close(owner, t); await close(owner, t, false); await undo(owner, t);
  await owner.ok("DELETE", at(t));
  expect(db().prepare("select count(*) n from title_undone where title_id = ?").get(t.id)).toEqual({ n: 0 });
});

test("files from before this change get the mark too, also when they were opened again", async () => {
  const { member } = await two(), closed = await add(member), opened = await save(member, await add(member), { name: "Opened again" }), never = await save(member, await add(member), { name: "Never closed" });
  await close(member, closed); await close(member, opened); await close(member, opened, false);
  db().prepare("update title set finished_at = null").run();
  const sql = readFileSync("migrations/0101_finished.sql", "utf8");
  db().exec(sql.slice(sql.indexOf("update title set finished_at = coalesce(")));
  for (const [t, status] of [[closed, 403], [opened, 403], [never, 200]] as const) expect((await member.call("DELETE", at(t))).status).toBe(status);
});

const server = vi.hoisted(() => ({ ws: null as unknown }));
vi.mock("@/server/page", () => ({ pageWorkspace: async () => server.ws }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("404"); }, useRouter: () => ({ push() {}, refresh() {} }), usePathname: () => "/app" }));
test("the page offers Delete and Undo only to those who can use them", async () => {
  const { owner, member } = await two(), t = await add(member), { default: Page } = await import("@/app/app/titles/[id]/page"), { scoped } = await import("@/server/scoped");
  const html = async (role: string) => { server.ws = { id: owner.ws, role, userId: member.userId, userName: "Sam", data: scoped(owner.ws) }; return renderToStaticMarkup(createElement("div", null, await Page({ params: Promise.resolve({ id: t.id }), searchParams: Promise.resolve({ tab: "changes" }) } as never))); };
  const has = (h: string) => [h.includes(">Undo</button>"), h.includes(">Delete</button>"), h.includes("Only an owner can delete it. Ask")];
  expect(has(await html("member"))).toEqual([true, true, false]);
  await close(member, t);
  expect(has(await html("member"))).toEqual([false, false, true]);
  expect(has(await html("owner"))).toEqual([false, true, false]);
  await close(member, t, false);
  expect(has(await html("member"))).toEqual([true, false, true]);
});
