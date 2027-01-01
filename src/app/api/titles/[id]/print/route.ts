import { z } from "zod";
import { print, prints } from "@/product/print";
import { getTitle } from "@/product/titles";
import { api, download } from "@/server/api";
import { limit } from "@/server/limit";
import { today } from "@/server/zone";

// Allowed after a trial ends: people can always get their finished papers out.
export const POST = api(async ({ ws, params, body }) => {
  const { what } = await body(z.object({ what: z.enum(prints) }));
  limit(`print:${ws.userId}`, 60, 600);
  const t = getTitle(ws.data, params.id), out = await print(what, t.doc, today(ws), ws.name);
  ws.record("title.printed", t.name, undefined, out.name);
  return download(out.data as BodyInit, out.name, out.type);
}, { always: true });
