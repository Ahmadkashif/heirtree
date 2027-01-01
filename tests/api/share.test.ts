import { expect, test } from "vitest";
import { db } from "@/server/db";
import { openShare } from "@/server/share";
import { Browser, type Person, signUp } from "./helpers";

const tokenIn = (url: string) => url.split("/s/")[1];
async function shared() {
  const p = await signUp();
  const { title } = await p.ok("POST", "/api/titles", { name: "Walter", state: "SC", owner: "Someone" });
  const ask = (what: string, extra = {}) => p.ok("POST", "/api/shares", { kind: "title", id: title.id, do: what, ...extra });
  const token = tokenIn((await ask("make")).link.url);
  return { p, title, ask, token };
}
const answer = (token: string, text = "Thank you", b = new Browser()) => b.post(`/api/shared/${token}`, { text });
const nameIn = (token: string) => openShare<{ name: string }>(token, "title", "10.9.9.9").row.name;

test("a visitor without an account sees one title and can only write a message", async () => {
  const { p, title, token } = await shared();
  await p.ok("POST", "/api/titles", { name: "Private", state: "SC", owner: "Someone" });
  expect(token).toMatch(/^[\w-]{22}$/);
  expect(nameIn(token)).toBe("Walter");
  expect((await answer(token, "Which papers do we need?")).status).toBe(200);
  expect((await answer(token, " ")).status).toBe(400);
  const now = (await p.ok("GET", `/api/titles/${title.id}`)).title;
  expect([now.version, now.doc]).toEqual([title.version, title.doc]);
  expect(db().prepare("select text, title_id, read_at from title_message where workspace_id = ?").all(p.ws)).toEqual([{ text: "Which papers do we need?", title_id: title.id, read_at: null }]);
  await p.ok("POST", `/api/titles/${title.id}/read`);
  expect(db().prepare("select read_at from title_message where workspace_id = ?").get(p.ws)).toEqual({ read_at: expect.any(String) });
});

test("a member can see the same link again, though the database can't show it", async () => {
  const { ask, token } = await shared();
  expect(tokenIn((await ask("make")).link.url)).toBe(token);
  for (const t of ["share", "audit", "outbox"]) expect(JSON.stringify(db().prepare(`select * from ${t}`).all())).not.toContain(token);
});

test("switching off, renewing and ending all kill the old address", async () => {
  const { ask, token } = await shared();
  const second = tokenIn((await ask("renew")).link.url);
  expect(second).not.toBe(token);
  expect([(await answer(token)).status, (await answer(second)).status]).toEqual([404, 200]);
  expect((await ask("stop")).link).toBeNull();
  expect((await answer(second)).status).toBe(404);
  const third = tokenIn((await ask("make")).link.url);
  expect([token, second]).not.toContain(third);
  db().prepare("update share set expires_at = '2020-01-01'").run();
  expect((await answer(third)).status).toBe(404);
  expect(() => nameIn(third)).toThrow("does not work any more");
});

test("extending keeps the address", async () => {
  const { ask, token } = await shared();
  const { link } = await ask("extend", { days: 400 });
  expect(tokenIn(link.url)).toBe(token);
  expect(new Date(link.expiresAt).getTime()).toBeGreaterThan(Date.now() + 399 * 86400_000);
});

test("the last day of a link goes by the workspace's zone", async () => {
  const { p, ask } = await shared();
  db().prepare("update share set expires_at = '2099-01-15T01:00:00.000Z', opened_at = '2027-01-14T20:00:00.000Z'").run();
  expect((await ask("make")).link).toMatchObject({ until: "2099-01-14", opened: "2027-01-14" });
  await p.ok("PUT", "/api/workspace/zone", { zone: "Asia/Tokyo" });
  expect((await ask("make")).link).toMatchObject({ until: "2099-01-15", opened: "2027-01-15" });
});

test("a link stops when its record or workspace is deleted", async () => {
  const { p, title, token } = await shared();
  await p.ok("DELETE", `/api/titles/${title.id}`);
  expect((await answer(token)).status).toBe(404);
  const other = await shared();
  await other.p.ok("POST", "/api/auth/organization/delete", { organizationId: other.p.ws });
  expect((await answer(other.token)).status).toBe(404);
});

test("nobody can make, stop or see a link to another workspace's record", async () => {
  const { title, token } = await shared();
  const b: Person = await signUp();
  for (const what of ["make", "renew", "extend", "stop"]) expect([what, (await b.post("/api/shares", { kind: "title", id: title.id, do: what })).status]).toEqual([what, 404]);
  expect((await answer(token)).status).toBe(200);
});

test("only listed tables can be shared, and a link opens only its own kind", async () => {
  const { p, token } = await shared();
  for (const kind of ["file", "user", "audit"]) expect((await p.post("/api/shares", { kind, id: "x", do: "make" })).status).toBe(400);
  expect(() => openShare(token, "file", "10.9.9.8")).toThrow("does not work any more");
});

test("after the secret changes, old links work until a member asks for the link again", async () => {
  const { ask, token } = await shared();
  process.env.AUTH_SECRET = "another secret that is long enough to use";
  try {
    expect(nameIn(token)).toBe("Walter");
    const now = tokenIn((await ask("make")).link.url);
    expect(now).not.toBe(token);
    expect(nameIn(now)).toBe("Walter");
    expect(() => nameIn(token)).toThrow();
  } finally { delete process.env.AUTH_SECRET; }
});

test("answers are limited by link, guesses by address, and other sites can't answer", async () => {
  const { token } = await shared();
  const evil = new Browser();
  evil.origin = "https://evil.example.com";
  expect((await answer(token, "Thank you", evil)).status).toBe(403);
  const byLink: number[] = [];
  for (let i = 0; i < 31; i++) byLink.push((await answer(token)).status);
  expect([byLink[0], byLink.at(-1)]).toEqual([200, 429]);
  const one = new Browser();
  const guesses: number[] = [];
  for (let i = 0; i < 121; i++) guesses.push((await answer("A".repeat(22), "Thank you", one)).status);
  expect([guesses[0], guesses.at(-1)]).toEqual([404, 429]);
});
