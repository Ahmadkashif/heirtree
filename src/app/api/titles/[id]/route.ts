import { z } from "zod";
import { Doc } from "@/product/doc";
import { assertCanDelete } from "@/product/finished";
import { getTitle, saveTitle, type TitleRow, WHY } from "@/product/titles";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";
import { deleteFile, fileInUse } from "@/server/files";
import { assertRoom } from "@/server/plans";

export const GET = api(({ ws, params }) => ({ title: getTitle(ws.data, params.id) }));

export const PUT = api(async ({ ws, params, body }) => {
  const { version, doc } = await body(z.object({ version: z.number().int(), doc: Doc }));
  const had = getTitle(ws.data, params.id).doc.papers.map((p) => p.file);
  // An attached scan must be one of this workspace's own.
  for (const p of doc.papers) if (p.file && !had.includes(p.file) && !ws.data.find("file", p.file)) throw new Oops(400, "That scan was not found. Upload it again.");
  return { title: saveTitle(ws, params.id, version, doc) };
});

export const PATCH = api(async ({ ws, params, body }) => {
  const { closed } = await body(z.object({ closed: z.boolean() }));
  const t = getTitle(ws.data, params.id);
  if (!closed && t.closed) assertRoom(ws.id, "open files");
  ws.data.update<TitleRow>("title", t.id, { closed });
  ws.record(closed ? "title.closed" : "title.reopened", t.name);
});

export const DELETE = api(({ ws, params }) => {
  const t = getTitle(ws.data, params.id);
  assertCanDelete(ws, t, WHY);
  ws.data.remove("title", t.id);
  // Another record, or its Undo history, may hold the same scan.
  for (const p of t.doc.papers) if (p.file && ws.data.find("file", p.file) && !fileInUse(ws.id, p.file)) deleteFile(ws.id, p.file);
  ws.record("title.deleted", t.name);
});
