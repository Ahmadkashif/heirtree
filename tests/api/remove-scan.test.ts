import { expect, test } from "vitest";
import { db } from "@/server/db";
import { join, pdf, type Person, signUp, upload } from "./helpers";
import { lot } from "./isolation-cases";

const scanOf = async (p: Person, name = "Death certificate Ann SECRET-B.pdf") => (await p.ok("POST", "/api/files", upload(name, pdf))).file.id as string;
const make = async (p: Person) => (await p.ok("POST", "/api/titles", lot)).title;
const papers = async (p: Person, r: any, list: unknown[]) => (await p.ok("PUT", `/api/titles/${r.id}`, { version: r.version, doc: { ...r.doc, papers: list } })).title;
const attach = (p: Person, r: any, file: string) => papers(p, r, [{ id: "p", name: "Death certificate", facts: ["death:owner"], file }]);
const takeOff = (p: Person, r: any) => papers(p, r, [{ id: "p", name: "Death certificate", facts: ["death:owner"], file: null }]);
const status = async (p: Person, method: string, url: string, body?: unknown) => (await p.call(method, url, body)).status;

test("an owner removes a scan that was taken off, the log names no one, and Undo leaves no dead link", async () => {
  const o = await signUp(), m = await join(o), scan = await scanOf(o), right = await scanOf(o, "right.pdf"), url = `/api/files/${scan}/for-good`;
  let r = await attach(o, await make(o), scan);
  // While it is shown, nobody can.
  expect(await status(o, "DELETE", url)).toBe(409);
  r = await attach(o, r, right);
  expect(await status(m, "DELETE", url)).toBe(403);
  expect(await status(o, "GET", `/api/files/${scan}`)).toBe(200);

  await o.ok("DELETE", url);
  expect(await status(o, "GET", `/api/files/${scan}`)).toBe(404);
  expect(db().prepare("select 1 from title_before where instr(doc, ?) > 0").get(scan)).toBeUndefined();
  expect(db().prepare("select subject, user_name from audit where workspace_id = ? and action = 'file.removed'").all(o.ws)).toEqual([{ subject: "a scan", user_name: o.email.split("@")[0] }]);
  r = (await o.ok("POST", `/api/titles/${r.id}/undo`, { version: r.version })).title;
  expect(r.doc.papers).toEqual([expect.objectContaining({ name: "Death certificate", file: null })]);
  expect(r.doc.papers[0].file ?? null).toBeNull();
  expect(await status(o, "GET", `/api/files/${right}`)).toBe(200);
});

test("a scan stays while another record shows it or a closed record's history holds it", async () => {
  const o = await signUp(), scan = await scanOf(o), url = `/api/files/${scan}/for-good`, first = await attach(o, await make(o), scan), second = await attach(o, await make(o), scan);
  const off = await takeOff(o, first);
  expect(await status(o, "DELETE", url)).toBe(409);
  await takeOff(o, second);
  await o.ok("PATCH", `/api/titles/${first.id}`, { closed: true });
  expect(await status(o, "DELETE", url)).toBe(409);
  // A refusal changes nothing: both can still undo.
  await o.ok("PATCH", `/api/titles/${first.id}`, { closed: false });
  expect((await o.ok("POST", `/api/titles/${first.id}/undo`, { version: off.version })).title.doc.papers[0].file).toBe(scan);
  await takeOff(o, (await o.ok("GET", `/api/titles/${first.id}`)).title);
  await o.ok("DELETE", url);
  expect(await status(o, "GET", `/api/files/${scan}`)).toBe(404);
});

test("someone with an old copy open can't put a removed scan back", async () => {
  const o = await signUp(), scan = await scanOf(o), held = await attach(o, await make(o), scan), off = await takeOff(o, held);
  await o.ok("DELETE", `/api/files/${scan}/for-good`);
  expect(await status(o, "PUT", `/api/titles/${off.id}`, { version: off.version, doc: held.doc })).toBe(400);
});
