import type { Metadata } from "next";
import Image from "next/image";
import { Site, Start } from "@/site/frame";
export const metadata: Metadata = { title: "How it works", description: "From the last deed to a draft affidavit: draw the family, see each share, find the missing proofs, and print." };
const steps = [
  ["Start with the last deed", "Name the land, the state it is in and the owner on record. If two people held it, say how, because the right of survivorship changes everything.", "land", "The land page of a file, with the owners named on the last deed"],
  ["Draw the family", "Add husbands, wives, children and parents one at a time. Or open a GEDCOM file from a family tree program, or type a list with children set further in. Choose anyone to see what they hold and how it reached them.", "tree", "The Pell family tree with a share beside each living heir"],
  ["Back each fact with a paper", "One obituary can prove six children, so tick everything a paper shows. Attach the scan if you have it. If you rely on something else, a named person accepts the fact and says why.", "proof", "The proof page, listing two facts with no paper and how much land hangs on each"],
  ["Ask the family", "Send one private link. It lists what you still need in plain words, and the family can write back. It never shows shares or scans.", "family", "The private page a family member sees, asking for a death certificate"],
  ["Print for your attorney", "Download the draft affidavit, the table of shares, the missing proofs and the tree. Facts with no paper say so on the page.", "shares", "The table of shares with the reason for each one"],
] as const;
export default function Page() {
  return <Site here="/how-it-works"><div className="wrap page"><h1>From the last deed to the affidavit</h1><p className="lead">These pictures are the product itself, with a made-up family.</p>
    <ol className="walk">{steps.map(([t, x, shot, alt]) => <li key={shot}><div><h2>{t}</h2><p>{x}</p></div><Image src={`/shots/${shot}.png`} width={1280} height={860} alt={alt} sizes="(max-width: 60rem) 92vw, 50rem" /></li>)}</ol>
    <section className="band two"><div><h2>What it does not decide</h2><p>A will, a common-law marriage, or a father who was never proved can stop a share. Heirtree stops there too. It says why and what to get, and an attorney can record the answer with a name and a reason.</p></div><div><h2>Try it</h2><p>The sample opens at once, with no account. It is deleted after 24 hours.</p><Start /></div></section></div></Site>;
}
