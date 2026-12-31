import { expect, test } from "vitest";
import { type Person, pdf, signUp, upload } from "./helpers";
import { lot } from "./isolation-cases";

const paper = { id: "p", name: "Death certificate", facts: ["death:owner"] };
async function two(o: Person) {
  const scan = (await o.ok("POST", "/api/files", upload("death-certificate.pdf", pdf))).file.id as string;
  const make = async () => {
    const { title } = await o.ok("POST", "/api/titles", lot);
    return (await o.ok("PUT", `/api/titles/${title.id}`, { version: 1, doc: { ...title.doc, papers: [{ ...paper, file: scan }] } })).title;
  };
  return { first: await make(), second: await make(), opens: async () => (await o.get(`/api/files/${scan}`)).status, scan };
}

test("a scan that two title files share stays until the last of them is deleted", async () => {
  const o = await signUp(), { first, second, opens } = await two(o);
  await o.ok("DELETE", `/api/titles/${second.id}`);
  expect(await opens()).toBe(200);
  await o.ok("DELETE", `/api/titles/${first.id}`);
  expect(await opens()).toBe(404);
});

test("Undo still finds a scan after another title file that held it is deleted", async () => {
  const o = await signUp(), { first, second, opens, scan } = await two(o), url = `/api/titles/${first.id}`;
  const off = (await o.ok("PUT", url, { version: first.version, doc: { ...first.doc, papers: [{ ...paper, file: null }] } })).title;
  await o.ok("DELETE", `/api/titles/${second.id}`);
  expect((await o.ok("POST", `${url}/undo`, { version: off.version })).title.doc.papers[0].file).toBe(scan);
  expect(await opens()).toBe(200);
});
