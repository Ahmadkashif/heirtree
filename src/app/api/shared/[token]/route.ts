import { z } from "zod";
import type { TitleRow } from "@/product/titles";
import { visitor } from "@/server/api";
import { Oops } from "@/server/errors";
import { scoped } from "@/server/scoped";

const Message = z.object({ text: z.string().trim().min(1, "Write your message first").max(2000, "Please keep it under 2,000 characters") });

/** A family member writes to the office from their private page. It changes nothing else. */
export const POST = visitor<TitleRow>("title", async ({ visit, body }) => {
  const { text } = await body(Message);
  const data = scoped(visit.workspaceId);
  if (data.list("title_message", { where: { title_id: visit.row.id }, limit: 100 }).length >= 100) throw new Oops(429, "This page has reached its limit of messages. Please call the office that sent it.");
  data.insert("title_message", { title_id: visit.row.id, text });
  visit.record("A family member", "title.wrote", visit.row.name);
});
