import type { Metadata } from "next";
import Link from "next/link";
import { type Row, TitleList } from "@/client/app/titles";
import { branches } from "@/client/title/tints";
import { num, show } from "@/engine";
import { answer, biggest } from "@/product/answer";
import { listTitles, unread } from "@/product/titles";
import { count, say, stateNames } from "@/product/words";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";

export const metadata: Metadata = { title: "Files" };
export default async function Page() {
  const ws = await pageWorkspace(), news = unread(ws.id), day = today(ws);
  const rows = listTitles(ws.data).map(({ id, name, closed, doc: d }): Row => {
    // A closed file only shows its name, so a long history doesn't slow the list.
    const base = { id, name, closed, place: [d.county, say(stateNames, d.state)].filter(Boolean).join(", "), ref: d.ref, unread: news.get(id) ?? 0 };
    if (closed) return { ...base, heirs: "Closed", missing: 0, stopped: "", biggest: "", strips: [] };
    const a = answer(d, day), tint = branches(d), order = [...tint.keys()], top = biggest(a);
    const strips = [...a.s.owners.map((o) => ({ p: o.person, t: tint.get(o.person) ?? 0, w: num(o.share) * 1000 })), ...a.s.open.map((o) => ({ p: o.person, t: -1, w: num(o.share) * 1000 }))].sort((x, y) => order.indexOf(x.p) - order.indexOf(y.p)).map(({ t, w }) => ({ t, w }));
    return { ...base, heirs: a.s.trouble.length ? "Not worked out yet" : count(a.s.owners.length, "owner"), missing: a.missing.length, stopped: a.s.open.length ? show(a.open) : "", biggest: top?.title ?? "", strips };
  });
  return (
    <>
      <div className="title-top"><h1>Files</h1><Link className="button" href="/app/new">Add a file</Link></div>
      {rows.length ? <TitleList rows={rows} /> : <div className="panel empty"><h2>No files yet</h2><p>Start with the land and the name on the last deed. Then add the family one person at a time, or bring it in from a family tree program.</p><p><Link className="button" href="/app/new">Add a file</Link></p></div>}
    </>
  );
}
