/** Says in words what changed between two versions of a file. */
import { long } from "../engine/index.ts";
import { type Doc, nameOf } from "./doc.ts";
import { ends, helds, hows, lives, paternities, say, sexes, stateNames, wills } from "./words.ts";

const when = (w: string) => (w ? long(w) : "blank"), text = (s: string) => (s ? `"${s.length > 60 ? `${s.slice(0, 60)}...` : s}"` : "blank");
export function describe(a: Doc, b: Doc): string[] {
  const out: string[] = [], was = (id: string) => nameOf(b.people.some((p) => p.id === id) ? b : a, id);
  const set = (what: string, x: string, y: string) => { if (x !== y) out.push(`${what} changed from ${x} to ${y}`); };
  /** Compares two lists by id. */
  const each = <T extends { id: string }>(x: T[], y: T[], label: (t: T) => string, more?: (p: T, q: T) => void) => {
    const old = new Map(x.map((t) => [t.id, t])), now = new Set(y.map((t) => t.id));
    for (const t of y) { const o = old.get(t.id); if (!o) out.push(`Added ${label(t)}`); else if (more && JSON.stringify(o) !== JSON.stringify(t)) more(o, t); }
    for (const t of x) if (!now.has(t.id)) out.push(`Removed ${label(t)}`);
  };
  for (const [k, l] of [["name", "Name of the land"], ["county", "County"], ["parcel", "Parcel number"], ["legal", "Legal description"], ["ref", "File number"], ["notes", "Notes"]] as const) set(l, text(a[k]), text(b[k]));
  set("State", say(stateNames, a.state), say(stateNames, b.state));
  if (JSON.stringify(a.owners) !== JSON.stringify(b.owners)) out.push(`Record owners are now ${b.owners.map((o) => `${was(o.person)} (${o.share})`).join(", ") || "blank"}`);
  set("How they held it", say(helds, a.held), say(helds, b.held));
  each(a.people, b.people, (p) => p.name, (o, p) => {
    set("Name", o.name, p.name); set(`${p.name}, sex,`, say(sexes, o.sex), say(sexes, p.sex)); set(`${p.name}, born,`, when(o.born), when(p.born)); set(p.name, say(lives, o.life), say(lives, p.life)); set(`${p.name}, date of death,`, when(o.died), when(p.died)); set(`${p.name}, will,`, say(wills, o.will), say(wills, p.will));
  });
  each(a.marriages, b.marriages, (m) => `the marriage of ${was(m.a)} and ${was(m.b)}`, (o, m) => { const n = `${was(m.a)} and ${was(m.b)}`; set(`${n}, married,`, when(o.from), when(m.from)); set(n, say(ends, o.end), say(ends, m.end)); set(`${n}, date it ended,`, when(o.to), when(m.to)); });
  each(a.births, b.births, (x) => `${was(x.child)} as ${was(x.parent)}'s child`, (o, x) => { const n = `${was(x.child)} as ${was(x.parent)}'s child`; set(n, say(hows, o.how), say(hows, x.how)); set(`${n}, father,`, say(paternities, o.paternity), say(paternities, x.paternity)); });
  each(a.deeds, b.deeds, (x) => `a deed from ${was(x.from)} to ${was(x.to)}`, (_, x) => out.push(`Changed the deed from ${was(x.from)} to ${was(x.to)}`));
  each(a.rulings, b.rulings, (r) => `${r.by}'s decision on ${was(r.death)}'s share`, (_, r) => out.push(`Changed the decision on ${was(r.death)}'s share`));
  each(a.papers, b.papers, (p) => `the paper "${p.name}"`, (o, p) => { if (o.name !== p.name) set("Paper", text(o.name), text(p.name)); if (o.where !== p.where) set(`"${p.name}", where to find it,`, text(o.where), text(p.where)); if (o.file !== p.file) out.push(`${p.file ? "Attached a scan to" : "Took the scan off"} "${p.name}"`); if (o.facts.join() !== p.facts.join()) out.push(`"${p.name}" now backs ${p.facts.length} fact${p.facts.length === 1 ? "" : "s"}`);
    const again = p.facts.filter((f) => o.facts.includes(f) && o.seen[f] !== p.seen[f]).length; if (again) out.push(`Confirmed that "${p.name}" shows ${again} fact${again === 1 ? "" : "s"} as entered now`); });
  for (const [f, x] of Object.entries(b.accepted)) if (JSON.stringify(a.accepted[f]) !== JSON.stringify(x)) out.push(`${x.by} accepted something without a paper: ${x.reason}`);
  // A new mark takes the place of the one that no longer counted.
  if (Object.keys(b.accepted).every((f) => a.accepted[f])) for (const f of Object.keys(a.accepted)) if (!b.accepted[f]) out.push("Took back something accepted without a paper");
  if (JSON.stringify(a.affiant) !== JSON.stringify(b.affiant)) out.push(`The person swearing is now ${b.affiant.name || "blank"}`);
  return out;
}
