"use client";
import Link from "next/link";
import { useId, useState } from "react";
export type Row = { id: string; name: string; place: string; ref: string; closed: boolean; heirs: string; missing: number; stopped: string; biggest: string; unread: number; strips: { t: number; w: number }[] };
export function TitleList({ rows }: { rows: Row[] }) {
  const [find, setFind] = useState(""), [closed, setClosed] = useState(false), id = useId(), n = rows.filter((r) => r.closed).length, q = find.trim().toLowerCase();
  const shown = rows.filter((r) => r.closed === closed && `${r.name} ${r.place} ${r.ref}`.toLowerCase().includes(q));
  return (
    <>
      {(rows.length > 5 || n > 0) && <div className="row find">{rows.length > 5 && <span className="row"><label htmlFor={id}>Find a file</label><input id={id} type="search" value={find} onChange={(e) => setFind(e.target.value)} /></span>}{n > 0 && <button type="button" className="linklike" aria-pressed={closed} onClick={() => setClosed(!closed)}>{closed ? "Show open files" : `Show ${n} closed`}</button>}</div>}
      <ul className="titles">{shown.map((r) => (
        <li key={r.id}><div><Link href={`/app/titles/${r.id}`}>{r.name}</Link><p className="small soft">{[r.place, r.ref].filter(Boolean).join(". ")}</p></div>
          <div><p><b>{r.heirs}</b></p><div className="strips small-strips" aria-hidden="true">{r.strips.map((s, i) => <span key={i} className={s.t < 0 ? "stopped" : `t${s.t}`} style={{ flexGrow: s.w }} />)}</div></div>
          <div>{r.missing || r.stopped ? <p>{r.missing > 0 && `${r.missing} still to prove or check`}{r.stopped && <><br />{r.stopped} not settled</>}</p> : <p>Every link is backed or accepted</p>}{r.biggest && <p className="small soft">Largest: {r.biggest}</p>}{r.unread > 0 && <Link className="mark check" href={`/app/titles/${r.id}?tab=ask`}>{r.unread} new message{r.unread > 1 && "s"}</Link>}</div></li>))}
        {!shown.length && <li><p>{find ? "No file matches that." : closed ? "No closed files." : "Every file is closed."}</p></li>}</ul>
    </>
  );
}
