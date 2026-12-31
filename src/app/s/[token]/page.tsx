import type { Metadata } from "next";
import { MessageForm } from "@/client/app/message-form";
import { Logo } from "@/client/logo";
import { answer } from "@/product/answer";
import { nameOf, readDoc } from "@/product/doc";
import type { TitleRow } from "@/product/titles";
import { pageShare } from "@/server/page";

export const metadata: Metadata = { title: "Papers we need for the family land", robots: "noindex, nofollow" };
/** What the family sees: the facts that still need a paper. Never shares, scans, notes or how much hangs on each one. */
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { token } = await params, { row, workspaceName } = await pageShare<TitleRow>("title", token);
  const d = readDoc(JSON.parse(row.doc)), a = answer(d), need = a.missing.filter((g) => g.state === "missing" && g.fact), owners = d.owners.map((o) => nameOf(d, o.person)).join(" and ");
  return (
    <main className="family-page">
      <div><p className="soft">From {workspaceName}</p><h1>Can you help us find these papers?</h1></div>
      <p className="lead">We are working out who owns {d.name}{owners && `, last held by ${owners}`}. The land passed through the family without a will, so each death, marriage and birth needs a paper behind it.</p>
      <section aria-labelledby="need"><h2 id="need">{need.length ? "What we still need" : "We have the papers we need"}</h2>
        {need.length ? <ul className="ask-list">{need.map((g) => <li key={g.key}><h3>{g.title}</h3><p>{g.get}</p></li>)}</ul> : <p>If something looks wrong, or you know something we may have missed, write to us below.</p>}</section>
      <section aria-labelledby="ask"><h2 id="ask">Write to us</h2><p>Tell us what you have, who else might know, or what we have wrong. A family Bible, a funeral program or an obituary can help too.</p><MessageForm token={token} /></section>
      <p className="small soft">Please don&apos;t sign anything about the land because of this page. If you have questions about your rights, talk to a lawyer of your own.</p>
      <p className="row small soft made"><Logo />Made with Heirtree for {workspaceName}. Please keep this link inside the family.</p>
    </main>
  );
}
