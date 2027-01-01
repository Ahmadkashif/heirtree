import type { When } from "./dates.ts";
import type { Frac } from "./fraction.ts";

export type Id = string;
export type State = "SC" | "VA";
export type Person = {
  id: Id; name: string; sex: "f" | "m" | ""; born: When | "";
  /** "unknown": nobody has said whether this person is alive. */
  life: "living" | "dead" | "unknown"; died: When | "";
  /** Whether this person left a will that covers the land. */
  will: "none" | "will" | "unknown";
};
export type Marriage = { id: Id; a: Id; b: Id; from: When | ""; end: "none" | "divorce" | "annulled"; to: When | "" };
export type Birth = {
  id: Id; child: Id; parent: Id;
  /** "married": the parents were married, before or after the birth. */
  how: "married" | "unmarried" | "adopted";
  /** For a father who was not married to the mother: is it proved in the way the law asks? */
  paternity: "proved" | "unknown" | "no";
};
export type Owner = { person: Id; share: string };
/** An attorney's own answer for one death, used in place of the state's rule. */
export type Ruling = { id: Id; death: Id; shares: { person: Id; share: string }[]; reason: string; by: string };
export type Deed = { id: Id; date: When; from: Id; to: Id; part: string; note: string };
export type File = {
  state: State;
  owners: Owner[];
  /** How two or more record owners held the land. */
  held: "common" | "survivorship";
  people: Person[]; marriages: Marriage[]; births: Birth[]; rulings: Ruling[]; deeds: Deed[];
};
/** "death:ID", "will:ID", "family:ID", "marriage:ID", "birth:ID" or "deed:ID". Each is one thing the answer rests on. */
export type Fact = string;

/** `path`: the facts that lead from the person who died to this one. */
export type Taker = { person: Id; share: Frac; as: string; path: Fact[] };
export type LifeEstate = { holder: Id; from: Id; share: Frac; over: Id[] };
export type Step = {
  kind: "death" | "deed" | "survivor";
  person: Id; date: When; day: number;
  /** What passed, as a part of the whole. */
  held: Frac;
  takers: Taker[];
  life: LifeEstate | null;
  rule: string | null;
  words: string[];
  cites: string[];
  ruling?: Ruling;
};
export type Open = { person: Id; share: Frac; why: string; need: string };
/** `other`: the second person, when the point is about two people, such as a widow and the husband who died. `seen`: the facts the point rests on. */
export type Note = { kind: string; about: Id; other?: Id; text: string; get: string; seen: string };
export type Settled = {
  owners: { person: Id; share: Frac }[];
  /** Shares that stopped at a death the rules can't finish. */
  open: Open[];
  life: LifeEstate[];
  steps: Step[];
  used: Fact[];
  notes: Note[];
  trouble: string[];
};
