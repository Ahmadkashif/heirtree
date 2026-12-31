/** Title files, always inside one workspace. */
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { Scoped } from "../server/scoped.ts";
import type { Workspace } from "../server/workspace.ts";
import { describe } from "./describe.ts";
import { type Doc, readDoc, tidy } from "./doc.ts";

export type TitleRow = { id: string; name: string; closed: number; version: number; doc: string; created_at: string; updated_at: string };
export type Title = Omit<TitleRow, "doc" | "closed"> & { doc: Doc; closed: boolean };
type Before = { id: string; number: number; doc: string; what: string; user_name: string; created_at: string };
export type Message = { id: string; text: string; read_at: string | null; created_at: string };

export const open = (r: TitleRow): Title => ({ id: r.id, name: r.name, version: r.version, created_at: r.created_at, updated_at: r.updated_at, closed: !!r.closed, doc: readDoc(JSON.parse(r.doc)) });
const columns = (doc: Doc) => ({ name: doc.name, doc: JSON.stringify(doc) });
const NAME = "That file", STALE = "Someone else changed this file while you had it open. Reload to see their change, then make yours again.";

export const addTitle = (data: Scoped, doc: Doc) => open(data.insert<TitleRow>("title", columns(tidy(doc))));
export const getTitle = (data: Scoped, id: string) => open(data.get<TitleRow>("title", id, NAME));
export const listTitles = (data: Scoped) => data.list<TitleRow>("title", { desc: true, limit: 5000 }).map(open);

/** Saves a change if nobody else changed the file first, and keeps the version before it. */
export function saveTitle(ws: Workspace, id: string, version: number, given: Doc): Title {
  return db().transaction(() => {
    const old = getTitle(ws.data, id), doc = tidy(given);
    if (old.version !== version) throw new Oops(409, STALE, "stale");
    const what = describe(old.doc, doc);
    if (!what.length) return old;
    ws.data.insert("title_before", { title_id: id, number: old.version, doc: JSON.stringify(old.doc), what: what.join(". "), user_name: ws.userName });
    db().prepare("delete from title_before where workspace_id = ? and title_id = ? and number <= ?").run(ws.id, id, old.version - 200);
    const now = open(ws.data.update<TitleRow>("title", id, { ...columns(doc), version: old.version + 1 }, NAME));
    ws.record("title.changed", now.name, undefined, what.join(". "));
    return now;
  }).immediate();
}
export const changesTo = (ws: Workspace, id: string) =>
  db().prepare("select id, number, what, user_name, created_at from title_before where workspace_id = ? and title_id = ? order by number desc limit 200").all(ws.id, id) as Omit<Before, "doc">[];

/** Puts the file back to how it was before its last change. Undoing again goes one step further back. */
export function undo(ws: Workspace, id: string, version: number): Title {
  return db().transaction(() => {
    const now = getTitle(ws.data, id);
    if (now.version !== version) throw new Oops(409, STALE, "stale");
    const last = db().prepare("select * from title_before where workspace_id = ? and title_id = ? order by number desc limit 1").get(ws.id, id) as Before | undefined;
    if (!last) throw new Oops(400, "There is nothing to undo.");
    ws.data.remove("title_before", last.id);
    const back = open(ws.data.update<TitleRow>("title", id, { ...columns(readDoc(JSON.parse(last.doc))), version: now.version + 1 }, NAME));
    ws.record("title.undone", back.name, last.what);
    return back;
  }).immediate();
}
export const messagesOf = (workspaceId: string, titleId: string) =>
  db().prepare("select id, text, read_at, created_at from title_message where workspace_id = ? and title_id = ? order by created_at desc limit 100").all(workspaceId, titleId) as Message[];
/** How many messages nobody has marked as read yet, for each file. */
export const unread = (workspaceId: string) => new Map((db().prepare("select title_id, count(*) n from title_message where workspace_id = ? and read_at is null group by title_id").all(workspaceId) as { title_id: string; n: number }[]).map((r) => [r.title_id, r.n]));
