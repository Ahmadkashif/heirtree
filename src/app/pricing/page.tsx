import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import { Site, Start } from "@/site/frame";
export const metadata: Metadata = { title: "Pricing", description: "Two plans, by how many files you have open at once." };
export default function Page() {
  const [a, b] = product.plans, t = product.trial, rows: [string, string, string, string][] = [["Open files at once", ...[t, a, b].map((p) => `${p.limits["open files"]}`)] as never, ["People in your office", ...[t, a, b].map((p) => `${p.limits.members}`)] as never, ["Room for scans", ...[t, a, b].map((p) => (p.limits.storageMb < 1000 ? `${p.limits.storageMb} MB` : `${p.limits.storageMb / 1000} GB`))] as never];
  return <Site here="/pricing"><div className="wrap page"><h1>Pay for the files you have open</h1><p className="lead">A curative file can sit for months while a cousin looks for a certificate. Close a file and it stops counting, but you keep everything in it.</p>
    <div className="scroll" tabIndex={0} role="region" aria-label="Plans"><table className="prices"><thead><tr><td /><th scope="col">{t.name}<b>$0</b><small>{product.trialDays} days, no card</small></th><th scope="col">{a.name}<b>${a.monthly}</b><small>a month</small></th><th scope="col">{b.name}<b>${b.monthly}</b><small>a month</small></th></tr></thead>
      <tbody>{rows.map(([n, ...v]) => <tr key={n}><th scope="row">{n}</th>{v.map((x, i) => <td key={i}>{x}</td>)}</tr>)}<tr><th scope="row">Every state, paper and family page</th><td>Yes</td><td>Yes</td><td>Yes</td></tr></tbody></table></div>
    <section className="band two"><div><h2>Common questions</h2><h3>What happens when the trial ends?</h3><p>You can still read, print and download everything. You need a plan to make changes.</p><h3>Can I cancel?</h3><p>Yes, any month. Your files stay readable, and you can download them all at once.</p><h3>Do heirs pay or need an account?</h3><p>No. The page you send them opens from the link.</p></div><div><h2>See it first</h2><p>The sample file has 23 heirs and opens without an account.</p><Start /><p><Link prefetch={false} href="/contact">Ask us something</Link></p></div></section></div></Site>;
}
