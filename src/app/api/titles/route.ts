import { type Doc, NewTitle, readDoc } from "@/product/doc";
import { addTitle, listTitles } from "@/product/titles";
import { api } from "@/server/api";
import { assertRoom } from "@/server/plans";

export const GET = api(({ ws }) => ({ titles: listTitles(ws.data) }));

export const POST = api(async ({ ws, body }) => {
  const { owner, died, ...rest } = await body(NewTitle);
  const doc: Doc = readDoc({ ...rest, owners: [{ person: "owner", share: "1" }], people: [{ id: "owner", name: owner, life: died ? "dead" : "unknown", died }] });
  assertRoom(ws.id, "open files");
  const title = addTitle(ws.data, doc);
  ws.record("title.added", title.name);
  return { title };
});
