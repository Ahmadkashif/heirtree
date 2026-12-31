import type { Metadata } from "next";
import Link from "next/link";
import { long, num, settle, show, type State, states, versions } from "@/engine";
import { Family } from "@/site/family";
import { Site } from "@/site/frame";
export const metadata: Metadata = { title: "The rules", description: "How South Carolina and Virginia have divided land without a will since 1945 and 1923, for the same family." };
const slug = { SC: "south-carolina", VA: "virginia" } as const;
const run = (s: State, from: string) => settle(new Family(s).p("owner", `${+from.slice(0, 4) + 1}-09-01`, { sex: "m" }).p("wife", "", { sex: "f" }).wed("owner", "wife").kids(["owner", "wife"], ["first child", "second child"]).file);
export default function Page() {
  return <Site here="/rules"><div className="wrap page"><h1>Same family, different year, different owners</h1><p className="lead">A man dies without a will. He leaves a wife and their two children. This is what each of them got, depending on when he died.</p>
    <div className="eras">{(["SC", "VA"] as const).map((s) => <section key={s} aria-labelledby={s}><h2 id={s}>{states[s].name}</h2><ol>{versions.filter((v) => v.state === s).map((v) => { const r = run(s, v.from); return <li key={v.id}><h3>{long(v.from)}{v.to ? ` to ${long(v.to)}` : " to now"}</h3><div className="strips">{r.owners.map((o) => <span key={o.person} className={o.person === "wife" ? "t1" : o.person[0] === "f" ? "t2" : "t4"} style={{ flexGrow: num(o.share) * 1000 }}>{o.person === "wife" ? "Wife" : "Child"} {show(o.share)}</span>)}</div>{r.life.length > 0 && <p className="small">The wife has the use of {show(r.life[0].share)} for life. She owns none of it.</p>}</li>; })}</ol><p><Link prefetch={false} href={`/rules/${slug[s]}`}>Try any date and family in {states[s].name}</Link></p></section>)}</div>
    <section className="band prose"><h2>Why the date matters so much</h2><p>The law that divides a person&apos;s land is the law on the day they died. A new law does not reach back. A family with deaths in 1961, 1983 and 1995 needs three answers from two different laws, each cutting up what the last one left.</p><p>The land&apos;s own state decides, wherever the person lived.</p></section></div></Site>;
}
