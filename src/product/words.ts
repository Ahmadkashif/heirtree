/** The words for each choice, the same on the screen, in the history and on paper. */
import type { Doc } from "./doc.ts";
export const lives = [["living", "Living"], ["dead", "Has died"], ["unknown", "Not known"]] as const;
export const wills = [["none", "No will found"], ["will", "Left a will"], ["unknown", "Not checked yet"]] as const;
export const sexes = [["", "Not given"], ["f", "Woman"], ["m", "Man"]] as const;
export const ends = [["none", "Never ended in court"], ["divorce", "Divorced"], ["annulled", "Annulled"]] as const;
export const hows = [["married", "Parents were married"], ["unmarried", "Parents never married"], ["adopted", "Adopted"]] as const;
export const paternities = [["unknown", "Not proved yet"], ["proved", "Proved"], ["no", "Shown not to be the father"]] as const;
export const helds = [["common", "Each owns a share that passes to heirs"], ["survivorship", "With right of survivorship"]] as const;
export const stateNames = [["SC", "South Carolina"], ["VA", "Virginia"]] as const;
export const say = <T extends string>(list: readonly (readonly [T, string])[], v: T) => list.find(([k]) => k === v)?.[1] ?? v;
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** The short name before the first comma, such as "Lot 14". */
export const short = (d: Pick<Doc, "name">) => d.name.split(",")[0];
export const list = (l: string[]) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l.at(-1)}`);
