"use client";
import { useState } from "react";
export type Link = { key: string; title: string; get: string; share: string; paper: string };
/** The two facts with no paper in the sample file. Ticking one is what adding the paper does in the product. */
export function Links({ links, others }: { links: Link[]; others: number }) {
  const [got, setGot] = useState<string[]>([]), left = links.length - got.length;
  return (
    <div className="links">
      <ul>{links.map((l) => { const on = got.includes(l.key); return <li key={l.key} className={on ? "got" : ""}><p className="hang"><b>{l.share}</b> of the land hangs on it</p><h3>{l.title}</h3><p>{on ? `${l.paper}, added.` : l.get}</p><label><input type="checkbox" checked={on} onChange={() => setGot(on ? got.filter((x) => x !== l.key) : [...got, l.key])} />I have the paper</label></li>; })}</ul>
      <p className="tally" role="status">{left ? `${others + got.length} facts have a paper or a name behind them. ${left} ${left === 1 ? "does" : "do"} not.` : `All ${others + links.length} facts have a paper or a name behind them. The file is ready for your attorney.`}</p>
    </div>
  );
}
