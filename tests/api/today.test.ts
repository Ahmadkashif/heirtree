import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { words } from "../pdf-text";
import { type Person, signUp } from "./helpers";
import { lot } from "./isolation-cases";

let reader: Person;
vi.mock("@/server/page", () => ({ pageWorkspace: async () => ({ id: reader.ws, name: "Workshop", role: "owner", userId: reader.userId, userName: "Lee", sample: false, data: scoped(reader.ws) }) }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("404"); }, useRouter: () => ({ push() {}, refresh() {} }), usePathname: () => "/app" }));
afterEach(() => { vi.useRealTimers(); });
const html = async (page: unknown, props: object = {}) => renderToStaticMarkup(createElement("div", null, await (page as (p: object) => Promise<ReactElement>)(props)));
const title = (id: string, tab: string) => import("@/app/app/titles/[id]/page").then((m) => html(m.default, { params: Promise.resolve({ id }), searchParams: Promise.resolve({ tab }) }));

// In the first two the day in UTC is one ahead, and in the last one it is one behind.
const PLACES = [["America/New_York", "2027-01-15T01:00:00.000Z", "2027-01-14", "January 14, 2027"], ["America/Los_Angeles", "2027-01-15T01:00:00.000Z", "2027-01-14", "January 14, 2027"], ["Asia/Tokyo", "2027-01-14T20:00:00.000Z", "2027-01-15", "January 15, 2027"]] as const;
const start = async (zone: string, now: string) => { vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) }); const p = (reader = await signUp()); await p.ok("PUT", "/api/workspace/zone", { zone }); return { p, title: (await p.ok("POST", "/api/titles", lot)).title }; };

test.each(PLACES)("%s: a family's message, a printed paper, the history and the download have the day there", async (zone, now, day, nice) => {
  const { p, title: t } = await start(zone, now);
  db().prepare("insert into title_message (id, workspace_id, title_id, text, created_at) values (?, ?, ?, 'Ask Aunt Ro', ?)").run(`m-${zone}`, p.ws, t.id, now);
  expect(await title(t.id, "ask")).toContain(`Ask Aunt Ro</p><small class="soft">${nice}</small>`);
  const res = await p.post(`/api/titles/${t.id}/print`, { what: "shares" });
  expect(await words(new Uint8Array(await res.arrayBuffer()))).toContain(`Made ${nice}.`);
  db().prepare("update audit set at = ? where workspace_id = ?").run(now, p.ws);
  const list = await html((await import("@/app/app/history/page")).default);
  expect(list).toContain(nice.replace("January", "Jan")); expect(list).not.toContain("UTC");
  expect((await p.get("/api/workspace/export")).headers.get("content-disposition")).toContain(day);
});

test.each(PLACES)("%s: who may be under 18 goes by the day there, on the screen, in the list and on paper", async (zone, now, day) => {
  const { p, title: t } = await start(zone, now), { default: Files } = await import("@/app/app/page");
  const born = (daysAgo: number) => new Date(Date.parse(`${day}T00:00:00Z`) - daysAgo * 864e5).toISOString().slice(0, 10);
  const kid = (b: string) => ({ ...t.doc, people: [...t.doc.people.map((x: { id: string }) => (x.id === "owner" ? { ...x, died: "2020-05-01" } : x)), { id: "kid", name: "Kit Pell", born: b, life: "living" }], births: [{ id: "b", child: "kid", parent: "owner", how: "married", paternity: "proved" }] });
  let version = t.version; const look = async (b: string) => {
    version = (await p.ok("PUT", `/api/titles/${t.id}`, { version, doc: kid(b) })).title.version;
    const paper = await words(new Uint8Array(await (await p.post(`/api/titles/${t.id}/print`, { what: "missing" })).arrayBuffer())), says = "Kit Pell may be under 18";
    return { told: [(await title(t.id, "proof")).includes(says), paper.includes(says)], list: await html(Files) };
  };
  // 18 years are 6,574 and a half days.
  const over = await look(born(6575)), under = await look(born(6574));
  expect([over.told, under.told]).toEqual([[false, false], [true, true]]);
  expect(under.list).not.toBe(over.list);
});

test("a new zone doesn't move the day a fact was accepted", async () => {
  const { p, title: t } = await start("America/New_York", "2027-01-15T01:00:00.000Z"), url = `/api/titles/${t.id}`, accepted = { "death:owner": { by: "Lee", reason: "Seen the stone", on: "2027-01-14" } };
  await p.ok("PUT", url, { version: t.version, doc: { ...t.doc, accepted } }); await p.ok("PUT", "/api/workspace/zone", { zone: "Asia/Tokyo" });
  expect((await p.ok("GET", url)).title.doc.accepted["death:owner"].on).toBe("2027-01-14");
});
