/** Reads a family from a GEDCOM file, which every family tree program can save, or from a list typed with indents. */
import type { Doc } from "./doc.ts";

export type Brought = Pick<Doc, "people" | "marriages" | "births"> & { left: string[] };
const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const two = (n: number | string) => String(n).padStart(2, "0");
/** "12 MAR 1974", "March 12, 1974", "3/12/1974", "Mar 1974", "abt 1974" or "1974-03-12". Blank when it is not clear. */
export function toWhen(given: string): string {
  const s = given.trim().toLowerCase().replace(/^(abt|about|est|cal|circa|ca|c)\.?\s+/, "").replace(/,/g, " ").replace(/\s+/g, " ");
  const good = (y: string, m?: number, d?: string) => { if (!m) return y; if (m < 1 || m > 12) return ""; if (!d) return `${y}-${two(m)}`; const last = new Date(Date.UTC(+y, m, 0)).getUTCDate(); return +d >= 1 && +d <= last ? `${y}-${two(m)}-${two(d)}` : ""; };
  const mon = (x: string) => months.indexOf(x.slice(0, 3)) + 1;
  let m: RegExpExecArray | null;
  if ((m = /^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$/.exec(s))) return good(m[1], m[2] ? +m[2] : undefined, m[3]);
  if ((m = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/.exec(s))) return good(m[3], +m[1], m[2]);
  if ((m = /^(\d{1,2}) ([a-z]{3,9})\.? (\d{4})$/.exec(s))) return mon(m[2]) ? good(m[3], mon(m[2]), m[1]) : "";
  if ((m = /^([a-z]{3,9})\.? (\d{1,2}) (\d{4})$/.exec(s))) return mon(m[1]) ? good(m[3], mon(m[1]), m[2]) : "";
  if ((m = /^([a-z]{3,9})\.? (\d{4})$/.exec(s))) return mon(m[1]) ? good(m[2], mon(m[1])) : "";
  return "";
}
const person = (id: string, name: string): Doc["people"][number] => ({ id, name: name.slice(0, 100), sex: "", born: "", life: "unknown", died: "", will: "unknown" });

export function fromGedcom(text: string): Brought {
  const out: Brought = { people: [], marriages: [], births: [], left: [] };
  type Rec = { tag: string; id: string; subs: { path: string; value: string }[] };
  const recs: Rec[] = []; let path: string[] = [];
  for (const line of text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/)) {
    const m = /^\s*(\d+)\s+(?:(@[^@]+@)\s+)?([A-Za-z_0-9]+)(?:\s(.*))?$/.exec(line); if (!m) continue;
    const lv = +m[1], tag = m[3].toUpperCase();
    if (lv === 0) { recs.push({ tag, id: m[2] ?? "", subs: [] }); path = []; continue; }
    path = [...path.slice(0, lv - 1), tag]; recs.at(-1)?.subs.push({ path: path.join("."), value: (m[4] ?? "").trim() });
  }
  const ids = new Map<string, string>(), get = (r: Rec, p: string) => r.subs.find((s) => s.path === p)?.value ?? "";
  const date = (r: Rec, p: string, who: string) => { const v = get(r, p), w = v && toWhen(v); if (v && !w) out.left.push(`${who}: the date "${v}"`); return w; };
  recs.filter((r) => r.tag === "INDI").forEach((r, i) => {
    const id = `g${i + 1}`; ids.set(r.id, id);
    const p = person(id, get(r, "NAME").replace(/\//g, " ").replace(/\s+/g, " ").trim() || `Unnamed person ${i + 1}`), sex = get(r, "SEX").toLowerCase();
    p.sex = sex === "f" || sex === "m" ? sex : ""; p.born = date(r, "BIRT.DATE", p.name); p.died = date(r, "DEAT.DATE", p.name);
    if (r.subs.some((s) => s.path === "DEAT" || s.path === "BURI")) p.life = "dead";
    out.people.push(p);
  });
  recs.filter((r) => r.tag === "FAM").forEach((r, i) => {
    const h = ids.get(get(r, "HUSB")), w = ids.get(get(r, "WIFE")), both = h && w, married = r.subs.some((s) => s.path === "MARR" || s.path === "DIV");
    if (both && married) { const div = r.subs.some((s) => s.path === "DIV"), who = `${out.people.find((p) => p.id === h)!.name}'s marriage`; out.marriages.push({ id: `gm${i + 1}`, a: h, b: w, from: date(r, "MARR.DATE", who), end: div ? "divorce" : "none", to: div ? date(r, "DIV.DATE", who) : "" }); }
    if (both && !married) out.left.push(`Whether ${out.people.find((p) => p.id === h)!.name} and ${out.people.find((p) => p.id === w)!.name} were married`);
    r.subs.filter((s) => s.path === "CHIL").forEach((c, k) => { const child = ids.get(c.value); if (child) for (const [q, x] of [[h, "h"], [w, "w"]] as const) if (q) out.births.push({ id: `gb${i + 1}-${k + 1}${x}`, child, parent: q, how: "married", paternity: "unknown" }); });
  });
  return out;
}

/**
 * One person on each line, children set further in than their parent:
 *   Ezra Pell, born 1898, died 3/12/1961, married Lettie Pell
 *     Samuel Pell, born 1922, died 1983
 */
export function fromList(text: string): Brought {
  const out: Brought = { people: [], marriages: [], births: [], left: [] }, up: { depth: number; id: string; mate: string | null }[] = [];
  let n = 0;
  for (const raw of text.split(/\r\n|\r|\n/)) {
    if (!raw.trim()) continue;
    const line = raw.replace(/\t/g, "    "), depth = line.length - line.trimStart().length, parts = line.trim().replace(/^[-*•]\s*/, "").replace(/\b([A-Za-z]{3,9}\.? \d{1,2}), (\d{4})/g, "$1 $2").split(/\s*[,;]\s*/);
    const p = person(`l${++n}`, parts[0]); let mate: string | null = null;
    if (!p.name) { out.left.push(raw.trim()); continue; }
    out.people.push(p);
    for (const x of parts.slice(1)) {
      let m: RegExpExecArray | null;
      if ((m = /^(?:born|b\.?)\s+(.+)$/i.exec(x)) && toWhen(m[1])) p.born = toWhen(m[1]);
      else if ((m = /^(?:died|d\.?)\s*(.*)$/i.exec(x)) && (!m[1] || toWhen(m[1]))) { p.life = "dead"; p.died = toWhen(m[1]); }
      else if (/^(living|alive)$/i.test(x)) p.life = "living";
      else if (/^(dead|deceased)$/i.test(x)) p.life = "dead";
      else if (/^no will$/i.test(x)) p.will = "none";
      else if (/^(son|man|male)$/i.test(x)) p.sex = "m";
      else if (/^(daughter|woman|female)$/i.test(x)) p.sex = "f";
      else if ((m = /^(?:married|m\.?|wife|husband|spouse)\s+(.+?)(?:\s+(?:in\s+)?(\d{4}))?$/i.exec(x))) { const q = person(`l${++n}`, m[1]); if (/^wife/i.test(x)) { q.sex = "f"; p.sex ||= "m"; } if (/^husband/i.test(x)) { q.sex = "m"; p.sex ||= "f"; } out.people.push(q); mate = q.id; out.marriages.push({ id: `lm${n}`, a: p.id, b: q.id, from: m[2] ?? "", end: "none", to: "" }); }
      else if (x) out.left.push(`${p.name}: "${x}"`);
    }
    while (up.length && up.at(-1)!.depth >= depth) up.pop();
    const over = up.at(-1);
    if (over) for (const q of [over.id, over.mate]) if (q) out.births.push({ id: `lb${p.id}-${q}`, child: p.id, parent: q, how: "married", paternity: "unknown" });
    up.push({ depth, id: p.id, mate });
  }
  return out;
}
/** Chooses the reader by looking at the first line. */
export const bring = (text: string) => (/^\s*\uFEFF?\s*0\s+HEAD/i.test(text) ? fromGedcom(text) : fromList(text));
/** Adds what was read to a file. `at` joins the first person read to someone already there. */
export function join(d: Doc, b: Brought, prefix: string, at?: { person: string; same: string }): Doc {
  const id = (x: string) => (at && x === at.same ? at.person : `${prefix}-${x}`);
  const had = new Set(d.births.map((x) => `${x.child}<${x.parent}`));
  return {
    ...d,
    people: [...d.people, ...b.people.filter((p) => p.id !== at?.same).map((p) => ({ ...p, id: id(p.id) }))],
    marriages: [...d.marriages, ...b.marriages.map((m) => ({ ...m, id: `${prefix}-${m.id}`, a: id(m.a), b: id(m.b) }))],
    births: [...d.births, ...b.births.map((x) => ({ ...x, id: `${prefix}-${x.id}`, child: id(x.child), parent: id(x.parent) })).filter((x) => !had.has(`${x.child}<${x.parent}`))],
  };
}
