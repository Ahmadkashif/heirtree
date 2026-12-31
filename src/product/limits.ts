import { db } from "../server/db.ts";

/** How to count each limit of your own in product.config.ts. Only open files count. "members" and "storageMb" are counted by the kit. */
export const counters: Record<string, (workspaceId: string) => number> = {
  "open files": (id) => (db().prepare("select count(*) n from title where workspace_id = ? and closed = 0").get(id) as { n: number }).n,
};
