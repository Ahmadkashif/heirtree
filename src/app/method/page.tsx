import type { Metadata } from "next";
import { courts } from "@/site/courts";
import { totals } from "@/site/data";
import { Site } from "@/site/frame";
import { score } from "@/site/score";
export const metadata: Metadata = { title: "How we tested it", description: "Every court case we checked Heirtree against, what the court found, and how two simpler ways did." };
const Mark = ({ ok }: { ok: boolean }) => <span className={`mark ${ok ? "backed" : "missing"}`}>{ok ? "Right" : "Wrong"}</span>;
export default function Page() {
  return <Site><div className="wrap page"><h1>We checked it against judges</h1><p className="lead">We looked for published opinions where a court said who inherited and how much. We entered each family, and compared our answer with the court&apos;s.</p>
    <div className="scroll band-s" tabIndex={0} role="region" aria-label="Court cases"><table className="table cases"><thead><tr><th>Case</th><th>The court&apos;s answer</th><th>Heirtree</th><th>Today&apos;s law for every death</th><th>Equal split</th></tr></thead><tbody>{courts.map((c) => { const s = score(c); return <tr key={c.cite}><td><a href={c.url}>{c.name}</a>, {c.cite}{c.rule && " *"}<p className="small">{c.what}{c.filled && ` We filled in: ${c.filled[0].toLowerCase()}${c.filled.slice(1)}`}</p></td><td>{Object.entries(c.want).map(([k, v]) => `${k} ${v === "1" ? "all" : v}`).join(", ")}{c.life && `. For life: ${c.life}`}</td><td><Mark ok={s.right} /></td><td><Mark ok={s.today} /></td><td><Mark ok={s.equal} /></td></tr>; })}</tbody><tfoot><tr><th scope="row">Right, of {totals.cases}</th><td /><td>{totals.right}</td><td>{totals.today}</td><td>{totals.equal}</td></tr></tfoot></table></div>
    <div className="prose"><p className="small">* We also read part of the rule itself from this opinion, so it is not an independent check. Without those, Heirtree got {totals.independentRight} of {totals.independent}.</p>
      <h2>What this does and doesn&apos;t show</h2><p>{totals.cases} cases is a small test. Families that reach a court of appeals are not average ones, and most of these are from South Carolina and Virginia before 1990. The test shows that the rules and the arithmetic match what judges did. It does not show that a family tree is complete. Only papers and people can do that.</p>
      <p>&ldquo;Today&apos;s law for every death&rdquo; is what you get from an online calculator that has one set of rules. &ldquo;Equal split&rdquo; is what families often assume.</p>
      <h2>Where the rules come from</h2><p>From the state codes, the acts that changed them, and court opinions that quote older laws word for word. Each rule in a file links to its source. When a law changes we add a version with its dates, and old deaths keep the old rule.</p>
      <h2>What we leave to an attorney</h2><p>What a will means, whether a common-law marriage existed, whether a father was proved, and whether a title company will accept the affidavit. When a file depends on one of these, the share stops there until someone with a name decides.</p></div></div></Site>;
}
