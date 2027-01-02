import { expect, type Page, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { words } from "../pdf-text";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, quietLink, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});
const saved = (page: Page) => expect(page.getByText("Saved", { exact: true })).toBeVisible();
const tab = async (page: Page, name: string) => { await page.getByRole("tab", { name }).click(); await expect(page.getByRole("tab", { name })).toHaveAttribute("aria-selected", "true"); };
const head = (page: Page, text: string) => expect(page.getByRole("heading", { level: 1, name: text })).toBeVisible();
async function addFile(page: Page, name: string, state: string, owner: string, died = "") {
  await page.goto("/app/new");
  await page.getByLabel("Name of the land").fill(name);
  await page.getByLabel("State where the land is").selectOption(state);
  await page.getByLabel("Owner on the last deed").fill(owner);
  await page.getByLabel("When they died").fill(died);
  await page.getByRole("button", { name: "Start the family tree" }).click();
  await expect(page.getByRole("tab", { name: "Family", exact: true })).toBeVisible();
}
/** Adds someone from the open panel of another person. */
async function add(page: Page, what: string, name: string) {
  await page.getByRole("button", { name: what }).click();
  const form = page.getByRole("form", { name: what });
  await form.getByLabel("Name").fill(name);
  await form.getByRole("button", { name: "Add" }).click();
  if (await form.isVisible()) await form.getByRole("button", { name: "Done" }).click();
}
const open = async (page: Page, name: string) => { await page.locator(".tree").getByRole("button", { name: new RegExp(`^${name}`) }).click(); await expect(page.getByRole("heading", { level: 2, name })).toBeVisible(); };
const fill = async (page: Page, label: string, value: string) => { const box = page.getByLabel(label, { exact: true }); await box.fill(value); await box.blur(); };
const print = async (page: Page, name: string) => {
  const got = page.waitForEvent("download");
  await page.getByRole("button", { name: `Download ${name}` }).click();
  const file = await got; return { name: file.suggestedFilename(), data: readFileSync(await file.path()) };
};

test("a stranger signs up, draws a family, proves a link, prints the affidavit and comes back to it", async ({ page, browser }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

  const email = await signUp(page, "June", "Larkfield Title");
  await expect(page.getByRole("heading", { name: "No files yet" })).toBeVisible();
  await addFile(page, "Lot 8, Creek Road", "SC", "Amos Reed", "5/4/1979");
  await head(page, "Lot 8: not worked out yet");
  await open(page, "Amos Reed");
  await page.getByLabel("Will", { exact: true }).selectOption({ label: "No will found" });
  await page.getByLabel("Sex on record").selectOption({ label: "Man" });
  await add(page, "Add a husband or wife", "Cora Reed");
  await add(page, "Add a child", "Dale Reed");
  await add(page, "Add a child", "Esther Reed");
  await head(page, "Lot 8: 3 heirs");
  await saved(page);
  await checkPage(page);

  // Esther died later and left a son, whose parents never married.
  await open(page, "Esther Reed");
  await page.getByLabel("Living?").selectOption({ label: "Has died" });
  await fill(page, "Died", "not a date");
  await expect(page.getByText("Try 1974, March 1974 or 3/12/1974")).toBeVisible();
  await fill(page, "Died", "June 9, 2004");
  await add(page, "Add a child", "Floyd Reed");
  await expect(page.locator(".tree").getByRole("button", { name: /^Floyd Reed/ })).toContainText("1/3");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.locator(".tree").getByRole("button", { name: /^Floyd Reed/ })).toHaveCount(0);
  await add(page, "Add a child", "Floyd Reed");
  await saved(page);

  await tab(page, "Proof");
  const line = page.locator(".fact", { hasText: "Amos Reed died on May 4, 1979" });
  await line.getByRole("button", { name: /^Add the paper/ }).click();
  await line.getByLabel("Name of the paper").fill("Death certificate, Amos Reed");
  await line.getByLabel("Scan, if you have one").setInputFiles({ name: "amos.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64") });
  await line.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Backs 1 fact. Scan attached")).toBeVisible();
  const will = page.locator(".fact", { hasText: "Amos Reed left no will" });
  await will.getByRole("button", { name: /^Accept without a paper/ }).click();
  await will.getByLabel("Your name").fill("June");
  await will.getByLabel("What you relied on").fill("Searched the index");
  await will.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("2 facts settled")).toBeVisible();
  await saved(page);
  await checkPage(page);

  await tab(page, "Shares");
  await expect(page.getByRole("row", { name: /Dale Reed 1\/3/ })).toBeVisible();
  await checkPage(page);

  // Dale sells half of his share to a neighbor.
  await tab(page, "Land and deeds");
  await page.getByRole("button", { name: "Add a deed" }).click();
  await page.getByLabel("From", { exact: true }).selectOption({ label: "Dale Reed" });
  await page.getByLabel("To", { exact: true }).selectOption({ label: "Someone new" });
  await page.getByLabel("Name of the buyer").fill("Gale Hart");
  await page.getByLabel("Date of the deed").fill("5/20/1992");
  await page.getByLabel("How much of the share").fill("1/2");
  await page.getByRole("button", { name: "Save deed" }).click();
  await expect(page.getByText("Dale Reed to Gale Hart, May 20, 1992, moved 1/6")).toBeVisible();
  await checkPage(page);

  await tab(page, "Print");
  await fill(page, "Name", "Hattie Doe");
  await checkPage(page);
  const paper = await print(page, "Affidavit of heirship, draft"), text = await words(paper.data);
  expect(paper.name).toBe("Lot 8 affidavit draft.pdf");
  for (const s of ["Hattie Doe", "Amos Reed", "Cora Reed", "Floyd Reed", "Gale Hart", "1/6", "Draft for attorney review", "[no paper yet]"]) expect(text).toContain(s);
  expect((await print(page, "Spreadsheet of shares")).data.toString()).toContain('"Gale Hart","1/6","16.67%"');

  // The family's private page.
  await tab(page, "Ask the family");
  await page.getByRole("button", { name: "Make a link" }).click();
  const url = await page.locator("[data-part=share] code").innerText();
  await tab(page, "Proof"); await tab(page, "Ask the family");
  await expect(page.locator("[data-part=share] code")).toHaveText(url);
  const other = await browser.newContext({ viewport: page.viewportSize()! }), visitor = await other.newPage();
  const res = await visitor.goto(url);
  await quietLink(other.request, url);
  expect(res!.headers()["x-robots-tag"]).toContain("noindex");
  await head(visitor, "Can you help us find these papers?");
  await expect(visitor.getByRole("heading", { name: "Esther Reed died on June 9, 2004" })).toBeVisible();
  expect(await visitor.locator("main").innerText()).not.toMatch(/\d+\/\d+|amos\.png|Searched the index/);
  await checkPage(visitor);
  await visitor.getByLabel("Your message").fill("I have the funeral program.");
  await visitor.getByRole("button", { name: "Send to the office" }).click();
  await expect(visitor.getByText("Sent. They will see it")).toBeVisible();
  await page.goto("/app");
  await page.getByRole("link", { name: "1 new message" }).click();
  await expect(page.getByText("I have the funeral program.")).toBeVisible();
  await page.getByRole("button", { name: "Mark as read" }).click();
  await expect(page.getByRole("button", { name: "Mark as read" })).toHaveCount(0);
  await page.getByRole("button", { name: "Switch off" }).click();
  await expect(page.getByRole("button", { name: "Make a link" })).toBeVisible();
  expect((await visitor.goto(url))!.status()).toBe(404);
  await other.close();

  // Out and in again: it is all still there.
  await openMenu(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await signIn(page, email);
  await page.getByRole("link", { name: "Lot 8, Creek Road" }).click();
  await head(page, "Lot 8: 4 heirs");
  await tab(page, "Changes");
  await expect(page.locator(".column .changes > li")).not.toHaveCount(0);
  await expect(page.locator(".column .changes > li").first()).toContainText("June, ");
  expect(errors).toEqual([]);
});

test("two deeds of one day typed the wrong way round: both results, a mark, and the mark ends with the next deed", async ({ page }) => {
  test.setTimeout(90_000);
  await signUp(page, "Della", "Order Title");
  await addFile(page, "Lot 5, Hill Road", "SC", "Amos Reed", "5/4/1979");
  await open(page, "Amos Reed");
  await page.getByLabel("Will", { exact: true }).selectOption({ label: "No will found" });
  await add(page, "Add a child", "Dale Reed"); await add(page, "Add a child", "Esther Reed"); await saved(page);
  const deed = async (from: string, to: string, fresh = false) => {
    await page.getByRole("button", { name: "Add a deed" }).click();
    await page.getByLabel("From", { exact: true }).selectOption({ label: from }); await page.getByLabel("To", { exact: true }).selectOption({ label: fresh ? "Someone new" : to });
    if (fresh) await page.getByLabel("Name of the buyer").fill(to);
    await page.getByLabel("Date of the deed").fill("5/20/1992"); await page.getByRole("button", { name: "Save deed" }).click();
    await expect(page.getByText(`${from} to ${to}, May 20, 1992`)).toBeVisible();
  };
  // Gale held nothing before that day and passes on what Dale gave. Dale's deed is typed again, so it stands last.
  await tab(page, "Land and deeds"); await deed("Dale Reed", "Gale Hart", true); await deed("Gale Hart", "Ivy Lane", true);
  await page.getByRole("button", { name: "Remove the deed from Dale Reed" }).click(); await deed("Dale Reed", "Gale Hart");
  await expect(page.getByText("Gale Hart to Ivy Lane, May 20, 1992, moved 1/2")).toBeVisible();
  await saved(page); await tab(page, "Proof");
  const point = page.locator(".fact", { hasText: "We follow the 2 deeds dated May 20, 1992" });
  await expect(point).toContainText("Dale Reed to Gale Hart, then Gale Hart to Ivy Lane. That gives: Ivy Lane 1/2, Gale Hart nothing. In the order they were typed it would be: Ivy Lane nothing, Gale Hart 1/2.");
  await expect(point).toContainText("To check"); await checkPage(page);
  const paper = async () => { await tab(page, "Print"); return (await words((await print(page, "Affidavit of heirship, draft")).data)).replace(/\s+/g, " "); };
  expect(await paper()).toContain("To check: We follow the 2 deeds dated May 20, 1992");
  await tab(page, "Proof"); await point.getByRole("button", { name: /^Mark as checked/ }).click();
  await point.getByLabel("Your name").fill("Della"); await point.getByLabel("What you relied on").fill("The deed index"); await point.getByRole("button", { name: "Save" }).click();
  await page.getByText("1 fact settled").click(); await expect(point).toContainText("Della: The deed index"); await saved(page);
  expect(await paper()).not.toContain("To check:");
  // A third deed on that day has to be checked again.
  await tab(page, "Land and deeds"); await deed("Ivy Lane", "Esther Reed"); await saved(page);
  await tab(page, "Proof"); await expect(page.locator(".fact.check", { hasText: "3 deeds dated May 20, 1992" })).toBeVisible();
  // Esther held a share before. If she gives one too, both orders are possible, so the typed one stays.
  await tab(page, "Land and deeds"); await deed("Esther Reed", "Dale Reed"); await saved(page);
  await tab(page, "Proof"); await expect(page.locator(".fact.check", { hasText: "The order of the 4 deeds dated May 20, 1992 decides the shares. We follow them as they were typed: Gale Hart to Ivy Lane, then" })).toBeVisible(); await checkPage(page);
});

test("a changed date opens a mark and a paper again, Undo brings them back, and the paper is confirmed", async ({ page, browser }) => {
  test.setTimeout(90_000);
  await signUp(page, "Mara", "Mark Title"); await addFile(page, "Lot 6, Ridge Road", "SC", "Amos Reed", "5/4/1979"); await open(page, "Amos Reed");
  await page.getByLabel("Will", { exact: true }).selectOption({ label: "No will found" }); await add(page, "Add a child", "Dale Reed"); await open(page, "Dale Reed");
  await page.getByLabel("Living?").selectOption({ label: "Has died" }); await fill(page, "Died", "6/9/2004"); await add(page, "Add a child", "Floyd Reed"); await saved(page); await tab(page, "Proof");
  const amos = page.locator(".proof .fact", { hasText: "Amos Reed died on" }), dale = page.locator(".proof .fact", { hasText: "Dale Reed died on" }), settled = page.locator(".proof .done > summary");
  await amos.getByRole("button", { name: /^Accept without a paper/ }).click(); await amos.getByLabel("Your name").fill("Mara"); await amos.getByLabel("What you relied on").fill("The gravestone"); await amos.getByRole("button", { name: "Save" }).click();
  await dale.getByRole("button", { name: /^Add the paper/ }).click(); await dale.getByLabel("Name of the paper").fill("Obituary, Dale Reed"); await dale.getByRole("button", { name: "Save" }).click();
  await settled.click(); await expect(amos).toContainText("Mara: The gravestone"); await expect(dale).toContainText("Has a paper"); await saved(page);
  await tab(page, "Ask the family"); await page.getByRole("button", { name: "Make a link" }).click(); const link = await page.locator("[data-part=share] code").innerText();
  // Another date for each.
  const died = async (who: string, on: string) => { await page.getByRole("tab", { name: "Family", exact: true }).click(); await page.locator(".tree").getByRole("button", { name: new RegExp(`^${who}`) }).click(); await fill(page, "Died", on); await saved(page); await tab(page, "Proof"); };
  await died("Amos Reed", "5/5/1979"); await died("Dale Reed", "6/10/2004");
  await expect(amos).toContainText("No paper"); await expect(amos).toContainText(/Mara accepted this without a paper on .*\. The file has changed since, so it has to be checked again\./);
  await expect(dale).toContainText("To check"); await expect(dale).toContainText("Obituary, Dale Reed backed this before the file changed. Check that it shows what is entered now."); await checkPage(page);
  // The family is asked for what nobody has, and not for the paper the office holds. Who accepted what stays in the office.
  const family = await (await browser.newContext()).newPage(); await family.goto(link);
  await expect(family.getByText("Amos Reed died on May 5, 1979")).toBeVisible(); await expect(family.getByText("Dale Reed died on")).toHaveCount(0); await expect(family.getByText("Mara")).toHaveCount(0); await family.context().close();
  await page.getByRole("button", { name: "Undo" }).click(); await settled.click(); await expect(dale).toContainText("Has a paper"); await expect(dale).toContainText("June 9, 2004");
  await page.getByRole("button", { name: "Undo" }).click(); await expect(amos).toContainText("Mara: The gravestone"); await saved(page);
  await died("Dale Reed", "6/10/2004"); await dale.getByRole("button", { name: /^Confirm the paper/ }).click(); await settled.click(); await expect(dale).toContainText("Has a paper"); await saved(page);
  await page.reload(); await settled.click(); await expect(dale).toContainText("Obituary, Dale Reed"); await expect(dale).toContainText("Has a paper");
  await tab(page, "Changes"); await expect(page.getByText('Confirmed that "Obituary, Dale Reed" shows 1 fact as entered now')).toBeVisible();
});

test.describe("a browser in another time zone", () => {
  test.use({ timezoneId: "Asia/Tokyo" });
  test("the list of changes shows the workspace's time", async ({ page }) => {
    await signUp(page, "Zoe", "Zone Title"); await addFile(page, "Lot 7, Ridge Road", "SC", "Amos Reed", "5/4/1979");
    const ask = (path: string, method: string, body: object) => page.evaluate(([p, m, b]) => fetch(p, { method: m, headers: { "content-type": "application/json" }, body: b }).then((r) => r.status), [path, method, JSON.stringify(body)]);
    expect(await ask("/api/workspace/zone", "PUT", { zone: "America/Denver" })).toBe(200);
    // Once a file was closed, the list also says when an undone change was made.
    for (const closed of [true, false]) expect(await ask(`/api/titles/${new URL(page.url()).pathname.split("/").pop()}`, "PATCH", { closed })).toBe(200);
    await page.reload(); await open(page, "Amos Reed"); await fill(page, "Died", "5/5/1979"); await saved(page); await page.getByRole("button", { name: "Undo" }).click(); await saved(page);
    const list = page.waitForResponse(/\/api\/titles\/[^/]+\/changes$/); await tab(page, "Changes");
    const { changes } = await (await list).json() as { changes: { created_at: string; made_at: string | null }[] }, undone = changes.find((c) => c.made_at)!;
    const there = (at: string) => new Date(at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Denver" });
    await expect(page.locator(".changes li", { hasText: "Undone: " }).locator("small")).toHaveText(`Zoe, ${there(undone.created_at)}. The change was made by Zoe, ${there(undone.made_at!)}`);
  });
});

test("a family comes in from a family tree file and from a typed list", async ({ page }) => {
  await signUp(page, "Bringer");
  await addFile(page, "Lot 2, Hill Road", "VA", "Ada Moss", "2001");
  await page.getByRole("button", { name: "Bring in a family" }).click();
  await page.getByLabel("GEDCOM or text file").setInputFiles({ name: "moss.ged", mimeType: "text/plain", buffer: Buffer.from("0 HEAD\n0 @I1@ INDI\n1 NAME Ada /Moss/\n1 DEAT\n2 DATE 3 MAR 2001\n0 @I2@ INDI\n1 NAME Ben /Moss/\n0 @I3@ INDI\n1 NAME Cal /Moss/\n1 BIRT\n2 DATE sometime\n0 @F1@ FAM\n1 WIFE @I1@\n1 CHIL @I2@\n1 CHIL @I3@\n0 TRLR\n") });
  await expect(page.getByText("3 people, 0 marriages and 2 children read.")).toBeVisible();
  await expect(page.getByText('Cal Moss: the date "sometime"')).toBeVisible();
  await checkPage(page);
  await page.getByLabel("Who in the list is Ada Moss?").selectOption({ label: "Ada Moss" });
  await page.getByRole("button", { name: "Add to this file" }).click();
  await head(page, "Lot 2: 2 heirs");
  await page.getByRole("button", { name: "Bring in a family" }).click();
  await page.getByLabel("The list").fill("Ada Moss\n  Dot Moss, living");
  await page.getByLabel("Who in the list is Ada Moss?").selectOption({ label: "Ada Moss" });
  await page.getByRole("button", { name: "Add to this file" }).click();
  await head(page, "Lot 2: 3 heirs");
  await saved(page);
});

test("a stepfather's adoption, a divorce between two owners and a child entered twice: each says what it does", async ({ page }) => {
  test.setTimeout(120_000);
  await signUp(page, "Hana", "Step Title");
  await addFile(page, "Lot 8, Sample Creek Road", "VA", "Sample Ward", "3/10/2005");
  await open(page, "Sample Ward");
  await page.getByLabel("Will", { exact: true }).selectOption({ label: "No will found" });
  await add(page, "Add a husband or wife", "Sample Beth");
  await page.getByLabel("How it ended").selectOption({ label: "Divorced" }); await fill(page, "Date of the order", "5/1/1985");
  await add(page, "Add a child", "Sample Ann"); await add(page, "Add a child", "Sample Cole");
  await open(page, "Sample Beth"); await add(page, "Add a husband or wife", "Sample Dan");
  await open(page, "Sample Cole"); await page.getByRole("button", { name: "Add a parent" }).click();
  const form = page.getByRole("form", { name: "Add a parent" }); await form.getByLabel("Who?").selectOption({ label: "Sample Dan" }); await form.getByRole("button", { name: "Add" }).click();
  await page.getByLabel("How Sample Dan is a parent").selectOption({ label: "Adopted" }); await saved(page);
  await expect(page.locator(".tree").getByRole("button", { name: /^Sample Cole/ }).first()).toContainText("1/2");
  await tab(page, "Shares"); await expect(page.getByText("In Virginia that leaves the tie to Sample Ward as it was")).toBeVisible();
  await page.getByText("The law used, with links to the text").click(); await expect(page.getByRole("link", { name: /^Va\. Code 64\.2-102/ })).toBeVisible(); await checkPage(page);

  // The same family on land in South Carolina.
  await tab(page, "Land and deeds"); await page.getByLabel("State", { exact: true }).selectOption({ label: "South Carolina" });
  await tab(page, "Shares"); await expect(page.getByText("in South Carolina Sample Cole no longer counts as Sample Ward's child").first()).toBeVisible();
  await tab(page, "Proof"); const tie = page.locator(".fact.check", { hasText: "Sample Cole was adopted by Sample Dan" }); await expect(tie).toContainText("Get the final adoption order and check its date"); await checkPage(page);
  await page.getByRole("tab", { name: "Family", exact: true }).click(); await page.locator(".tree").getByRole("button", { name: /^Sample Cole/ }).first().click(); await expect(page.locator(".person-panel")).toContainText("takes nothing through Sample Ward"); await checkPage(page);
  await saved(page); await tab(page, "Print");
  expect((await words((await print(page, "Affidavit of heirship, draft")).data)).replace(/\s+/g, " ")).toContain("later adopted by Sample Dan");

  // Ward and Beth on one deed with right of survivorship, divorced before he died.
  await tab(page, "Land and deeds"); await page.getByLabel("Add an owner").selectOption({ label: "Sample Beth" }); await page.getByRole("button", { name: "Add", exact: true }).click();
  await fill(page, "Share of Sample Ward", "1/2"); await page.getByLabel("How they held it").selectOption({ label: "With right of survivorship" });
  await expect(page.getByText("1/2 of the land is not settled")).toBeVisible(); // South Carolina, divorced in 1985: before the rule we read
  await tab(page, "Shares"); await expect(page.getByText("We have only read South Carolina's rule on divorce").first()).toBeVisible(); await checkPage(page);
  await tab(page, "Land and deeds"); await page.getByLabel("State", { exact: true }).selectOption({ label: "Virginia" });
  await expect(page.getByText("is not settled")).toHaveCount(0);
  await tab(page, "Proof"); await expect(page.locator(".fact.check", { hasText: "In Virginia the divorce ends that right" })).toBeVisible(); await checkPage(page);

  await page.getByRole("tab", { name: "Family", exact: true }).click(); await open(page, "Sample Ward"); await add(page, "Add a child", "Sample Ann"); await fill(page, "Died", "3/10/2061");
  await expect(page.getByText("has not come yet").first()).toBeVisible(); await checkPage(page);
  await fill(page, "Died", "3/10/2005"); await tab(page, "Proof"); await expect(page.locator(".fact.check", { hasText: "Sample Ann is entered twice as a child of Sample Ward" })).toBeVisible(); await checkPage(page); await saved(page);
});

test("a will stops a share until a named person decides", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open the sample file" }).first().click();
  await page.waitForURL("**/app");
  await page.getByRole("link", { name: "Tract B, Sample Hollow Farm" }).click();
  await expect(page.getByText("1/3 of the land is not settled")).toBeVisible();
  await open(page, "Bryce Rudd");
  await expect(page.getByText("1/3 stops here.")).toBeVisible();
  await page.getByRole("button", { name: "Record a will or an attorney's answer" }).click();
  await page.getByRole("button", { name: "Use this answer" }).click();
  await expect(page.getByText("Fill in who takes, who decided and why.")).toBeVisible();
  await page.getByLabel("Person 1", { exact: true }).selectOption({ label: "Celia Rudd" });
  await fill(page, "Part for person 1", "all");
  await page.getByLabel("Who decided").fill("L. Sample");
  await page.getByLabel("Why, with the will book").fill("Will Book 000, page 00");
  await checkPage(page);
  await page.getByRole("button", { name: "Use this answer" }).click();
  await expect(page.locator(".tree").getByRole("button", { name: /^Celia Rudd/ })).toContainText("2/3");
  await expect(page.getByText("is not settled")).toHaveCount(0);
  await tab(page, "Print");
  expect(await words((await print(page, "Facts for Virginia's real estate affidavit")).data)).toContain("Clement Rudd");
});

test("invite a colleague, reset a password, export and delete", async ({ page, browser }) => {
  const email = await signUp(page, "Owner", "Corner Home");
  await addFile(page, "Tract 9, Bell Road", "VA", "Ida Bell", "1999");
  const guest = newEmail("guest");
  await page.goto("/app/settings");
  // The zone came from the browser when the workspace was made.
  const zone = page.getByRole("combobox", { name: "Time zone" }); await expect(zone).toHaveValue(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));
  await zone.selectOption("America/Los_Angeles"); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.")).toBeVisible(); await page.reload(); await expect(zone).toHaveValue("America/Los_Angeles");
  await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext(), theirs = await other.newPage();
  await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Corner Home" })).toBeVisible();
  await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest");
  await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click();
  await expect(theirs.getByRole("link", { name: "Tract 9, Bell Road" })).toBeVisible();
  await theirs.goto("/app/settings");
  await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0);
  await expect(theirs.getByText("Pacific. An owner can change it.")).toBeVisible(); await expect(theirs.getByRole("combobox", { name: "Time zone" })).toHaveCount(0);
  await other.close();

  await openMenu(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await page.goto("/forgot");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email)));
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password");
  await expect(page.getByRole("link", { name: "Tract 9, Bell Road" })).toBeVisible();

  await page.goto("/app/history");
  await expect(page.getByText("Owner added Tract 9, Bell Road")).toBeVisible();
  await page.goto("/app/settings");
  const zip = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download everything" }).click();
  expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete workspace" }).click();
  await page.getByRole("button", { name: "Yes, delete workspace" }).click();
  await page.waitForURL("**/welcome");
});

test("the sample needs no account, and every screen of it is accessible", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  await page.getByRole("button", { name: "Open the sample file" }).first().click();
  await page.waitForURL("**/app");
  await expect(page.getByText("These families and land are made up")).toBeVisible();
  await checkPage(page);
  await page.getByRole("link", { name: "Lot 14, Sample Mill Road" }).click();
  await head(page, "Lot 14: 23 heirs");
  await expect(page.getByText("2 things still to prove or check").first()).toBeVisible();
  await open(page, "Marie J. Pell");
  await expect(page.locator(".holds")).toContainText("1/36");
  await checkPage(page);
  for (const t of ["Shares", "Proof", "Land and deeds", "Print", "Ask the family", "Changes"]) { await tab(page, t); await checkPage(page); }
});

test("a file can be worked by keyboard alone", async ({ page }) => {
  await signUp(page, "Keys");
  await addFile(page, "Lot 5", "SC", "Kay Lane", "1995");
  await page.getByRole("tab", { name: "Family", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Shares" })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.locator(".tree").getByRole("button", { name: /^Kay Lane/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 2, name: "Kay Lane" })).toBeFocused();
  await page.getByRole("button", { name: "Add a child" }).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.type("Lee Lane");
  await page.keyboard.press("Enter");
  await head(page, "Lot 5: 1 heir");
  await page.getByRole("button", { name: "Close", exact: true }).first().focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".tree").getByRole("button", { name: /^Kay Lane/ })).toBeFocused();
});

test("the lot on the home page is worked out live", async ({ page }) => {
  await page.goto("/");
  const say = page.locator(".moved output");
  await expect(say).toContainText("Opal Pell holds 1/12");
  await page.getByRole("slider", { name: /Samuel Pell/ }).fill("1995");
  await expect(say).toContainText("Opal Pell 1/8, was 1/12");
  await page.getByRole("slider", { name: /Samuel Pell/ }).press("ArrowRight");
  await expect(page.getByRole("slider", { name: /Samuel Pell/ })).toHaveValue("1996");
  await page.getByRole("button", { name: "Put the dates back" }).click();
  await expect(say).toContainText("Opal Pell holds 1/12");
  await page.getByLabel("I have the paper").first().check();
  await expect(page.getByText("1 does not.")).toBeVisible();
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("an owner removes a wrong scan for good after it was taken off", async ({ page }) => {
  await signUp(page);
  await page.evaluate(async () => {
    const ask = async (path: string, method: string, body: unknown) => { const res = await fetch(path, body instanceof FormData ? { method, body } : { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); if (!res.ok) throw new Error(`${path} ${res.status}`); return res.json(); };
    const form = new FormData(); form.set("file", new File(["%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF"], "wrong-person.pdf", { type: "application/pdf" }));
    const { file: { id: file } } = await ask("/api/files", "POST", form), { title: r } = await ask("/api/titles", "POST", { name: "Lot 9", state: "SC", owner: "Ezra Pell", died: "1961" }), url = `/api/titles/${r.id}`;
    const { title: held } = await ask(url, "PUT", { version: r.version, doc: { ...r.doc, papers: [{ id: "p", name: "Death certificate", facts: ["death:owner"], file }] } });
    await ask(url, "PUT", { version: held.version, doc: { ...held.doc, papers: [] } });
  });
  await page.goto("/app/files"); await checkPage(page);
  await page.getByRole("button", { name: "Remove for good" }).click();
  await expect(page.getByText("Undo won't bring it back.")).toBeVisible(); await checkPage(page);
  await page.getByRole("button", { name: "Yes, remove for good" }).click();
  await expect(page.getByText("No papers yet.")).toBeVisible();
  await page.goto("/app/history"); await expect(page.getByText("removed for good a scan")).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of ["/", "/how-it-works", "/rules", "/rules/south-carolina", "/rules/virginia", "/pricing", "/method", "/help", "/contact", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/rules/georgia", "/no-such-page"]) { await page.goto(path); await checkPage(page); }
  await signUp(page);
  for (const path of ["/app", "/app/new", "/app/files", "/app/history", "/app/settings", "/app/account"]) { await page.goto(path); await checkPage(page); }
});
