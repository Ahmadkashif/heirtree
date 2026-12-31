/** What the website shows, worked out by the engine from the sample file when the page is built up. Nothing here is typed in by hand. */
import { branches } from "@/client/title/tints";
import { long, show } from "@/engine";
import { answer } from "@/product/answer";
import { lot14 } from "@/product/seed";
import { totalsOf } from "./score";

export const sample = lot14(), told = answer(sample), order = [...branches(sample)], totals = totalsOf();
export const lite = { state: sample.state, owners: sample.owners, held: sample.held, people: sample.people, marriages: sample.marriages, births: sample.births, rulings: sample.rulings, deeds: sample.deeds };
export const links = told.missing.map((g) => ({ key: g.key, title: g.title, get: g.get, share: show(g.share), paper: g.fact?.startsWith("death") ? "Death certificate" : "Marriage certificate" }));
/** Marie's 1/36, one death at a time: how her father Samuel came by his share, and what he left her. */
const name = (id: string) => sample.people.find((p) => p.id === id)!.name;
export const down = told.s.steps.flatMap((s) => { const to = s.takers.find((t) => t.person === "marie") ?? s.takers.find((t) => t.person === "samuel"); return to ? [{ who: name(s.person), date: long(s.date), held: show(s.held), to: name(to.person), got: show(to.share), law: s.words[0].split(",")[0], words: s.words.slice(1).join(" ") }] : []; });
export const marie = show(told.s.owners.find((o) => o.person === "marie")!.share);
