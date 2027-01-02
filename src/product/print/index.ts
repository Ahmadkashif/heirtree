/** The finished papers. Each one says it is a draft for an attorney. */
export { type Print, printNames, prints } from "./names.ts";
import { dayOrder, exact, long, on, percent, show, since as later, sources, versions } from "../../engine/index.ts";
import { type Answer, answer, headline, isNote, since, stale, todo, trail } from "../answer.ts";
import { type Doc, nameOf } from "../doc.ts";
import { flat, tree } from "../tree.ts";
import { count, list, say, short, stateNames } from "../words.ts";
import { type Print, printNames } from "./names.ts";
import { ink, line, Paper, red, soft } from "./paper.ts";

const DRAFT = "Draft for attorney review. Not legal advice.";
const where = (d: Doc) => [d.county, say(stateNames, d.state)].filter(Boolean).join(", ");

export async function print(what: Print, d: Doc, today: string, office: string): Promise<{ data: Uint8Array | string; name: string; type: string }> {
  const a = answer(d, today), base = `${short(d).replace(/[^\w ]+/g, "").trim() || "file"}`;
  if (what === "sheet") return { data: csv(d, a), name: `${base} shares.csv`, type: "text/csv; charset=utf-8" };
  const p = await Paper.start(`${short(d)}. ${DRAFT} Made ${long(today)}.`, { wide: what === "tree", title: `${printNames[what][0]}, ${d.name}` });
  ({ affidavit, shares, missing, tree: chart, facts })[what](p, d, a, office);
  return { data: await p.pdf.save(), name: `${base} ${{ affidavit: "affidavit draft", shares: "shares", missing: "missing proofs", tree: "family tree", facts: "Virginia facts" }[what]}.pdf`, type: "application/pdf" };
}
/** A cell that starts like a formula would run in a spreadsheet, so it gets a quote mark in front. */
const cell = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
function csv(d: Doc, a: Answer) {
  const rows = [["Name", "Share", "Percent", "How it came"], ...a.s.owners.map((o) => [nameOf(d, o.person), show(o.share).replace(/^all$/, "1/1"), percent(o.share), trail(d, a.s, o.person).map((t) => t.text).join("; ")]), ...a.s.open.map((o) => [`Not settled: ${nameOf(d, o.person)}`, show(o.share).replace(/^all$/, "1/1"), percent(o.share), o.need]), ...unchecked(a).map((t) => ["To check", "", "", t])];
  return `\uFEFF${rows.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
}
const unsettled = (p: Paper, d: Doc, a: Answer) => {
  if (a.s.trouble.length) for (const t of a.s.trouble) p.write(t, { bold: true, color: red });
  if (!a.s.open.length) return;
  p.head("Shares not settled yet");
  for (const o of a.s.open) p.write(`${show(o.share)} stops at ${nameOf(d, o.person)}. ${o.why} ${o.need}`);
};
/** Points that could change a share or a person, and that nobody has checked yet. Every paper with shares says so. */
const open = /^note:(adopted|claim|severed|joint|odd|twice):/;
const unchecked = (a: Answer) => a.missing.filter((g) => dayOrder.test(g.key) || open.test(g.key)).map((g) => `To check: ${g.title} ${todo(g)}`);
const order = (p: Paper, a: Answer) => { for (const t of unchecked(a)) p.write(t, { color: red }); };
const life = (d: Doc, a: Answer) => a.s.life.map((l) => `${nameOf(d, l.holder)} may use ${show(l.share)} of the land for life. It came with ${nameOf(d, l.from)}'s death and lies over the shares of ${list(l.over.map((x) => nameOf(d, x)))}.`);

function land(p: Paper, d: Doc) {
  p.row("Land", d.name); p.row("County and state", d.county ? where(d) : ""); p.row("Parcel number", d.parcel); if (d.ref) p.row("File", d.ref); p.row("Legal description", d.legal);
}
/** The people whose deaths moved the land, in order. */
const passed = (a: Answer) => a.s.steps.filter((s) => s.kind !== "deed");

function affidavit(p: Paper, d: Doc, a: Answer) {
  const x = d.affiant;
  p.title("Affidavit of heirship", "Draft for attorney review. An attorney must check it before anyone signs.");
  land(p, d);
  p.head("The person swearing");
  p.row("Name", x.name); p.row("Address", x.place); p.row("Knew the family for", x.years && `${x.years.replace(/ years?$/i, "")} years`); p.row("How they knew the family", x.how);
  p.write("I am over 18. I know the facts below myself, or from the family's records, and I believe they are true.", { gap: 4 });
  p.head("The land");
  p.write(`The last deed names ${list(d.owners.map((o) => `${nameOf(d, o.person)}${d.owners.length > 1 ? ` (${o.share})` : ""}`)) || "nobody yet"} as owner${d.owners.length > 1 ? "s" : ""}${d.owners.length > 1 && d.held === "survivorship" ? ", with right of survivorship" : ""}.`);
  for (const s of passed(a)) family(p, d, a, s.person, s.date);
  for (const s of a.s.steps.filter((q) => q.kind === "deed")) p.write(`On ${long(s.date)}, ${nameOf(d, s.person)} deeded ${show(s.held)} of the land to ${nameOf(d, s.takers[0].person)}.`);
  p.head("Who holds the land now");
  p.write("As I understand the family, and by the law in force on the day each person died, these people hold the land:");
  p.table(["Name", "Share"], [330], a.s.owners.map((o) => [nameOf(d, o.person), show(o.share)]));
  order(p, a);
  for (const l of life(d, a)) p.write(l);
  unsettled(p, d, a);
  p.head("Signatures");
  p.write("I know that saying something false under oath is a crime.");
  p.sign(x.name ? `${x.name}, signing` : "Signature of the person swearing"); p.sign("First witness"); p.sign("Second witness");
  p.need(120); p.y -= 6;
  p.write(`${say(stateNames, d.state)}, County or City of ______________________________`); p.write("Sworn to and signed before me on ______________________________, 20____"); p.sign("Notary public"); p.write("My commission ends: ______________________________");
}
function family(p: Paper, d: Doc, a: Answer, id: string, died: string) {
  const who = d.people.find((x) => x.id === id)!, gap = new Map(a.gaps.map((g) => [g.fact, g.state])), flag = (f: string) => (gap.get(f) === "missing" ? " [no paper yet]" : gap.get(f) === "check" ? " [paper to be checked again]" : "");
  p.head(who.name);
  p.row("Died", `${long(died)}${flag(`death:${id}`)}`);
  p.row("Will", who.will === "will" ? "Left a will" : who.will === "none" ? `None known to me${flag(`will:${id}`)}` : "");
  const wed = d.marriages.filter((m) => m.a === id || m.b === id).map((m) => { const o = d.people.find((q) => q.id === (m.a === id ? m.b : m.a))!; return `${o.name}${m.from ? `, married ${on(m.from)}` : ""}${m.end === "divorce" ? `, divorced${m.to ? ` ${on(m.to)}` : ""}` : m.end === "annulled" ? ", annulled" : ""}${o.life === "dead" ? `, died${o.died ? ` ${on(o.died)}` : ""}` : ""}${flag(`marriage:${m.id}`)}`; });
  p.row("Husbands and wives", wed.join("\n") || "None known to me");
  const by = (child: string, not: string) => d.births.filter((x) => x.child === child && x.how === "adopted" && x.parent !== not).map((x) => nameOf(d, x.parent));
  const kids = d.births.filter((b, i, all) => b.parent === id && all.findIndex((y) => y.child === b.child && y.parent === id) === i).map((b) => { const c = d.people.find((q) => q.id === b.child)!; return `${c.name}${c.born ? `, born ${long(c.born)}` : ""}${c.life === "dead" ? `, died${c.died ? ` ${on(c.died)}` : ""}` : ""}${b.how === "adopted" ? ", adopted" : b.how === "unmarried" ? ", parents not married" : ""}${b.how !== "adopted" && by(b.child, id).length ? `, later adopted by ${list(by(b.child, id))}` : ""}${flag(`birth:${b.id}`)}`; });
  p.row("Children", kids.join("\n") || "None known to me");
}

function shares(p: Paper, d: Doc, a: Answer, office: string) {
  p.title(`${headline(d, a)}`, `${where(d)}. Prepared by ${office}. ${DRAFT}`);
  land(p, d);
  p.head("Who holds the land now");
  p.table(["Name", "Share", "Percent", "How it came"], [140, 62, 58], a.s.owners.map((o) => [nameOf(d, o.person), show(o.share), percent(o.share), trail(d, a.s, o.person).map((t) => t.text).join("\n") || "Named on the last deed"]));
  p.write(`These shares add up to ${show(a.held)}${a.s.open.length ? `, with ${show(a.open)} not settled` : ""}.`);
  order(p, a);
  if (a.s.life.length) { p.head("Use for life"); for (const l of life(d, a)) p.write(l); }
  unsettled(p, d, a);
  p.head("Step by step");
  for (const s of a.s.steps) { p.need(50); p.write(`${long(s.date)}: ${nameOf(d, s.person)}, ${show(s.held)}`, { bold: true, gap: 0 }); p.write(s.words.join(" "), { gap: 0 }); if (s.takers.length) p.write(s.takers.map((t) => `${nameOf(d, t.person)} ${show(t.share)}`).join(", "), { color: soft }); else p.y -= 5; }
  const used = versions.filter((v) => a.s.steps.some((s) => s.rule === v.id));
  if (used.length) {
    p.head("The law used");
    p.write("We read these on December 30 and 31, 2026.");
    for (const v of used) p.write(`${v.name}, deaths from ${long(v.from)}${v.to ? ` to ${long(v.to)}` : " on"}. ${v.cites.map((c) => sources[c].name).join("; ")}.`, { size: 9.5 });
  }
  const extra = later.filter((c) => a.s.steps.some((s) => s.cites.includes(c)));
  if (extra.length) p.write(`For this family also, read on January 2, 2027: ${extra.map((c) => sources[c].name).join("; ")}.`, { size: 9.5 });
  const took = Object.entries(d.accepted);
  if (d.rulings.length || took.length) { p.head("Decided by a person"); for (const r of d.rulings) p.write(`${nameOf(d, r.death)}'s share: ${r.by}. ${r.reason}`); for (const [f, x] of took) p.write(`${decided(a, f)}ccepted without a paper by ${x.by}${x.on && ` on ${long(x.on)}`}. ${x.reason}`); }
}

/** What a mark was for, and whether it still counts. */
function decided(a: Answer, key: string) {
  const g = a.gaps.find((x) => (x.before && "key" in x.before ? x.before.key : x.key) === key); if (!g) return "A point no longer needed: a";
  if (g.state === "backed") return `${g.title}, now backed by a paper. Before that a`;
  return g.state === "accepted" ? `${g.title}: a` : `${g.title}${g.title.endsWith(".") ? "" : "."} To be checked again. Before the file changed: a`;
}
function missing(p: Paper, d: Doc, a: Answer) {
  p.title("What is still missing", `${d.name}, ${where(d)}. ${DRAFT}`);
  const need = a.missing.filter((g) => g.state === "missing"), look = a.missing.filter((g) => g.state === "check"), done = a.gaps.filter((g) => g.state === "accepted"), have = a.gaps.filter((g) => g.state === "backed"), again = look.filter(stale);
  p.write(need.length ? `${count(need.length, "fact")} ${need.length === 1 ? "has" : "have"} no paper behind ${need.length === 1 ? "it" : "them"}. The share is how much of the land hangs on it.` : again.length ? "No paper is missing." : "Every fact has a paper behind it or was accepted by a named person.");
  if (again.length) p.write(`${count(again.length, "fact")} changed after a paper was linked to ${again.length === 1 ? "it" : "them"}. Check that the paper shows what is entered now.`);
  if (need.length) { p.head("Papers to get"); for (const g of need) p.tick(`${g.title}. ${share(g.share)}`, todo(g)); }
  if (look.length) { p.head("Points to check"); for (const g of look) p.tick(stale(g) ? `${g.title}. ${share(g.share)}` : g.title, todo(g)); }
  if (a.s.open.length) unsettled(p, d, a);
  if (done.length) { p.head("Accepted without a paper"); for (const g of done) { const x = d.accepted[g.key]; p.write(`${g.title}. ${x?.by}: ${x?.reason}`); } }
  if (have.length) { p.head("Papers we have"); p.table(["Fact", "Paper"], [250], have.map((g) => [g.title, d.papers.filter((x) => g.fact && x.facts.includes(g.fact) && x.seen[g.fact] === g.seen).map((x) => `${x.name}${x.where ? `, ${x.where}` : ""}`).join("\n")])); }
}
const share = (f: { n: bigint; d: bigint }) => (f.n > 0n ? `${show(f) === "all" ? "The whole" : show(f)} of the land.` : "");

function chart(p: Paper, d: Doc, a: Answer) {
  p.title(headline(d, a), `${where(d)}. ${DRAFT}`);
  order(p, a);
  const now = new Map(a.s.owners.map((o) => [o.person, o.share])), stop = new Set(a.s.open.map((o) => o.person)), rows = flat(tree(d)), lack = new Map(a.missing.map((g) => [g.fact, g.state])), links = (node: (typeof rows)[number]["node"]) => [`death:${node.person.id}`, ...(node.link ? [`${node.as === "spouse" ? "marriage" : "birth"}:${node.link}`] : [])].map((f) => lack.get(f));
  rows.forEach(({ node, depth }) => {
    const h = 16, n = node.person, x = 54 + Math.min(depth, 12) * 26, f = now.get(n.id); p.need(h + 4);
    const y = p.y - 11;
    if (depth) { p.page.drawLine({ start: { x: x - 14, y: y + 14 }, end: { x: x - 14, y: y + 3.5 }, thickness: 0.8, color: line }); p.page.drawLine({ start: { x: x - 14, y: y + 3.5 }, end: { x: x - 4, y: y + 3.5 }, thickness: 0.8, color: line }); }
    const years = n.life === "dead" ? `${n.born.slice(0, 4) || "?"} to ${n.died.slice(0, 4) || "?"}` : n.born ? `born ${n.born.slice(0, 4)}` : "";
    const text = p.wrap(`${node.as === "spouse" ? "with " : ""}${n.name}${years ? `, ${years}` : ""}${links(node).includes("missing") ? "  [proof missing]" : links(node).includes("check") ? "  [proof to check again]" : ""}`, f ? p.bold : p.text, 10, p.W - 54 - 110 - x)[0];
    p.page.drawText(text, { x, y, size: 10, font: f ? p.bold : p.text, color: n.life === "dead" ? soft : ink });
    const s = f ? show(f) : stop.has(n.id) ? "not settled" : ""; if (s) p.page.drawText(s, { x: p.W - 54 - p.bold.widthOfTextAtSize(s, 10), y, size: 10, font: p.bold, color: f ? ink : red });
    p.y -= h; p.page.drawLine({ start: { x: 54, y: p.y + 1 }, end: { x: p.W - 54, y: p.y + 1 }, thickness: 0.3, color: line });
  });
}

function facts(p: Paper, d: Doc, a: Answer) {
  p.title("Facts for Virginia's real estate affidavit", "Va. Code 64.2-510. One for each person who died owning land in Virginia without a will. Draft for attorney review.");
  if (d.state !== "VA") { p.write("This paper is for land in Virginia only."); return; }
  p.write("The law asks for the land, a statement that the person died without a will, and the names and last known addresses of the heirs. We never store the addresses of living heirs, so those lines are left for you.");
  order(p, a);
  for (const s of passed(a).filter((x) => x.rule)) {
    p.head(`${nameOf(d, s.person)}, died ${long(s.date)}`);
    if (!exact(s.date)) p.write("The full date of death is still needed.", { color: red });
    p.row("Land", [d.name, d.parcel && `Parcel ${d.parcel}`, d.legal].filter(Boolean).join("\n")); p.row("Share held at death", show(s.held)); p.row("Will", d.people.find((x) => x.id === s.person)!.will === "none" ? "Died without a will" : "");
    for (const t of s.takers) { p.row("Heir", `${nameOf(d, t.person)}, ${show(t.share)} of the land`); p.row("Last known address", ""); }
  }
  if (!passed(a).some((x) => x.rule)) p.write("No death in this file has been worked out under Virginia's rules yet.");
}
