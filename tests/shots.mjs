// Takes the website's pictures of the product from the sample workspace, with the server running: node tests/shots.mjs [folder]
// It also saves affidavit.pdf there. Its first page is the picture on the home page: pdftoppm -r 108 -f 1 -l 1 -png -singlefile affidavit.pdf affidavit
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { setTimeout as wait } from "node:timers/promises";
const base = process.env.APP_URL ?? "http://127.0.0.1:5207", out = process.argv[2] ?? "public/shots";
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined }), c = await b.newContext({ viewport: { width: 1280, height: 860 } }), p = await c.newPage();
const hide = () => p.addStyleTag({ content: "nextjs-portal{display:none!important}" });
await p.goto(base); await p.getByRole("button", { name: "Open the sample file" }).first().click(); await p.waitForURL("**/app");
await p.getByRole("link", { name: "Lot 14, Sample Mill Road" }).click(); await p.getByRole("tab", { name: "Family", exact: true }).waitFor(); await hide();
const shot = async (name) => { await wait(400); await p.screenshot({ path: `${out}/${name}.png` }); };
const tab = (name) => p.getByRole("tab", { name }).click();
await shot("tree");
await p.locator(".tree").getByRole("button", { name: /^Marie J/ }).click(); await wait(300); await p.evaluate(() => scrollTo(0, 270)); await shot("person"); await p.evaluate(() => scrollTo(0, 0));
await tab("Shares"); await shot("shares"); await tab("Proof"); await shot("proof"); await tab("Land and deeds"); await shot("land"); await tab("Print"); await shot("print");
await tab("Ask the family"); await p.getByRole("button", { name: "Make a link" }).click();
const pdf = p.waitForEvent("download"); await tab("Print"); await p.getByRole("button", { name: "Download Affidavit" }).click(); await (await pdf).saveAs(`${out}/affidavit.pdf`); await tab("Ask the family");
const url = await p.locator("[data-part=share] code").innerText(); await p.goto(url); await hide(); await shot("family");
// The picture people see when they share a link to the site.
await p.setViewportSize({ width: 1200, height: 630 }); await p.goto(base); await hide(); await wait(400); await p.screenshot({ path: `${out}/share.png` });
await b.close();
