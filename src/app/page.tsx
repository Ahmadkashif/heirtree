import Image from "next/image";
import Link from "next/link";
import { Links } from "@/client/site/links";
import { Plat } from "@/client/site/plat";
import { count } from "@/product/words";
import { down, links, lite, marie, order, told, totals } from "@/site/data";
import { Site, Start } from "@/site/frame";

const Lots = ({ n }: { n: number }) => <span className="lots" aria-hidden="true">{Array.from({ length: totals.cases }, (_, i) => <i key={i} className={i < n ? "yes" : ""} />)}</span>;
export default function Page() {
  return (
    <Site>
      <section className="wrap opening"><h1>Nobody wrote a will. Now the lot has {count(told.s.owners.length, "owner")}.</h1>
        <div><p className="lead">Heirtree works out what share of the land each heir holds, by the law in force on the day each person died. Then it lists the proofs still missing.</p><Start /></div></section>
      <section className="wrap" aria-label="A lot you can change"><Plat d={lite} order={order} /></section>

      <section className="wrap band chain-band"><h2>Where Marie&apos;s {marie} comes from</h2><p className="lead">Every share in a file opens up like this: who died, what they held, which law applied, and what it left.</p>
        <ol className="chain">{down.map((s) => <li key={s.who}><p className="when">{s.date}</p><h3>{s.who} dies holding {s.held === "all" ? "all of it" : s.held}</h3><p>{s.words}</p><p className="small soft">{s.law}</p><p className="gets">{s.to.split(" ")[0]} gets <b>{s.got}</b></p></li>)}<li className="end"><p className="gets"><b>{marie}</b></p><p>Marie J. Pell holds this today. It rests on two births and three deaths. One of those deaths still has no certificate.</p></li></ol></section>

      <section className="band proof-band"><div className="wrap"><div><h2>Two facts have no paper behind them</h2><p className="lead">An underwriter will ask. Heirtree asks first, and tells you how much of the land moves if the fact is wrong.</p></div><Links links={links} others={told.gaps.length - links.length} /></div></section>

      <section className="wrap band paper-band"><Image src="/shots/affidavit.png" width={918} height={1188} alt="First page of a draft affidavit of heirship for the made-up Lot 14, with facts that have no paper marked" sizes="(max-width: 48rem) 90vw, 32rem" /><div><h2>What comes out</h2><ul><li><h3>A draft affidavit of heirship</h3><p>Each death, marriage and child in words, with lines for the signer, two witnesses and a notary. Your attorney checks it first.</p></li><li><h3>A table of shares</h3><p>Every owner, every step, and a link to the law behind it. Also as a spreadsheet.</p></li><li><h3>A list of missing proofs</h3><p>What to order, with the largest share first.</p></li><li><h3>A page for the family</h3><p>A private link that asks the cousins for those papers, and lets them write back.</p></li></ul></div></section>

      <section className="wrap band score"><h2>Tested on {totals.cases} families whose shares a court worked out</h2>
        <table><tbody><tr><th scope="row">Heirtree</th><td><Lots n={totals.right} /></td><td><b>{totals.right}</b> right</td></tr><tr><th scope="row">Today&apos;s law for every death</th><td><Lots n={totals.today} /></td><td><b>{totals.today}</b> right</td></tr><tr><th scope="row">Equal split among living heirs</th><td><Lots n={totals.equal} /></td><td><b>{totals.equal}</b> right</td></tr></tbody></table>
        <p>We read part of the rules from {totals.cases - totals.independent} of these opinions. On the other {totals.independent}, Heirtree got {totals.independentRight} right. <Link prefetch={false} href="/method">See every case</Link></p></section>

      <section className="wrap band closing"><h2>South Carolina and Virginia, back to 1945 and 1923</h2><p className="lead">We cover two states with every version of the law we could read in full. For land anywhere else, Heirtree says no instead of guessing.</p><p><Link prefetch={false} href="/rules">See how the law changed</Link></p><Start /></section>
    </Site>
  );
}
