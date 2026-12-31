/** Builds a family in a few words, for the court cases and the tests. */
import type { Birth, File, Marriage, Person, State } from "../engine/index.ts";

export class Family {
  file: File;
  constructor(state: State, owner = "owner") { this.file = { state, owners: [{ person: owner, share: "1" }], held: "common", people: [], marriages: [], births: [], rulings: [], deeds: [] }; }
  p(id: string, died = "", more: Partial<Person> = {}) { this.file.people.push({ id, name: id, sex: "", born: "", life: died ? "dead" : "living", died, will: "none", ...more }); return this; }
  wed(a: string, b: string, more: Partial<Marriage> = {}) { this.file.marriages.push({ id: `${a}+${b}`, a, b, from: "", end: "none", to: "", ...more }); return this; }
  /** Children of one or two parents. Makes a living person for a name not seen yet. */
  kids(parents: string[], children: string[], more: Partial<Birth> = {}) {
    for (const c of children) { if (!this.file.people.some((x) => x.id === c)) this.p(c); for (const q of parents) this.file.births.push({ id: `${c}<${q}`, child: c, parent: q, how: "married", paternity: "unknown", ...more }); }
    return this;
  }
}
