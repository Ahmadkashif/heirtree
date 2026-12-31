import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RuleTry } from "@/client/site/rule-try";
import { long, sources, states, versions } from "@/engine";
import { Site } from "@/site/frame";
const pages = { "south-carolina": { s: "SC", more: ["Before May 22, 1984, a widow could ask for dower instead of her share. Heirtree adds that to your list of points to check.", "A child whose father never married the mother inherits from him only if he was proved to be the father, and only for deaths after April 26, 1977.", "South Carolina has no law that makes an heirship affidavit binding. Title companies accept them case by case, and some will want a probate court order."], not: ["Deaths before May 14, 1945", "Land that passes to stepchildren, or to the state", "Claims by creditors, and elective shares"] },
  virginia: { s: "VA", more: ["For deaths up to June 30, 1977, a husband or wife often had only the use of a third for life. Heirtree keeps that apart from ownership and ends it when they die.", "A half brother or half sister takes half as much as a whole one.", "Virginia Code 64.2-509 and 64.2-510 set out a list of heirs and a real estate affidavit. Heirtree prints the facts they ask for."], not: ["Deaths before March 29, 1923", "The old rule on land a minor inherited from a parent, unless you give the attorney's answer", "Claims by creditors, and elective shares"] } } as const;
type Slug = keyof typeof pages;
const find = async (p: Promise<{ state: string }>) => { const { state } = await p; if (!Object.hasOwn(pages, state)) notFound(); return pages[state as Slug]; };
export async function generateMetadata({ params }: PageProps<"/rules/[state]">): Promise<Metadata> { const { s } = await find(params); return { title: `Heirs without a will in ${states[s].name}`, description: `Who inherits land in ${states[s].name} when there is no will, for any date of death since ${long(states[s].first)}.` }; }
export default async function Page({ params }: PageProps<"/rules/[state]">) {
  const { s, more, not } = await find(params), all = versions.filter((v) => v.state === s).reverse();
  return <Site here="/rules"><div className="wrap page"><h1>Who inherits land in {states[s].name} without a will</h1><p className="lead">Pick a year and a family. The answer comes from the same engine that works out your files.</p><RuleTry state={s} />
    <div className="band rule-text"><section aria-labelledby="v"><h2 id="v">Each version of the law</h2><dl>{all.map((v) => <div key={v.id}><dt>{long(v.from)}{v.to ? ` to ${long(v.to)}` : " to now"}</dt><dd><p>{v.short}</p><ul className="small">{v.cites.map((c) => <li key={c}><a href={sources[c].url}>{sources[c].name}</a></li>)}</ul></dd></div>)}</dl><p className="small soft">We read these on December 30 and 31, 2026. This is a summary, not legal advice.</p></section>
      <div><section aria-labelledby="k"><h2 id="k">Good to know</h2><ul className="dots">{more.map((x) => <li key={x}>{x}</li>)}</ul></section><section aria-labelledby="n"><h2 id="n">What we don&apos;t work out</h2><ul className="dots">{not.map((x) => <li key={x}>{x}</li>)}</ul></section></div></div></div></Site>;
}
