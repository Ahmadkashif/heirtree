import { getTitle } from "@/product/titles";
import { api } from "@/server/api";
import { db } from "@/server/db";

/** Marks the title's messages as read. */
export const POST = api(({ ws, params }) => {
  const f = getTitle(ws.data, params.id);
  db().prepare("update title_message set read_at = ? where workspace_id = ? and title_id = ? and read_at is null").run(new Date().toISOString(), ws.id, f.id);
});
