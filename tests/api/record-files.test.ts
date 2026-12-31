import { expect, test } from "vitest";
import { join, pdf, signUp, upload } from "./helpers";
import { lot } from "./isolation-cases";

test("a member can't delete a scan that a title file holds, or one that Undo would bring back", async () => {
  const o = await signUp(), m = await join(o), { title } = await o.ok("POST", "/api/titles", lot), url = `/api/titles/${title.id}`;
  const scan = (await o.ok("POST", "/api/files", upload("death-certificate.pdf", pdf))).file.id as string;
  const blocked = async () => { expect((await m.call("DELETE", `/api/files/${scan}`)).status).toBe(409); expect((await o.get(`/api/files/${scan}`)).status).toBe(200); };
  const paper = { id: "p", name: "Death certificate", facts: ["death:owner"] };
  const held = (await o.ok("PUT", url, { version: 1, doc: { ...title.doc, papers: [{ ...paper, file: scan }] } })).title;
  await blocked();
  const off = (await o.ok("PUT", url, { version: held.version, doc: { ...held.doc, papers: [{ ...paper, file: null }] } })).title;
  await blocked();
  expect((await o.ok("POST", `${url}/undo`, { version: off.version })).title.doc.papers[0].file).toBe(scan);
  await o.ok("DELETE", url);
  expect((await o.get(`/api/files/${scan}`)).status).toBe(404);
});
